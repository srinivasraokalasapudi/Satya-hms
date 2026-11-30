// Recomputes each patient's bill from paid services (same rules as the original app).
function computeBilling(db) {
  const sum = (list) => list.reduce((t, item) => t + item.amount, 0);

  db.billing = db.patients.map(patient => {
    const pName = patient.name;

    const bloodFee = sum(db.services.bloodTests.filter(b => b.patientName === pName && b.paid));
    const scanFee = sum(db.services.scans.filter(s => s.patientName === pName && s.paid));
    const pharmacyFee = sum(db.pharmacy.filter(ph => ph.patientName === pName && ph.paid));
    const surgeryFee = sum(db.surgeries.filter(sg => sg.patientName === pName && sg.status === 'Completed'));

    const existing = (db.billing || []).find(b => b.patientId === patient.id);

    return {
      patientId: patient.id,
      patientName: patient.name,
      opFee: patient.opFee || 500,
      surgeryFee,
      bloodFee,
      scanFee,
      pharmacyFee,
      paymentMethod: existing?.paymentMethod || null,
      paidStatus: existing?.paidStatus || false,
      // payment details (kept across recalculations)
      paymentId: existing?.paymentId,
      razorpayOrderId: existing?.razorpayOrderId,
      paidAt: existing?.paidAt,
      amountPaid: existing?.amountPaid,
      cashReceived: existing?.cashReceived,
      changeReturned: existing?.changeReturned
    };
  });
}

// Discount rule: 10% off when the bill (before discount) is Rs. 20,000 or more.
const DISCOUNT_THRESHOLD = 20000;
const DISCOUNT_PERCENT = 10;

const billSubtotal = (b) => b.opFee + b.surgeryFee + b.bloodFee + b.scanFee + b.pharmacyFee;
const billDiscount = (b) => {
  const sub = billSubtotal(b);
  return sub >= DISCOUNT_THRESHOLD ? Math.round(sub * DISCOUNT_PERCENT / 100) : 0;
};
// Final amount the patient pays (after discount)
const billTotal = (b) => billSubtotal(b) - billDiscount(b);

module.exports = { computeBilling, billTotal, billSubtotal, billDiscount, DISCOUNT_THRESHOLD, DISCOUNT_PERCENT };
