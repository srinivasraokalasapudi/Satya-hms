const store = require('../db');

// Find a doctor by specialty keyword in the (admin-editable) doctor list.
function pickDoctor(keyword) {
  const list = store.get().doctors || [];
  const k = keyword.toLowerCase();
  return list.find(d => (d.specialty || '').toLowerCase().includes(k))
    || list.find(d => (d.specialty || '').toLowerCase().includes('general'))
    || list[0]
    || { id: 'none', name: 'General Physician', specialty: 'General Medicine', experience: '-', icon: 'stethoscope', opFee: 500 };
}

function analyzeDoctorFromRecords(problemText) {
  const text = (problemText || '').toLowerCase().trim();
  const has = (...words) => words.some(w => text.includes(w));

  if (!text) {
    return { doctor: pickDoctor('general'), reason: 'Default General Physician selected from records.' };
  }
  if (has('eye', 'vision', 'sight', 'cataract', 'retina')) {
    return { doctor: pickDoctor('ophthal'), reason: 'Matched Ophthalmology record for eye symptoms.' };
  }
  if (has('heart', 'chest', 'bp', 'cardio')) {
    return { doctor: pickDoctor('cardio'), reason: 'Matched Cardiology record for chest symptoms.' };
  }
  if (has('brain', 'head', 'dizzy', 'migraine')) {
    return { doctor: pickDoctor('neuro'), reason: 'Matched Neurology record for neurological symptoms.' };
  }
  if (has('bone', 'fracture', 'joint', 'crack', 'ortho')) {
    return { doctor: pickDoctor('ortho'), reason: 'Matched Orthopedics record for bone/joint symptoms.' };
  }
  if (has('skin', 'rash', 'allergy', 'itch')) {
    return { doctor: pickDoctor('derma'), reason: 'Matched Dermatology record for skin symptoms.' };
  }
  return { doctor: pickDoctor('general'), reason: 'Matched General Medicine record.' };
}

function suggestMedicinesByAI(problemText, notesText = '') {
  const combined = `${problemText || ''} ${notesText || ''}`.toLowerCase();
  const meds = [];
  const reasons = [];

  if (combined.includes('crack') || combined.includes('fracture') || combined.includes('bone') || combined.includes('joint') || combined.includes('pain')) {
    meds.push('Ibuprofen 400mg', 'Paracetamol 500mg', 'Calcium + Vitamin D3 Supplement');
    reasons.push('pain/bone support');
  }
  if (combined.includes('eye') || combined.includes('vision') || combined.includes('sight') || combined.includes('cataract')) {
    meds.push('Carboxymethylcellulose Lubricant Eye Drops 10ml', 'Moxifloxacin Ophthalmic Drops');
    reasons.push('eye drops');
  }
  if (combined.includes('fever') || combined.includes('infection') || combined.includes('cough') || combined.includes('cold')) {
    meds.push('Azithromycin 500mg', 'Paracetamol 650mg');
    reasons.push('antipyretics');
  }
  if (combined.includes('chest') || combined.includes('heart') || combined.includes('bp')) {
    meds.push('Aspirin 75mg', 'Atorvastatin 10mg');
    reasons.push('cardiac care');
  }

  if (meds.length === 0) {
    meds.push('Paracetamol 500mg', 'Pantoprazole 40mg', 'Multivitamin Tablet');
    reasons.push('general care');
  }

  const uniqueMeds = [...new Set(meds)];
  return {
    medicinesText: uniqueMeds.join(', '),
    medicinesArray: uniqueMeds,
    reason: `AI suggested ${uniqueMeds.length} medicines (${reasons.join('; ')})`
  };
}

function suggestEmergencySurgeryByAI(problemText, notesText = '') {
  const combined = `${problemText || ''} ${notesText || ''}`.toLowerCase();
  if (combined.includes('crack') || combined.includes('fracture') || combined.includes('bone')) {
    return 'Emergency Fracture Fixation / ORIF Surgery';
  }
  if (combined.includes('eye') || combined.includes('vision') || combined.includes('cataract')) {
    return 'Emergency Cataract / Ocular Surgery';
  }
  if (combined.includes('heart') || combined.includes('chest') || combined.includes('cardiac')) {
    return 'Emergency Cardiac Intervention';
  }
  return 'Emergency Surgical Procedure';
}

// ---------- AI Surgeon matching (used when a patient is routed to surgery) ----------
// Picks the best surgeon from the (admin-editable) surgeon list by problem / notes / surgery type.
function pickSurgeon(keyword) {
  const list = store.get().surgeons || [];
  const k = keyword.toLowerCase();
  return list.find(s => (s.specialty || '').toLowerCase().includes(k)) || null;
}

function analyzeSurgeonFromRecords(problemText, notesText = '') {
  const text = `${problemText || ''} ${notesText || ''}`.toLowerCase();
  const has = (...words) => words.some(w => text.includes(w));
  const list = store.get().surgeons || [];

  let surgeon = null, reason = '';
  if (has('eye', 'vision', 'sight', 'cataract', 'retina', 'ocular')) {
    surgeon = pickSurgeon('ophthal');
    reason = 'Matched Ophthalmic Surgeon for eye / vision problem.';
  } else if (has('heart', 'chest', 'cardiac', 'cardio', 'bp')) {
    surgeon = pickSurgeon('cardiac');
    reason = 'Matched Cardiac Surgeon for heart / chest problem.';
  } else if (has('bone', 'fracture', 'crack', 'joint', 'knee', 'ortho', 'sprain')) {
    surgeon = pickSurgeon('ortho');
    reason = 'Matched Orthopedic Trauma Surgeon for bone / joint injury.';
  } else if (has('stomach', 'abdomen', 'abdominal', 'appendix', 'hernia', 'gall', 'gastric', 'ulcer')) {
    surgeon = pickSurgeon('general');
    reason = 'Matched General & Laparoscopic Surgeon for abdominal problem.';
  }
  if (!surgeon) {
    surgeon = pickSurgeon('general') || list[0] || null;
    reason = surgeon ? 'No specific match found - General Surgeon selected from records.' : 'No surgeons are available in the records.';
  }
  return { surgeon, reason };
}


// ---------- AI-drafted Doctor Clinical Notes ----------
// Each topic: keywords that trigger it + the structured pieces of the note.
const NOTE_TOPICS = [
  {
    keys: ['eye', 'vision', 'sight', 'cataract', 'retina', 'blur'],
    impression: 'Possible refractive error / digital eye strain; dry eye, cataract or retinal involvement to be ruled out if vision stays blurred.',
    assess: 'visual acuity, intraocular pressure, slit-lamp and fundus examination.',
    investigations: 'Retinal OCT Scan if blurred vision persists; Blood Sugar Test to exclude diabetic eye changes.',
    advice: 'Follow the 20-20-20 rule for screen use, use lubricating eye drops as prescribed, avoid rubbing the eyes and get enough sleep.',
    urgent: 'sudden loss of vision, severe eye pain, flashes of light or a curtain-like shadow over the vision.',
    followUp: 'Review in 1-2 weeks.'
  },
  {
    keys: ['chest', 'heart', 'cardio', 'bp', 'palpitation', 'breathless'],
    impression: 'Chest discomfort - a cardiac cause (angina / hypertensive response) must be excluded; musculoskeletal or acid-related causes are also possible.',
    assess: 'blood pressure, pulse, SpO2, heart sounds and ECG.',
    investigations: 'ECG, Lipid Profile, Complete Blood Count (CBC), Blood Sugar Test.',
    advice: 'Rest, avoid strenuous activity, reduce salt and fried food, and avoid smoking and alcohol.',
    urgent: 'chest pain spreading to the arm or jaw, sweating, breathlessness or fainting - go to the emergency department immediately.',
    followUp: 'Review within 3-5 days with reports; sooner if symptoms worsen.'
  },
  {
    keys: ['head', 'migraine', 'dizzy', 'dizziness', 'brain', 'faint', 'seizure'],
    impression: 'Headache / dizziness - possible tension-type headache or migraine; secondary causes (raised BP, anaemia, neurological) to be excluded.',
    assess: 'blood pressure, neurological examination (cranial nerves, power, reflexes), vision, sleep and stress history.',
    investigations: 'Complete Blood Count (CBC), Blood Sugar Test; CT Scan (Head) or MRI Scan only if red-flag signs are present.',
    advice: 'Stay hydrated, keep regular sleep, limit screen time and caffeine, and avoid known triggers.',
    urgent: 'sudden severe headache, weakness or numbness, slurred speech, repeated vomiting or seizures.',
    followUp: 'Review in 1 week; keep a headache diary.'
  },
  {
    keys: ['gastric', 'stomach', 'acidity', 'acid', 'gas', 'abdomen', 'abdominal', 'belly', 'vomit', 'nausea', 'indigestion', 'digestion', 'ulcer', 'heartburn', 'bloating', 'constipation', 'diarrhea', 'diarrhoea', 'loose motion'],
    impression: 'Acid-related gastric disturbance (gastritis / dyspepsia) is likely; H. pylori infection and peptic ulcer to be considered if symptoms persist.',
    assess: 'abdominal examination (epigastric tenderness), hydration status, diet and medication history (NSAIDs, spicy / oily food).',
    investigations: 'Complete Blood Count (CBC), Liver Function Test; Ultrasound of the abdomen and H. pylori test if symptoms persist.',
    advice: 'Take small, frequent meals; avoid spicy and oily food, tea / coffee, alcohol and late-night eating; do not lie down right after meals; take the acid-reducing medicine before food.',
    urgent: 'black stools, vomiting blood, severe persistent abdominal pain, unexplained weight loss or difficulty swallowing.',
    followUp: 'Review in 5-7 days; sooner if there is no relief.'
  },
  {
    keys: ['crack', 'fracture', 'bone', 'joint', 'ortho', 'knee', 'back pain', 'sprain', 'swelling'],
    impression: 'Bone / joint injury or pain - fracture, ligament or soft-tissue injury to be confirmed.',
    assess: 'site of tenderness, swelling, deformity, range of movement, distal pulses and sensation.',
    investigations: 'X-ray of the affected area (MRI Scan / CT if the X-ray is inconclusive); Complete Blood Count (CBC) if surgery is planned.',
    advice: 'Rest and immobilise the limb, apply ice for 15-20 minutes, keep it elevated and avoid weight-bearing until cleared.',
    urgent: 'numbness, a cold or bluish limb, rapidly increasing swelling or an open wound.',
    followUp: 'Orthopaedic review once imaging is done; surgical opinion if a fracture is confirmed.'
  },
  {
    keys: ['skin', 'rash', 'allergy', 'itch', 'itching', 'eczema', 'acne', 'hives'],
    impression: 'Skin condition - allergic / contact dermatitis, fungal or other inflammatory rash to be differentiated.',
    assess: 'distribution, appearance and duration of the rash, itching, new products / foods / medicines and family history of allergy.',
    investigations: 'Complete Blood Count (CBC) with eosinophil count if allergy is suspected; skin scraping or patch test if needed.',
    advice: 'Avoid scratching and known triggers, use mild unscented soap and a moisturiser, and wear loose cotton clothes.',
    urgent: 'rapid spread, swelling of the lips or face, breathing difficulty, or fever with blisters.',
    followUp: 'Review in 1 week.'
  },
  {
    keys: ['fever', 'infection', 'cough', 'cold', 'throat', 'flu', 'chills'],
    impression: 'Acute viral or bacterial infection (fever / cold / cough) - the infective source needs to be identified.',
    assess: 'temperature, throat, chest auscultation, SpO2 and hydration status.',
    investigations: 'Complete Blood Count (CBC); chest X-ray or other tests if fever lasts beyond 3 days.',
    advice: 'Rest, drink plenty of fluids, eat a light diet, steam inhalation; complete the antibiotic course only if one is prescribed.',
    urgent: 'breathing difficulty, fever above 103 F (39.4 C) or lasting over 3 days, persistent vomiting or confusion.',
    followUp: 'Review in 3 days if fever persists.'
  },
  {
    keys: ['sugar', 'diabetes', 'diabetic', 'thirst', 'frequent urination'],
    impression: 'Symptoms suggestive of raised blood sugar - diabetes mellitus to be confirmed.',
    assess: 'BMI, blood pressure, foot and eye symptoms, family history and diet.',
    investigations: 'Blood Sugar Test (fasting and post-meal), HbA1c, Lipid Profile, Liver Function Test.',
    advice: 'Cut down sugar and refined carbohydrates, walk 30 minutes daily and drink enough water.',
    urgent: 'extreme thirst, vomiting, drowsiness or fruity-smelling breath.',
    followUp: 'Review with reports in 3-5 days.'
  }
];

const GENERAL_NOTE_TOPIC = {
  impression: 'General complaint - a detailed evaluation is needed to identify the underlying cause.',
  assess: 'vitals (temperature, pulse, BP, SpO2), systemic examination and symptom history.',
  investigations: 'Complete Blood Count (CBC) and Blood Sugar Test as a baseline.',
  advice: 'Rest, stay hydrated, eat a balanced diet and avoid self-medication.',
  urgent: 'worsening or new symptoms, high fever, severe pain or breathlessness.',
  followUp: 'Review in 5-7 days.'
};

function generateClinicalNotesByAI(problemText, { age, bloodGroup } = {}) {
  const rawProblem = (problemText || '').trim().replace(/[.\s]+$/, '');
  const problem = rawProblem.charAt(0).toUpperCase() + rawProblem.slice(1);
  const text = problem.toLowerCase();
  const topic = NOTE_TOPICS.find(t => t.keys.some(k => text.includes(k))) || GENERAL_NOTE_TOPIC;

  const lines = [
    `Chief complaint: ${problem || 'Not specified'}.`
  ];
  const who = [age ? `${age} yrs` : null, bloodGroup ? `blood group ${bloodGroup}` : null].filter(Boolean).join(', ');
  if (who) lines.push(`Patient: ${who}.`);
  lines.push(
    `Provisional impression (AI): ${topic.impression}`,
    `To assess on examination: ${topic.assess}`,
    `Suggested investigations: ${topic.investigations}`,
    `Advice: ${topic.advice}`,
    `Seek urgent care if: ${topic.urgent}`,
    `Follow-up: ${topic.followUp}`
  );
  return lines.join('\n');
}

module.exports = { analyzeDoctorFromRecords, analyzeSurgeonFromRecords, suggestMedicinesByAI, suggestEmergencySurgeryByAI, generateClinicalNotesByAI };
