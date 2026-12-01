// UI event handlers. Each one calls the backend, applies the returned
// snapshot to local state and re-renders.

// Returns true when the request succeeded (so callers can navigate afterwards).
async function run(promise) {
  let ok = true;
  try {
    const snap = await promise;
    if (snap && snap.patients) applySnapshot(snap);
  } catch (err) {
    ok = false;
    console.error(err);
    alert(err.message);
  }
  render();
  return ok;
}

// Doctor / surgeon lists are editable from the admin dashboard, so reload them when the screens that show them open.
async function refreshStaff() {
  try {
    INITIAL_DOCTORS = await api.get('/api/doctors');
    INITIAL_SURGEONS = await api.get('/api/surgeons');
  } catch (err) { console.warn('Could not refresh doctors / surgeons:', err); }
}

async function switchTab(tabId) {
  state.activeTab = tabId;
  render();
  if (tabId === 1 || tabId === 2 || tabId === 3) { await refreshStaff(); render(); }
}

// Clear every screen-level leftover (selections, forms, pop-ups) for a fresh start
function resetSessionUi() {
  state.activeTab = 1;
  state.selectedBillingPatientId = null;
  state.selectedReportPatientId = null;
  state.activeCheckInModal = null;
  state.showQrModal = false;
  state.showCashModal = false;
  state.cashReceived = '';
  state.paymentBusy = false;
  state.toast = null;
  state.aiMatchReason = '';
  state.aiMedicineReason = '';
  state.appointmentForm = { name: '', phone: '', email: '', dob: '', age: '', bloodGroup: 'A+', problem: '', suggestedDoctor: '', opFee: 500 };
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const name = form.name.value;
  const phone = form.phone.value;

  try {
    // Server records the login for the admin dashboard.
    const snap = await api.post('/api/auth/login', { role: state.userRole, name, phone });
    resetSessionUi();
    applySnapshot(snap);
    state.isLoggedIn = true;
    state.user = { name, phone };
    state.loginDraft = { name: '', phone: '' };
    persistLoginToStorage(state.userRole, name, phone);
  } catch (err) {
    alert(err.message);
  }
  render();
}

async function triggerAiMatch() {
  const prob = document.getElementById('apptProblem')?.value || state.appointmentForm.problem;
  try {
    const res = await api.post('/api/ai/match-doctor', { problem: prob });
    state.appointmentForm.problem = prob;
    state.appointmentForm.suggestedDoctor = res.doctor.name;
    state.appointmentForm.opFee = res.doctor.opFee;
    state.aiMatchReason = res.reason;
  } catch (err) {
    alert(err.message);
  }
  render();
}

async function handleAppointmentSubmit(e) {
  e.preventDefault();
  const f = state.appointmentForm;
  try {
    const snap = await api.post('/api/appointments', {
      name: f.name,
      phone: f.phone,
      email: f.email,
      dob: f.dob,
      age: f.age,
      bloodGroup: f.bloodGroup,
      problem: f.problem,
      doctor: f.suggestedDoctor
    });
    applySnapshot(snap);
    state.activeTab = 2; // Move to Doctors section
  } catch (err) {
    alert(err.message);
  }
  render();
}

// ---- Doctors / Surgeons "View All" popup ----
function openViewAll(kind) { state.viewAll = kind; render(); }
function closeViewAll() { state.viewAll = null; render(); }

// ---- Check-in drawer: tick / untick a lab test or scan ----
function toggleOrder(kind, name, checked) {
  const m = state.activeCheckInModal;
  if (!m) return;
  const key = kind === 'tests' ? 'testsOrdered' : 'scansOrdered';
  m[key] = checked ? [...new Set([...m[key], name])] : m[key].filter(x => x !== name);
}
function toggleShowAllOrders() {
  const m = state.activeCheckInModal;
  if (!m) return;
  m.showAllOrders = !m.showAllOrders;
  render();
}

async function openCheckInModal(consultId) {
  const c = state.consultations.find(item => item.id === consultId);
  if (!c) return;

  try {
    await refreshStaff();
    const patient = state.patients.find(p => p.id === c.patientId);
    const ai = await api.post('/api/ai/consultation-suggestions', {
      problem: c.problem, notes: c.notes, age: patient?.age, bloodGroup: patient?.bloodGroup, doctorName: c.doctorName
    });

    state.activeCheckInModal = {
      consultId: c.id,
      patientId: c.patientId,
      patientName: c.patientName,
      doctorName: c.doctorName,
      problem: c.problem,
      notes: c.notes || ai.clinicalNotes,
      notesAI: !c.notes,
      testsOrdered: c.testsOrdered || [],
      scansOrdered: c.scansOrdered || [],
      orders: ai.orders || null,            // tests / scans related to the problem
      showAllOrders: false,
      medicinesText: ai.medicines.medicinesText,
      isEmergencySurgery: c.problem.toLowerCase().includes('crack') || c.problem.toLowerCase().includes('emergency'),
      surgeryName: ai.surgeryName,
      aiReason: ai.medicines.reason,
      // AI suggested surgeon (shown when "Route to Surgery" is ticked)
      surgeonId: ai.surgeon?.id || '',
      surgeonReason: ai.surgeonReason || '',
      recommendedSurgeonIds: ai.recommendedSurgeonIds || []
    };
  } catch (err) {
    alert(err.message);
  }
  render();
}

// Re-draft the clinical notes with AI (replaces what is in the box)
async function regenerateClinicalNotes() {
  const m = state.activeCheckInModal;
  if (!m) return;
  const patient = state.patients.find(p => p.id === m.patientId);
  try {
    const ai = await api.post('/api/ai/consultation-suggestions', {
      problem: m.problem, age: patient?.age, bloodGroup: patient?.bloodGroup, doctorName: m.doctorName
    });
    m.notes = ai.clinicalNotes;
    m.orders = ai.orders || m.orders;
    m.notesAI = true;
  } catch (err) {
    alert(err.message);
  }
  render();
}

// "Route to Surgery" ticked -> AI picks the surgeon (same idea as AI Match Doctor in Appointment)
async function toggleSurgeryRoute(checked) {
  const m = state.activeCheckInModal;
  if (!m) return;
  m.isEmergencySurgery = checked;
  if (checked) { render(); await matchSurgeonByAI(); return; }
  render();
}

async function matchSurgeonByAI() {
  const m = state.activeCheckInModal;
  if (!m) return;
  m.surgeonBusy = true;
  render();
  try {
    // AI-drafted notes mention many unrelated body parts, so only doctor-written notes are sent.
    const res = await api.post('/api/ai/match-surgeon', {
      problem: m.problem, notes: m.notesAI ? '' : m.notes, doctorName: m.doctorName
    });
    m.surgeonId = res.surgeon?.id || '';
    m.surgeonReason = res.reason;
    m.recommendedSurgeonIds = res.recommendedIds || [];
    m.surgeryName = res.surgeryName || m.surgeryName;
  } catch (err) {
    alert(err.message);
  }
  m.surgeonBusy = false;
  render();
}

async function saveCheckInModal() {
  const m = state.activeCheckInModal;
  if (!m) return;
  const ok = await run(api.post(`/api/consultations/${m.consultId}/complete`, {
    notes: m.notes,
    testsOrdered: m.testsOrdered,
    scansOrdered: m.scansOrdered,
    medicinesText: m.medicinesText,
    isEmergencySurgery: m.isEmergencySurgery,
    surgeryName: m.surgeryName,
    // The surgeon is matched on the server from the problem; only doctor-written notes are sent as a hint.
    matchNotes: m.notesAI ? '' : m.notes
  }));
  if (!ok) return;                       // keep the form open so nothing is lost
  state.activeCheckInModal = null;
  // Surgery was routed -> jump to the Surgery section. Lab / pharmacy charges are already on the bill.
  if (m.isEmergencySurgery) state.activeTab = 3;
  render();
}

async function performSurgery(surgId) {
  const surg = state.surgeries.find(s => s.id === surgId);
  const ok = await run(api.post(`/api/surgeries/${surgId}/perform`));
  if (!ok) return;
  // Surgery done -> open that patient's bill in the Billing section
  if (surg) state.selectedBillingPatientId = surg.patientId;
  state.activeTab = 6;
  render();
}

function markServicePaid(type, id) {
  return run(api.post(`/api/services/${type}/${id}/pay`));
}

function markPharmacyPaid(id) {
  return run(api.post(`/api/pharmacy/${id}/pay`));
}

// ---------------- BILLING: Cash / Card (Razorpay) / UPI ----------------

const inrFmt = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const getBill = (patientId) => state.billing.find(b => b.patientId === patientId);
// 10% discount when the bill is Rs. 20,000 or more (must match backend/src/services/billingService.js)
const DISCOUNT_THRESHOLD = 20000, DISCOUNT_PERCENT = 10;
const getBillSubtotal = (b) => b ? b.opFee + b.surgeryFee + b.bloodFee + b.scanFee + b.pharmacyFee : 0;
const getBillDiscount = (b) => { const s = getBillSubtotal(b); return s >= DISCOUNT_THRESHOLD ? Math.round(s * DISCOUNT_PERCENT / 100) : 0; };
const getBillTotal = (b) => getBillSubtotal(b) - getBillDiscount(b);

function showToast(type, text, ms = 6000) {
  state.toast = { type, text };
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { state.toast = null; render(); }, ms);
  render();
}

// After a bill is paid, jump straight to that patient's medical report (tab 7)
function goToReport(patientId) {
  state.selectedReportPatientId = patientId;
  state.activeTab = 7;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Pick a payment method: Cash opens the cash window, Card opens Razorpay straight away
async function setPaymentMethod(patientId, method) {
  if (state.paymentBusy) return;
  const bill = getBill(patientId);
  if (!bill || bill.paidStatus) return;

  try {
    applySnapshot(await api.post(`/api/billing/${patientId}/method`, { method }));
  } catch (err) {
    return showToast('error', err.message);
  }

  if (method === 'Cash') { state.showCashModal = true; state.cashReceived = ''; render(); }
  else if (method === 'UPI QR') { state.showQrModal = true; render(); }
  else if (method === 'Card (Razorpay)') { render(); await startCardPayment(patientId); }
  else render();
}

// Main "Pay" button: does the right thing for the chosen method
async function confirmBillingPayment(patientId) {
  const bill = getBill(patientId);
  if (!bill || bill.paidStatus) return;

  if (bill.paymentMethod === 'Cash') { state.showCashModal = true; state.cashReceived = ''; return render(); }
  if (bill.paymentMethod === 'Card (Razorpay)') return startCardPayment(patientId);
  if (bill.paymentMethod === 'UPI QR') {
    state.showQrModal = false;
    try {
      applySnapshot(await api.post(`/api/billing/${patientId}/confirm`));
      goToReport(patientId);
      return showToast('success', `UPI payment of ${inrFmt(getBillTotal(bill))} confirmed.`);
    } catch (err) { return showToast('error', err.message); }
  }
  showToast('error', 'Please select a payment method first.');
}

// ----- CARD via Razorpay: pay in the popup -> verified on the server -> bill auto-confirmed -----
async function startCardPayment(patientId) {
  if (state.paymentBusy) return;
  if (!window.Razorpay) {
    return showToast('error', 'Razorpay Checkout could not load. Check your internet connection and refresh the page.');
  }

  state.paymentBusy = true;
  render();

  let order;
  try {
    order = await api.post(`/api/billing/${patientId}/razorpay/order`);
  } catch (err) {
    state.paymentBusy = false;
    return showToast('error', err.message, 12000);
  }

  const patient = state.patients.find(p => p.id === patientId);
  let finished = false;

  const checkout = new window.Razorpay({
    key: order.keyId,
    amount: order.amount,
    currency: order.currency,
    order_id: order.orderId,
    name: 'Satya Multi-Speciality Hospital',
    description: `Hospital bill - ${patient?.name || patientId}`,
    prefill: { name: patient?.name, email: patient?.email, contact: patient?.phone },
    notes: { patientId },
    theme: { color: '#0891b2' },

    // Payment succeeded in Razorpay -> verify on our server -> bill is confirmed automatically
    handler: async (response) => {
      finished = true;
      try {
        applySnapshot(await api.post(`/api/billing/${patientId}/razorpay/verify`, response));
        state.paymentBusy = false;
        goToReport(patientId);
        showToast('success', `Card payment of ${inrFmt(order.amount / 100)} received and confirmed automatically.`);
      } catch (err) {
        state.paymentBusy = false;
        showToast('error', `Payment was taken but could not be verified (${err.message}). Please note Payment ID ${response.razorpay_payment_id}.`, 15000);
      }
    },
    modal: {
      ondismiss: () => {
        if (finished) return;
        state.paymentBusy = false;
        showToast('info', 'Card payment cancelled. Nothing was charged.');
      }
    }
  });

  checkout.on('payment.failed', (resp) => {
    // Razorpay lets the patient retry inside the popup, so just tell the cashier what happened.
    showToast('error', resp?.error?.description || 'Card payment failed. Please try again.');
  });

  checkout.open();
}

// ----- CASH: amount received, change due, confirm -----
function cashStatus() {
  const bill = getBill(state.selectedBillingPatientId) || state.billing[0];
  const total = getBillTotal(bill);
  const raw = state.cashReceived;
  const received = Number(raw);

  if (raw === '' || !Number.isFinite(received)) {
    return { ok: false, text: 'Enter the amount received', cls: 'bg-slate-100 text-slate-600' };
  }
  if (received < total) {
    return { ok: false, text: `Short by ${inrFmt(total - received)}`, cls: 'bg-red-50 text-red-700' };
  }
  if (received === total) {
    return { ok: true, text: 'Exact amount — no change to return', cls: 'bg-emerald-50 text-emerald-700' };
  }
  return { ok: true, text: `Change to return: ${inrFmt(received - total)}`, cls: 'bg-emerald-50 text-emerald-700' };
}

// Update only the change box + button (no re-render, so typing never loses focus)
function updateCashUI() {
  const st = cashStatus();
  const box = document.getElementById('cashChangeBox');
  const txt = document.getElementById('cashChange');
  const btn = document.getElementById('cashConfirmBtn');
  if (box) box.className = `rounded-xl p-3 text-sm font-bold text-center ${st.cls}`;
  if (txt) txt.textContent = st.text;
  if (btn) btn.disabled = !st.ok || state.paymentBusy;
}

function onCashInput(value) {
  state.cashReceived = value;
  updateCashUI();
}

function setCashReceived(amount) {
  state.cashReceived = String(amount);
  render();
}

function closeCashModal() {
  state.showCashModal = false;
  state.cashReceived = '';
  render();
}

async function confirmCashPayment(patientId) {
  const bill = getBill(patientId);
  const total = getBillTotal(bill);
  const received = Number(state.cashReceived);
  if (!bill || !(received >= total)) return;

  state.paymentBusy = true;
  updateCashUI();
  try {
    applySnapshot(await api.post(`/api/billing/${patientId}/cash`, { amountReceived: received }));
    state.paymentBusy = false;
    state.showCashModal = false;
    state.cashReceived = '';
    goToReport(patientId);
    const change = received - total;
    showToast('success', change > 0
      ? `Cash received. Return ${inrFmt(change)} change to the patient.`
      : 'Cash received. No change due.');
  } catch (err) {
    state.paymentBusy = false;
    showToast('error', err.message);
    updateCashUI();
  }
}

// Builds the UPI payment link encoded in the QR.
// pn = payee name: this is the name the patient sees after scanning.
// Keep it MINIMAL (pa, pn, am, cu). Extra fields such as a transaction ref (tr), a note (tn) or a
// merchant code (mc) on a personal UPI ID make many UPI apps stop at
// "Unable to scan QR - temporary technical issue". They are added only for a real merchant UPI ID.
function buildUpiUri(amount, note) {
  const u = state.upi;
  const params = [
    ['pa', String(u.vpa).trim()],                       // payee UPI ID (@ must stay as-is)
    ['pn', String(u.payeeName).trim()],
    ['am', Number(amount).toFixed(2)],
    ['cu', 'INR']
  ];
  if (u.mcc) {                                          // merchant UPI ID only
    const tn = String(note || 'Hospital bill').replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, 40);
    params.splice(2, 0, ['mc', u.mcc], ['tr', 'SATYA' + Date.now()]);
    params.push(['tn', tn]);
  }
  return 'upi://pay?' + params.map(([k, v]) => k + '=' + (k === 'pa' ? v : encodeURIComponent(v))).join('&');
}

// Fallbacks when the scan fails: copy the UPI ID / open the UPI app straight from this device
function copyUpiId() {
  const id = state.upi.vpa;
  const done = () => showToast('success', `UPI ID ${id} copied. Paste it in any UPI app and enter the amount.`, 5000);
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(id).then(done, () => showToast('info', `UPI ID: ${id}`));
  else showToast('info', `UPI ID: ${id}`);
}

// Draw the QR locally (no billing data is sent to any third-party QR website)
function renderQrCode(canvasId, text) {
  setTimeout(() => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    if (window.QRCode) {
      window.QRCode.toCanvas(canvas, text, { width: 260, margin: 3, errorCorrectionLevel: 'M' }, (error) => {
        if (error) console.error(error);
      });
    } else {
      // QR library did not load (offline) -> fall back to an online QR image
      const img = document.createElement('img');
      img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + encodeURIComponent(text);
      img.alt = 'UPI Payment QR Code';
      img.width = 220; img.height = 220;
      canvas.replaceWith(img);
    }
  }, 50);
}


// Switch Patient/Admin on the login screen without losing what was typed
function setLoginRole(role) {
  state.userRole = role;
  render();
}

// Log out: forget the saved session so the next login starts with empty fields
function logout() {
  try { localStorage.removeItem(STORAGE_KEYS.LOGIN); } catch (err) { /* ignore */ }
  api.post('/api/auth/logout', { name: state.user.name, phone: state.user.phone }).catch(() => { /* ignore network errors */ });
  state.isLoggedIn = false;
  state.user = { name: '', phone: '' };
  state.loginDraft = { name: '', phone: '' };
  applySnapshot({ patients: [], consultations: [], surgeries: [], services: { bloodTests: [], scans: [] }, pharmacy: [], billing: [] });
  resetSessionUi();
  render();
}


// Date of birth -> age (updates the Age box instantly, without re-rendering the form)
function calcAgeFromDob(dob) {
  if (!dob) return '';
  const b = new Date(dob), t = new Date();
  if (isNaN(b) || b > t) return '';
  let age = t.getFullYear() - b.getFullYear();
  const m = t.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < b.getDate())) age--;
  return age;
}
function handleDobChange(dob) {
  state.appointmentForm.dob = dob;
  const age = calcAgeFromDob(dob);
  state.appointmentForm.age = age === '' ? '' : String(age);
  const el = document.getElementById('apptAge');
  if (el) el.value = state.appointmentForm.age;
}
