// Problem -> doctor / surgeon matching.
//
// One shared "category" table (eye, heart, bone, ...) is used for BOTH doctors and surgeons, so the
// surgeon always belongs to the same field as the consulting doctor and the patient's problem.
// A category can have "subtypes" (e.g. spine, knee/hip, retina) that pick the more specific specialist.
// Matching reads the live, admin-editable doctor / surgeon lists, so renamed or new specialties
// (e.g. "Eye Surgeon" instead of "Ophthalmic Surgeon") still work.
const store = require('../db');

const GENERIC_DOCTOR_KEYS = ['general', 'medicine', 'physician'];

const CATEGORIES = [
  {
    id: 'eye', label: 'eye',
    problem: ['eye', 'vision', 'sight', 'cataract', 'retina', 'retinal', 'ocular', 'glaucoma', 'cornea', 'blurred', 'blurry', 'blur', 'squint', 'eyelid', 'conjunctivitis', 'ophthal'],
    doctor: ['ophthal', 'eye', 'retina'],
    surgeon: ['ophthal', 'eye', 'retina', 'ocular', 'cataract'],
    surgery: 'Cataract / Ocular Surgery',
    subtypes: [
      { words: ['retina', 'retinal', 'floaters', 'detachment', 'cornea', 'glaucoma'], doctor: ['retina', 'cornea'], surgeon: ['retina', 'vitreo'], surgery: 'Vitreo-Retinal Surgery' }
    ]
  },
  {
    id: 'heart', label: 'heart / chest',
    problem: ['heart', 'chest', 'cardiac', 'cardio', 'bp', 'blood pressure', 'palpitation', 'palpitations', 'angina', 'blockage', 'stent', 'varicose', 'vascular', 'artery'],
    doctor: ['cardio', 'heart'],
    surgeon: ['cardiac', 'cardio', 'heart', 'vascular'],
    surgery: 'Cardiac Intervention',
    subtypes: [
      { words: ['angina', 'blockage', 'blocked', 'attack', 'stent'], doctor: ['interventional'], surgeon: ['cardiac', 'cardio'], surgery: 'Cardiac Intervention (Angioplasty / Bypass)' },
      { words: ['varicose', 'vein', 'veins', 'artery', 'clot', 'vascular'], doctor: ['cardio'], surgeon: ['vascular'], surgery: 'Vascular Surgery' }
    ]
  },
  {
    id: 'pulmo', label: 'lung / breathing',
    problem: ['lung', 'lungs', 'asthma', 'pneumonia', 'breathing', 'breathless', 'breathlessness', 'wheezing', 'tuberculosis', 'tb', 'bronchitis', 'copd', 'respiratory'],
    doctor: ['pulmo', 'lung', 'chest'],
    surgeon: ['lung', 'pulmo', 'thoracic'],
    surgery: 'Thoracic (Lung) Surgery'
  },
  {
    id: 'neuro', label: 'neurological',
    problem: ['brain', 'head', 'headache', 'migraine', 'dizzy', 'dizziness', 'seizure', 'seizures', 'stroke', 'paralysis', 'numbness', 'nerve', 'neuro', 'faint', 'fainting', 'epilepsy'],
    doctor: ['neuro', 'brain'],
    surgeon: ['neuro', 'brain'],
    surgery: 'Neurosurgical Procedure',
    subtypes: [
      { words: ['stroke', 'seizure', 'seizures', 'epilepsy', 'paralysis'], doctor: ['stroke', 'epilepsy'], surgeon: ['neuro'], surgery: 'Neurosurgical Procedure' }
    ]
  },
  {
    id: 'ortho', label: 'bone / joint',
    problem: ['bone', 'bones', 'fracture', 'fractured', 'crack', 'cracked', 'broken', 'joint', 'joints', 'knee', 'ortho', 'orthopedic', 'orthopaedic', 'sprain', 'back pain', 'spine', 'disc', 'sciatica', 'shoulder', 'hip', 'ligament', 'arthritis', 'dislocation', 'dislocated'],
    doctor: ['ortho', 'bone', 'joint'],
    surgeon: ['ortho', 'bone', 'joint', 'trauma', 'spine'],
    surgery: 'Fracture Fixation / ORIF Surgery',
    subtypes: [
      { words: ['spine', 'back pain', 'disc', 'sciatica'], doctor: ['spine'], surgeon: ['spine'], surgery: 'Spine Surgery' },
      { words: ['knee', 'hip', 'arthritis', 'joint', 'joints', 'shoulder', 'ligament'], doctor: ['joint', 'replacement'], surgeon: ['joint', 'replacement'], surgery: 'Joint Replacement / Arthroscopic Surgery' },
      { words: ['fracture', 'fractured', 'crack', 'cracked', 'broken', 'dislocation', 'dislocated'], doctor: ['ortho'], surgeon: ['trauma'], surgery: 'Fracture Fixation / ORIF Surgery' }
    ]
  },
  {
    id: 'abdomen', label: 'abdominal',
    problem: ['stomach', 'abdomen', 'abdominal', 'appendix', 'appendicitis', 'hernia', 'gall', 'gallbladder', 'gallstone', 'gallstones', 'gastric', 'gastritis', 'acidity', 'heartburn', 'ulcer', 'intestine', 'intestinal', 'bowel', 'belly', 'piles', 'vomiting', 'indigestion', 'liver', 'pancreas'],
    doctor: ['gastro', 'general', 'medicine'],
    surgeon: ['general', 'laparoscopic', 'abdominal', 'gastro'],
    surgery: 'Laparoscopic Abdominal Surgery',
    subtypes: [
      { words: ['gastric', 'gastritis', 'acidity', 'heartburn', 'ulcer', 'intestine', 'intestinal', 'bowel', 'piles', 'liver', 'pancreas', 'indigestion', 'vomiting'], doctor: ['gastro'], surgeon: ['gastro'], surgery: 'Gastrointestinal Surgery' },
      { words: ['appendix', 'appendicitis', 'hernia', 'gall', 'gallbladder', 'gallstone', 'gallstones'], doctor: ['gastro'], surgeon: ['general'], surgery: 'Laparoscopic Abdominal Surgery' }
    ]
  },
  {
    id: 'urology', label: 'kidney / urinary',
    problem: ['kidney', 'kidneys', 'urine', 'urinary', 'prostate', 'bladder', 'stone', 'stones', 'uti', 'urology'],
    doctor: ['urolog', 'nephro'],
    surgeon: ['urolog', 'urinary', 'kidney'],
    surgery: 'Urological Procedure (Stone / Prostate)'
  },
  {
    id: 'gynae', label: "women's health",
    problem: ['pregnancy', 'pregnant', 'period', 'periods', 'menstrual', 'ovary', 'uterus', 'gynec', 'gynaec', 'fibroid', 'fibroids', 'pcos', 'delivery', 'cesarean', 'caesarean'],
    doctor: ['gynae', 'gynec', 'obstet'],
    surgeon: ['gynae', 'gynec', 'obstet'],
    surgery: 'Gynaecological / Obstetric Surgery'
  },
  {
    id: 'ent', label: 'ear / nose / throat',
    problem: ['ear', 'earache', 'nose', 'throat', 'sinus', 'tonsil', 'tonsils', 'hearing', 'ent'],
    doctor: ['ent', 'otolaryng'],
    surgeon: ['ent', 'otolaryng'],
    surgery: 'ENT Surgical Procedure'
  },
  {
    id: 'dental', label: 'dental',
    problem: ['tooth', 'teeth', 'toothache', 'dental', 'gum', 'gums', 'jaw', 'cavity', 'molar', 'wisdom'],
    doctor: ['dentist', 'dental', 'oral'],
    surgeon: ['maxillofacial', 'dental', 'oral'],
    surgery: 'Oral & Maxillofacial Surgery'
  },
  {
    id: 'skin', label: 'skin',
    problem: ['skin', 'rash', 'allergy', 'allergic', 'itch', 'itching', 'eczema', 'acne', 'hives', 'dermatitis', 'psoriasis', 'burn', 'burns', 'scar', 'wound', 'cosmetic'],
    doctor: ['derma', 'skin'],
    surgeon: ['plastic', 'cosmetic', 'derma', 'skin'],
    surgery: 'Skin / Plastic Surgery'
  },
  {
    id: 'endocrine', label: 'diabetes / hormone',
    problem: ['sugar', 'diabetes', 'diabetic', 'thyroid', 'hormone', 'hormonal', 'obesity', 'goitre', 'goiter', 'thirst'],
    doctor: ['endocrin', 'diabet'],
    surgeon: ['endocrine', 'thyroid'],
    surgery: 'Thyroid / Endocrine Surgery'
  },
  {
    id: 'psychiatry', label: 'mental health',
    problem: ['stress', 'anxiety', 'depression', 'insomnia', 'panic', 'mental', 'mood'],
    doctor: ['psychiatr', 'mental'],
    surgeon: [],                                  // no surgical field: the General Surgeon is the fallback
    surgery: null
  },
  {
    id: 'pediatric', label: 'child health',        // last on purpose: a specific organ problem wins over "child"
    problem: ['child', 'children', 'baby', 'infant', 'newborn', 'toddler', 'kid', 'pediatric', 'paediatric', 'vaccination'],
    doctor: ['pediatric', 'paediatric', 'child'],
    surgeon: ['pediatric', 'paediatric'],
    surgery: 'Pediatric Surgery'
  }
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalise = (t) => ' ' + String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';

// Short words must match as whole words (so "ear" never matches "heart"); longer ones match as a prefix
// (so "fractured" style endings still work).
function hasWord(normText, word) {
  const w = esc(normalise(word).trim());
  const re = new RegExp('\\b' + w + (word.length <= 5 ? '(?:s|es)?\\b' : ''));
  return re.test(normText);
}

// Specialty text match on word starts: "urolog" must not match "Neurology", and the short key "ent" must not
// match "Dentistry" or "Gastroenterology". Short keys (<=4 letters) must be whole words (plural allowed).
function specHas(spec, key) {
  const s = String(spec || '').toLowerCase();
  const re = key.length <= 4 ? new RegExp('\\b' + esc(key) + '(?:s|es)?\\b') : new RegExp('\\b' + esc(key));
  return re.test(s);
}
// Lower number = the specialty matched an earlier (more specific) key; 99 = no match.
function keyRank(spec, keys) {
  const i = keys.findIndex(k => specHas(spec, k));
  return i === -1 ? 99 : i;
}

function categoryFromText(text) {
  const t = normalise(text);
  if (!t.trim()) return null;
  let best = null, bestScore = 0;
  for (const cat of CATEGORIES) {
    const score = cat.problem.filter(w => hasWord(t, w)).length;
    if (score > bestScore) { best = cat; bestScore = score; }
  }
  return best;
}

// Consulting doctor's specialty -> category ("Ophthalmology (Eye)" -> eye). General medicine gives no hint.
function categoryFromDoctor(doctorName) {
  if (!doctorName) return null;
  const doc = (store.get().doctors || []).find(d => (d.name || '').toLowerCase() === String(doctorName).toLowerCase());
  if (!doc?.specialty) return null;
  return CATEGORIES.find(cat => cat.doctor.filter(k => !GENERIC_DOCTOR_KEYS.includes(k)).some(k => specHas(doc.specialty, k))) || null;
}

// Priority: the patient's problem -> the consulting doctor's specialty -> doctor-written notes.
function classify({ problem, doctorName, notes } = {}) {
  let cat = categoryFromText(problem);
  if (cat) return { category: cat, source: 'problem' };
  cat = categoryFromDoctor(doctorName);
  if (cat) return { category: cat, source: 'doctor' };
  cat = categoryFromText(notes);
  if (cat) return { category: cat, source: 'notes' };
  return { category: null, source: null };
}

// More specific specialist inside a category (spine, knee/hip, retina ...), based on the problem words.
function subtypeFor(cat, problemText) {
  const t = normalise(problemText);
  return (cat.subtypes || []).find(st => st.words.some(w => hasWord(t, w))) || null;
}

// Every category that the text mentions, best match first: [{ id, label, score }].
function matchCategories(text) {
  const t = normalise(text);
  if (!t.trim()) return [];
  return CATEGORIES
    .map(cat => ({ id: cat.id, label: cat.label, score: cat.problem.filter(w => hasWord(t, w)).length }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

const SOURCE_TEXT = { problem: 'the patient problem', doctor: "the consulting doctor's specialty", notes: "the doctor's notes" };

// ---------------- DOCTORS ----------------
function findDoctors(cat, problemText) {
  const list = store.get().doctors || [];
  const st = subtypeFor(cat, problemText);
  if (st) {                                       // a sub-specialist first (e.g. spine, retina)
    const sub = list.filter(d => st.doctor.some(k => specHas(d.specialty, k)))
      .sort((a, b) => keyRank(a.specialty, st.doctor) - keyRank(b.specialty, st.doctor));
    // keep only doctors that also belong to this category, so a sub-key never pulls in unrelated people
    const inCat = sub.filter(d => cat.doctor.some(k => specHas(d.specialty, k)));
    if (inCat.length) return inCat;
  }
  for (const key of cat.doctor) {                 // keys are ordered: most specific first
    const hits = list.filter(d => specHas(d.specialty, key));
    if (hits.length) return hits;
  }
  return [];
}

function generalDoctor() {
  const list = store.get().doctors || [];
  return list.find(d => GENERIC_DOCTOR_KEYS.some(k => specHas(d.specialty, k)))
    || list[0]
    || { id: 'none', name: 'General Physician', specialty: 'General Medicine', experience: '-', icon: 'stethoscope', opFee: 500 };
}

function matchDoctor(problemText) {
  if (!String(problemText || '').trim()) {
    return { doctor: generalDoctor(), reason: 'Default General Physician selected from records.' };
  }
  const { category } = classify({ problem: problemText });
  if (!category) return { doctor: generalDoctor(), reason: 'Matched General Medicine record.' };
  const hits = findDoctors(category, problemText);
  if (hits.length) {
    return { doctor: hits[0], reason: `Matched ${hits[0].specialty} record for ${category.label} symptoms.` };
  }
  return { doctor: generalDoctor(), reason: `No ${category.label} specialist in the records - General Medicine selected.` };
}

// ---------------- SURGEONS ----------------
// Every surgeon of the field, most specific first (sub-specialist, then the earliest category key).
function findSurgeons(cat, problemText) {
  const list = store.get().surgeons || [];
  const st = subtypeFor(cat, problemText);
  const inCat = list.filter(s => cat.surgeon.some(k => specHas(s.specialty, k)));
  const rank = (s) => (st ? keyRank(s.specialty, st.surgeon) : 0) * 100 + keyRank(s.specialty, cat.surgeon);
  return inCat.map((s, i) => ({ s, i, r: rank(s) })).sort((a, b) => a.r - b.r || a.i - b.i).map(x => x.s);
}

function generalSurgeon() {
  const list = store.get().surgeons || [];
  const general = CATEGORIES.find(c => c.id === 'abdomen');
  return list.find(s => specHas(s.specialty, 'general')) || list.find(s => general.surgeon.some(k => specHas(s.specialty, k))) || list[0] || null;
}

// Returns { surgeon, reason, candidates, recommendedIds, category, surgeryName }.
// candidates = every surgeon of the matching field (the UI lists these first).
function matchSurgeon(problemText, notesText = '', doctorName = '') {
  const { category, source } = classify({ problem: problemText, doctorName, notes: notesText });
  const st = category ? subtypeFor(category, problemText) : null;
  const surgeryName = category && (st?.surgery || category.surgery) ? `Emergency ${st?.surgery || category.surgery}` : 'Emergency Surgical Procedure';
  const list = store.get().surgeons || [];

  if (!list.length) {
    return { surgeon: null, reason: 'No surgeons are available in the records.', candidates: [], recommendedIds: [], category: category?.id || null, surgeryName };
  }

  if (category) {
    const candidates = findSurgeons(category, problemText);
    if (candidates.length) {
      // If the consulting doctor is also a surgeon in this field, keep the same person.
      const surgeon = candidates.find(s => (s.name || '').toLowerCase() === String(doctorName).toLowerCase()) || candidates[0];
      return {
        surgeon,
        reason: `Matched ${surgeon.specialty} for ${category.label} problem (from ${SOURCE_TEXT[source]}).`,
        candidates, recommendedIds: candidates.map(s => s.id), category: category.id, surgeryName
      };
    }
    const fallback = generalSurgeon();
    return {
      surgeon: fallback,
      reason: `No ${category.label} surgeon in the records - ${fallback.specialty} selected. Please choose another surgeon if needed.`,
      candidates: [], recommendedIds: [fallback.id], category: category.id, surgeryName
    };
  }

  const fallback = generalSurgeon();
  return {
    surgeon: fallback,
    reason: `Problem type not recognised - ${fallback.specialty} selected from records. Please confirm the surgeon.`,
    candidates: [], recommendedIds: [fallback.id], category: null, surgeryName
  };
}

// Used by the surgery queue: which surgeons suit this surgery, and is the assigned one a good match?
function surgeryMatchInfo(db, surgery) {
  const patient = db.patients.find(p => p.id === surgery.patientId);
  const m = matchSurgeon(patient?.problem || '', '', surgery.doctorName);
  return {
    recommendedSurgeonIds: m.recommendedIds,
    surgeonRelated: Boolean(surgery.surgeonId && m.recommendedIds.includes(surgery.surgeonId))
  };
}

module.exports = { matchDoctor, matchSurgeon, surgeryMatchInfo, classify, matchCategories, categoryFromDoctor, hasWord, normalise };
