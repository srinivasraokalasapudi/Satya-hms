// Reference data and initial demo records (extracted from the original single-file app).

const DOCTORS = [
  { id: 'd1', name: 'Dr. Rajesh Sharma', specialty: 'Cardiology', experience: '14 Yrs', icon: 'heart-pulse', opFee: 500 },
  { id: 'd2', name: 'Dr. Ananya Patel', specialty: 'Ophthalmology (Eye)', experience: '9 Yrs', icon: 'eye', opFee: 500 },
  { id: 'd3', name: 'Dr. Vikram Sethi', specialty: 'General Medicine', experience: '12 Yrs', icon: 'stethoscope', opFee: 500 },
  { id: 'd4', name: 'Dr. Meera Nambiar', specialty: 'Neurology', experience: '16 Yrs', icon: 'activity', opFee: 500 },
  { id: 'd5', name: 'Dr. Suresh Rao', specialty: 'Orthopedics', experience: '11 Yrs', icon: 'bone', opFee: 500 },
  { id: 'd6', name: 'Dr. Kavita Deshmukh', specialty: 'Dermatology & Skin', experience: '10 Yrs', icon: 'sparkles', opFee: 500 },
  { id: 'd7', name: 'Dr. Lakshmi Prasad', specialty: 'Ophthalmology (Retina & Cornea)', experience: '13 Yrs', icon: 'eye', opFee: 500 },
  { id: 'd8', name: 'Dr. Arjun Reddy', specialty: 'Interventional Cardiology', experience: '10 Yrs', icon: 'heart-pulse', opFee: 500 },
  { id: 'd9', name: 'Dr. Neha Kulkarni', specialty: 'Gastroenterology', experience: '12 Yrs', icon: 'stethoscope', opFee: 500 },
  { id: 'd10', name: 'Dr. Ramesh Babu', specialty: 'ENT (Ear, Nose & Throat)', experience: '15 Yrs', icon: 'ear', opFee: 500 },
  { id: 'd11', name: 'Dr. Sunita Rao', specialty: 'Obstetrics & Gynaecology', experience: '17 Yrs', icon: 'baby', opFee: 500 },
  { id: 'd12', name: 'Dr. Prakash Iyer', specialty: 'Urology', experience: '14 Yrs', icon: 'droplets', opFee: 500 },
  { id: 'd13', name: 'Dr. Farhan Ali', specialty: 'Pulmonology (Chest & Lungs)', experience: '11 Yrs', icon: 'wind', opFee: 500 },
  { id: 'd14', name: 'Dr. Anil Kumar', specialty: 'Endocrinology & Diabetes', experience: '13 Yrs', icon: 'activity', opFee: 500 },
  { id: 'd15', name: 'Dr. Divya Menon', specialty: 'Pediatrics (Child Health)', experience: '9 Yrs', icon: 'baby', opFee: 500 },
  { id: 'd16', name: 'Dr. Sameer Khan', specialty: 'Dentistry & Oral Care', experience: '8 Yrs', icon: 'smile', opFee: 500 },
  { id: 'd17', name: 'Dr. Pooja Nair', specialty: 'Psychiatry', experience: '10 Yrs', icon: 'brain', opFee: 500 },
  { id: 'd18', name: 'Dr. Harish Venkat', specialty: 'Orthopedics (Joint Replacement & Spine)', experience: '16 Yrs', icon: 'bone', opFee: 500 },
  { id: 'd19', name: 'Dr. Shalini Verma', specialty: 'Neurology (Stroke & Epilepsy)', experience: '12 Yrs', icon: 'brain', opFee: 500 },
  { id: 'd20', name: 'Dr. Padma Latha', specialty: 'General Medicine (Family Physician)', experience: '18 Yrs', icon: 'stethoscope', opFee: 500 }
];

const SURGEONS = [
  { id: 's1', name: 'Dr. Arvind Swamy', specialty: 'Ophthalmic Surgeon', experience: '18 Yrs', fee: 25000 },
  { id: 's2', name: 'Dr. Kavita Menon', specialty: 'General & Laparoscopic Surgeon', experience: '15 Yrs', fee: 45000 },
  { id: 's3', name: 'Dr. Sanjay Gupta', specialty: 'Cardiac Surgeon', experience: '20 Yrs', fee: 120000 },
  { id: 's4', name: 'Dr. Suresh Rao', specialty: 'Orthopedic Trauma Surgeon', experience: '11 Yrs', fee: 55000 },
  { id: 's5', name: 'Dr. Rohit Malhotra', specialty: 'Neurosurgeon', experience: '19 Yrs', fee: 150000 },
  { id: 's6', name: 'Dr. Anita Krishnan', specialty: 'ENT Surgeon', experience: '14 Yrs', fee: 35000 },
  { id: 's7', name: 'Dr. Vivek Anand', specialty: 'Urologic Surgeon', experience: '16 Yrs', fee: 60000 },
  { id: 's8', name: 'Dr. Rekha Subramanian', specialty: 'Gynaecologic & Obstetric Surgeon', experience: '17 Yrs', fee: 55000 },
  { id: 's9', name: 'Dr. Manoj Tandon', specialty: 'Plastic & Reconstructive Surgeon', experience: '13 Yrs', fee: 70000 },
  { id: 's10', name: 'Dr. Zoya Hussain', specialty: 'Oral & Maxillofacial Surgeon', experience: '10 Yrs', fee: 30000 },
  { id: 's11', name: 'Dr. Karthik Raman', specialty: 'Orthopedic Joint Replacement Surgeon', experience: '17 Yrs', fee: 150000 },
  { id: 's12', name: 'Dr. Nikhil Joshi', specialty: 'Spine Surgeon', experience: '15 Yrs', fee: 140000 },
  { id: 's13', name: 'Dr. Lakshmi Narayan', specialty: 'Vitreo-Retinal (Retina) Surgeon', experience: '14 Yrs', fee: 40000 },
  { id: 's14', name: 'Dr. Sandeep Chawla', specialty: 'Gastrointestinal & Laparoscopic Surgeon', experience: '16 Yrs', fee: 65000 },
  { id: 's15', name: 'Dr. Madhavi Rao', specialty: 'Cardiothoracic & Vascular Surgeon', experience: '21 Yrs', fee: 130000 },
  { id: 's16', name: 'Dr. Pradeep Nair', specialty: 'Pediatric Surgeon', experience: '15 Yrs', fee: 50000 },
  { id: 's17', name: 'Dr. Ayesha Farooq', specialty: 'Lung (Thoracic) Surgeon', experience: '13 Yrs', fee: 110000 },
  { id: 's18', name: 'Dr. Gopal Krishna', specialty: 'Thyroid & Endocrine Surgeon', experience: '12 Yrs', fee: 60000 }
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
