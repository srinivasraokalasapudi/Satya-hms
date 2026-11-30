const router = require('express').Router();
const store = require('../db');
const { snapshot } = require('../services/snapshot');
const { billTotal } = require('../services/billingService');
const rzp = require('../services/razorpayService');
const { upi } = require('../config');

function findBill(patientId) {
  snapshot(); // make sure the bill reflects the latest paid services
  return store.get().billing.find(b => b.patientId === patientId);
}

// Is Razorpay set up? (never exposes the secret)
router.get('/config', (req, res) => {
  res.json({ razorpayEnabled: rzp.isConfigured(), keyId: rzp.isConfigured() ? rzp.keyId() : null, upi });
});

router.post('/:patientId/method', (req, res) => {
  const bill = store.get().billing.find(b => b.patientId === req.params.patientId);
  if (bill && !bill.paidStatus) bill.paymentMethod = req.body.method;
  res.json(snapshot());
});

// UPI QR: cashier confirms the money arrived
router.post('/:patientId/confirm', (req, res) => {
  const bill = findBill(req.params.patientId);
  if (!bill) return res.status(404).json({ error: 'Bill not found' });
  if (!bill.paidStatus) {
    bill.paidStatus = true;
    bill.paymentMethod = bill.paymentMethod || 'Cash';
    bill.paidAt = new Date().toISOString();
    bill.amountPaid = billTotal(bill);
  }
  res.json(snapshot());
});

// CASH: record the amount handed over and the change returned
router.post('/:patientId/cash', (req, res) => {
  const bill = findBill(req.params.patientId);
  if (!bill) return res.status(404).json({ error: 'Bill not found' });
  if (bill.paidStatus) return res.status(400).json({ error: 'This bill is already paid' });

  const total = billTotal(bill);
  const received = Number(req.body.amountReceived);
  if (!Number.isFinite(received) || received < total) {
    return res.status(400).json({ error: `Cash received must be at least ₹${total.toLocaleString('en-IN')}` });
  }

  bill.paidStatus = true;
  bill.paymentMethod = 'Cash';
  bill.paidAt = new Date().toISOString();
  bill.amountPaid = total;
  bill.cashReceived = received;
  bill.changeReturned = received - total;
  res.json(snapshot());
});

// CARD (Razorpay) step 1: create an order for the exact bill total
router.post('/:patientId/razorpay/order', async (req, res) => {
  try {
    if (!rzp.isConfigured()) {
      return res.status(503).json({
        error: 'Razorpay is not set up yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env and restart the server.'
      });
    }
    const bill = findBill(req.params.patientId);
    if (!bill) return res.status(404).json({ error: 'Bill not found' });
    if (bill.paidStatus) return res.status(400).json({ error: 'This bill is already paid' });

    const total = billTotal(bill); // always computed on the server, never trusted from the browser
    const order = await rzp.createOrder({
      amountPaise: Math.round(total * 100),
      receipt: `${bill.patientId}-${Date.now()}`.slice(0, 40),
      notes: { patientId: bill.patientId, patientName: bill.patientName }
    });

    bill.razorpayOrderId = order.id;
    bill.paymentMethod = 'Card (Razorpay)';
    store.save();

    res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: rzp.keyId() });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// CARD (Razorpay) step 2: verify the signature, then the bill is paid automatically
router.post('/:patientId/razorpay/verify', (req, res) => {
  const bill = findBill(req.params.patientId);
  if (!bill) return res.status(404).json({ error: 'Bill not found' });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!bill.razorpayOrderId || bill.razorpayOrderId !== razorpay_order_id) {
    return res.status(400).json({ error: 'Payment does not match this bill' });
  }
  const ok = rzp.verifySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature
  });
  if (!ok) return res.status(400).json({ error: 'Payment verification failed' });

  bill.paidStatus = true;
  bill.paymentMethod = 'Card (Razorpay)';
  bill.paymentId = razorpay_payment_id;
  bill.paidAt = new Date().toISOString();
  bill.amountPaid = billTotal(bill);
  res.json(snapshot());
});

module.exports = router;
