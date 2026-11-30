// Reference data and initial demo records (extracted from the original single-file app).

const DOCTORS = [
  { id: 'd1', name: 'Dr. Rajesh Sharma', specialty: 'Cardiology', experience: '14 Yrs', icon: 'heart-pulse', opFee: 500 },
  { id: 'd2', name: 'Dr. Ananya Patel', specialty: 'Ophthalmology (Eye)', experience: '9 Yrs', icon: 'eye', opFee: 500 },
  { id: 'd3', name: 'Dr. Vikram Sethi', specialty: 'General Medicine', experience: '12 Yrs', icon: 'stethoscope', opFee: 500 },
  { id: 'd4', name: 'Dr. Meera Nambiar', specialty: 'Neurology', experience: '16 Yrs', icon: 'activity', opFee: 500 },
  { id: 'd5', name: 'Dr. Suresh Rao', specialty: 'Orthopedics', experience: '11 Yrs', icon: 'bone', opFee: 500 },
  { id: 'd6', name: 'Dr. Kavita Deshmukh', specialty: 'Dermatology & Skin', experience: '10 Yrs', icon: 'sparkles', opFee: 500 }
];

const SURGEONS = [
  { id: 's1', name: 'Dr. Arvind Swamy', specialty: 'Ophthalmic Surgeon', experience: '18 Yrs', fee: 25000 },
  { id: 's2', name: 'Dr. Kavita Menon', specialty: 'General & Laparoscopic Surgeon', experience: '15 Yrs', fee: 45000 },
  { id: 's3', name: 'Dr. Sanjay Gupta', specialty: 'Cardiac Surgeon', experience: '20 Yrs', fee: 120000 },
  { id: 's4', name: 'Dr. Suresh Rao', specialty: 'Orthopedic Trauma Surgeon', experience: '11 Yrs', fee: 55000 }
];

// A brand-new, empty hospital record book (no patients, queue, orders or bills).
// Doctors and surgeons are reference data and live in DOCTORS / SURGEONS above.
function buildSeed() {
  return {
    patients: [],
    consultations: [],
    surgeries: [],
    services: { bloodTests: [], scans: [] },
    pharmacy: [],
    billing: []
  };
}

module.exports = { DOCTORS, SURGEONS, buildSeed };
