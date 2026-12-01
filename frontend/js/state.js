// Client-side UI state. Hospital data (patients, billing, ...) is owned by the
// backend and copied into this object via applySnapshot().

let INITIAL_DOCTORS = [];
let INITIAL_SURGEONS = [];

const STORAGE_KEYS = {
  LOGIN: 'satya_saved_login_v1'
};

function loadSavedLogin() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOGIN);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not load saved login:', err);
    return null;
  }
}

function persistLoginToStorage(role, name, phone) {
  try {
    localStorage.setItem(STORAGE_KEYS.LOGIN, JSON.stringify({ role, name, phone }));
  } catch (err) {
    console.warn('Could not save login:', err);
  }
}

const savedLogin = loadSavedLogin();

let state = {
  isLoggedIn: savedLogin ? true : false,
  userRole: 'patient', // admin now has its own page: admin.html
  rememberLogin: true,
  user: { name: savedLogin?.name || '', phone: savedLogin?.phone || '' },
  loginDraft: { name: '', phone: '' }, // login form fields: always start empty
  activeTab: 1,

  // --- server-owned data (filled by applySnapshot) ---
  patients: [],
  consultations: [],
  surgeries: [],
  services: { bloodTests: [], scans: [] },
  pharmacy: [],
  billing: [],

  // --- UI-only state ---
  selectedBillingPatientId: null,
  selectedReportPatientId: null,
  activeCheckInModal: null,
  viewAll: null, // 'doctors' | 'surgeons' -> full-list popup
  showQrModal: false,
  upi: { vpa: '9515193331@ybl', payeeName: 'Satya Multi-Speciality Hospital', bankName: 'State Bank of India' },
  showCashModal: false,
  cashReceived: '',
  paymentBusy: false,
  toast: null,
  aiMatchReason: '',
  aiMedicineReason: '',

  appointmentForm: {
    name: '', phone: '', email: '', dob: '', age: '', bloodGroup: 'A+', problem: '', suggestedDoctor: '', opFee: 500
  }
};

function applySnapshot(snap) {
  state.patients = snap.patients;
  state.consultations = snap.consultations;
  state.surgeries = snap.surgeries;
  state.services = snap.services;
  state.pharmacy = snap.pharmacy;
  state.billing = snap.billing;
}
