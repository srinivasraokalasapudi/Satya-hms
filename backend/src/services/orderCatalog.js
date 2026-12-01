// Lab tests, scans / imaging and the services that go with each kind of problem.
// No prices here - only the names the doctor can order. (Billing keeps its own flat rates.)
//
// recommend(problem, { doctorName, notes }) -> the tests / scans that are related to the problem,
// plus the complete lists, so the doctor can still order anything else.
const matching = require('./matchingService');

const TOPICS = {
  eye: {
    label: 'eye',
    tests: ['Blood Sugar Test (Fasting & Post-meal)', 'HbA1c (3-Month Sugar)', 'Complete Blood Count (CBC)', 'Lipid Profile', 'Erythrocyte Sedimentation Rate (ESR)', 'Thyroid Profile (T3, T4, TSH)', 'Vitamin A & Vitamin B12'],
    scans: ['Retinal OCT Scan', 'Fundus Photography', 'Visual Field Test (Perimetry)', 'Tonometry (Eye Pressure)', 'Corneal Topography', 'Ultrasound B-Scan (Eye)', 'MRI Brain & Orbits']
  },
  heart: {
    label: 'heart / chest',
    tests: ['Complete Blood Count (CBC)', 'Lipid Profile', 'Cardiac Troponin-I', 'CK-MB (Cardiac Enzyme)', 'Blood Sugar Test (Fasting & Post-meal)', 'HbA1c (3-Month Sugar)', 'hs-CRP (Inflammation)', 'Kidney Function Test (KFT)', 'Serum Electrolytes', 'Thyroid Profile (T3, T4, TSH)', 'Coagulation Profile (PT / INR)'],
    scans: ['ECG', '2D Echocardiography', 'TMT (Treadmill Stress Test)', 'Chest X-Ray', 'CT Coronary Angiography', 'Holter Monitoring (24-Hour ECG)', 'Carotid Doppler']
  },
  pulmo: {
    label: 'lung / breathing',
    tests: ['Complete Blood Count (CBC)', 'Erythrocyte Sedimentation Rate (ESR)', 'C-Reactive Protein (CRP)', 'Sputum Culture & Sensitivity', 'Sputum AFB (TB) Test', 'Total IgE (Allergy)', 'D-Dimer', 'Blood Culture', 'Serum Electrolytes'],
    scans: ['Chest X-Ray', 'HRCT Chest', 'Spirometry (Lung Function Test)', 'ECG', '2D Echocardiography', 'CT Pulmonary Angiography']
  },
  neuro: {
    label: 'neurological',
    tests: ['Complete Blood Count (CBC)', 'Blood Sugar Test (Fasting & Post-meal)', 'HbA1c (3-Month Sugar)', 'Lipid Profile', 'Vitamin B12', 'Vitamin D', 'Thyroid Profile (T3, T4, TSH)', 'Serum Electrolytes', 'Kidney Function Test (KFT)', 'Coagulation Profile (PT / INR)'],
    scans: ['CT Scan (Head)', 'MRI Brain', 'MR Angiography (Brain)', 'EEG', 'Nerve Conduction Study (NCS)', 'Carotid Doppler', 'MRI Cervical Spine']
  },
  ortho: {
    label: 'bone / joint',
    tests: ['Complete Blood Count (CBC)', 'Erythrocyte Sedimentation Rate (ESR)', 'C-Reactive Protein (CRP)', 'Uric Acid', 'Rheumatoid Factor (RA)', 'Serum Calcium', 'Vitamin D', 'Coagulation Profile (PT / INR)', 'Blood Group & Rh Typing'],
    scans: ['X-Ray (Affected Area)', 'CT Scan (Affected Bone)', 'MRI Joint (Knee / Shoulder / Hip)', 'MRI Spine', 'DEXA Bone Density Scan', 'Ultrasound Joint & Soft Tissue', 'Whole-Body Bone Scan']
  },
  abdomen: {
    label: 'abdominal',
    tests: ['Complete Blood Count (CBC)', 'Liver Function Test (LFT)', 'Serum Amylase & Lipase', 'H. pylori Test', 'Stool Routine & Occult Blood', 'Kidney Function Test (KFT)', 'Serum Electrolytes', 'C-Reactive Protein (CRP)', 'Urine Routine', 'Blood Sugar Test (Fasting & Post-meal)', 'Coagulation Profile (PT / INR)'],
    scans: ['Ultrasound Abdomen', 'X-Ray Abdomen', 'CT Scan (Abdomen)', 'Upper GI Endoscopy', 'Colonoscopy', 'MRCP (Liver, Gallbladder & Pancreas)', 'FibroScan (Liver)']
  },
  urology: {
    label: 'kidney / urinary',
    tests: ['Kidney Function Test (KFT)', 'Serum Creatinine & Urea', 'Urine Routine & Culture', 'Serum Electrolytes', 'Uric Acid', 'PSA (Prostate Marker)', 'Serum Calcium', 'Complete Blood Count (CBC)', 'Blood Sugar Test (Fasting & Post-meal)'],
    scans: ['Ultrasound KUB (Kidney, Ureter & Bladder)', 'CT KUB', 'X-Ray KUB', 'Ultrasound Prostate', 'Uroflowmetry', 'IVP (Contrast X-Ray of Urinary Tract)']
  },
  gynae: {
    label: "women's health",
    tests: ['Beta-hCG (Pregnancy Test)', 'Complete Blood Count (CBC)', 'Blood Group & Rh Typing', 'Thyroid Profile (T3, T4, TSH)', 'Serum Prolactin', 'Hormone Profile (LH / FSH / AMH)', 'Blood Sugar Test (Fasting & Post-meal)', 'Urine Routine & Culture', 'Pap Smear'],
    scans: ['Ultrasound Pelvis', 'Transvaginal Ultrasound', 'Obstetric Ultrasound (Growth Scan)', 'Mammography', 'MRI Pelvis']
  },
  ent: {
    label: 'ear / nose / throat',
    tests: ['Complete Blood Count (CBC)', 'Erythrocyte Sedimentation Rate (ESR)', 'Total IgE (Allergy)', 'Throat Swab Culture', 'Blood Sugar Test (Fasting & Post-meal)', 'Thyroid Profile (T3, T4, TSH)'],
    scans: ['X-Ray PNS (Sinuses)', 'CT Scan (PNS / Sinuses)', 'Nasal Endoscopy', 'Audiometry (Hearing Test)', 'Tympanometry', 'Laryngoscopy', 'Ultrasound Neck']
  },
  dental: {
    label: 'dental',
    tests: ['Complete Blood Count (CBC)', 'Blood Sugar Test (Fasting & Post-meal)', 'Coagulation Profile (PT / INR)', 'HbA1c (3-Month Sugar)', 'Vitamin D', 'Serum Calcium'],
    scans: ['Dental X-Ray (IOPA)', 'OPG (Full-Mouth X-Ray)', 'Dental CBCT Scan', 'TMJ X-Ray']
  },
  skin: {
    label: 'skin',
    tests: ['Complete Blood Count (CBC) with Eosinophils', 'Total IgE (Allergy)', 'Erythrocyte Sedimentation Rate (ESR)', 'Skin Scraping (KOH) Test', 'Patch Test (Allergy)', 'Skin Biopsy (Histopathology)', 'Blood Sugar Test (Fasting & Post-meal)', 'Thyroid Profile (T3, T4, TSH)', 'Liver Function Test (LFT)', 'Vitamin D', 'ANA (Autoimmune Screen)'],
    scans: ['Dermoscopy', 'Ultrasound Skin & Soft Tissue']
  },
  endocrine: {
    label: 'diabetes / hormone',
    tests: ['Blood Sugar Test (Fasting & Post-meal)', 'HbA1c (3-Month Sugar)', 'Thyroid Profile (T3, T4, TSH)', 'Lipid Profile', 'Kidney Function Test (KFT)', 'Liver Function Test (LFT)', 'Urine Microalbumin', 'Fasting Insulin', 'Serum Cortisol', 'Serum Calcium', 'Vitamin D'],
    scans: ['Ultrasound Neck (Thyroid)', 'Thyroid Uptake Scan', 'Ultrasound Abdomen', 'ECG', 'Fundus Photography (Diabetic Eye Check)', 'DEXA Bone Density Scan']
  },
  psychiatry: {
    label: 'mental health',
    tests: ['Complete Blood Count (CBC)', 'Thyroid Profile (T3, T4, TSH)', 'Vitamin B12', 'Vitamin D', 'Blood Sugar Test (Fasting & Post-meal)', 'Liver Function Test (LFT)', 'Kidney Function Test (KFT)', 'Serum Electrolytes'],
    scans: ['EEG', 'MRI Brain', 'CT Scan (Head)', 'ECG']
  },
  pediatric: {
    label: 'child health',
    tests: ['Complete Blood Count (CBC)', 'C-Reactive Protein (CRP)', 'Urine Routine & Culture', 'Stool Routine & Occult Blood', 'Blood Sugar Test (Fasting & Post-meal)', 'Serum Electrolytes', 'Widal (Typhoid) Test', 'Dengue NS1 / Antibody', 'Vitamin D'],
    scans: ['Chest X-Ray', 'Ultrasound Abdomen', 'X-Ray (Affected Area)', 'ECG', 'Hearing Screening (OAE)']
  },
  infection: {
    label: 'fever / infection',
    keys: ['fever', 'infection', 'infections', 'cough', 'cold', 'flu', 'chills', 'viral', 'dengue', 'malaria', 'typhoid', 'sore throat', 'body pain', 'weakness', 'fatigue', 'tired'],
    tests: ['Complete Blood Count (CBC)', 'Erythrocyte Sedimentation Rate (ESR)', 'C-Reactive Protein (CRP)', 'Malaria Parasite Test', 'Dengue NS1 / Antibody', 'Widal (Typhoid) Test', 'Blood Culture', 'Urine Routine & Culture', 'Liver Function Test (LFT)', 'Kidney Function Test (KFT)', 'Peripheral Blood Smear', 'Serum Electrolytes'],
    scans: ['Chest X-Ray', 'Ultrasound Abdomen', 'HRCT Chest', 'ECG']
  },
  general: {
    label: 'general check-up',
    tests: ['Complete Blood Count (CBC)', 'Blood Sugar Test (Fasting & Post-meal)', 'Liver Function Test (LFT)', 'Kidney Function Test (KFT)', 'Lipid Profile', 'Thyroid Profile (T3, T4, TSH)', 'Urine Routine', 'Vitamin D', 'Vitamin B12', 'Erythrocyte Sedimentation Rate (ESR)'],
    scans: ['ECG', 'Chest X-Ray', 'Ultrasound Abdomen']
  }
};

const unique = (list) => [...new Set(list)];
const ALL_TESTS = unique(Object.values(TOPICS).flatMap(t => t.tests)).sort((a, b) => a.localeCompare(b));
const ALL_SCANS = unique(Object.values(TOPICS).flatMap(t => t.scans)).sort((a, b) => a.localeCompare(b));

// Topics for a piece of text, best match first (matching categories + the fever / infection words).
function topicsFromText(text) {
  const t = matching.normalise(text);
  if (!t.trim()) return [];
  const found = matching.matchCategories(text).filter(x => TOPICS[x.id]).map(x => ({ id: x.id, score: x.score }));
  const infScore = TOPICS.infection.keys.filter(k => matching.hasWord(t, k)).length;
  if (infScore) found.push({ id: 'infection', score: infScore });
  return found.sort((a, b) => b.score - a.score).map(x => x.id);
}

// Which problem field(s) apply: the patient's problem -> the consulting doctor's specialty -> doctor-written notes.
function topicIds({ problem, doctorName, notes } = {}) {
  let ids = topicsFromText(problem);
  if (!ids.length) {
    const cat = matching.categoryFromDoctor(doctorName);
    if (cat && TOPICS[cat.id]) ids = [cat.id];
  }
  if (!ids.length) ids = topicsFromText(notes);
  return ids.length ? ids.slice(0, 3) : ['general'];
}

function recommend(input = {}) {
  const ids = topicIds(input);
  return {
    primaryId: ids[0],
    topics: ids.map(id => TOPICS[id].label),
    tests: unique(ids.flatMap(id => TOPICS[id].tests)),
    scans: unique(ids.flatMap(id => TOPICS[id].scans)),
    allTests: ALL_TESTS,
    allScans: ALL_SCANS
  };
}

module.exports = { recommend, ALL_TESTS, ALL_SCANS };
