const matching = require('./matchingService');
const catalog = require('./orderCatalog');

// Doctor / surgeon matching lives in matchingService.js (shared category table for doctors and surgeons).
function analyzeDoctorFromRecords(problemText) {
  return matching.matchDoctor(problemText);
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

// Surgery name that belongs to the same field as the matched surgeon.
function suggestEmergencySurgeryByAI(problemText, notesText = '', doctorName = '') {
  return matching.matchSurgeon(problemText, notesText, doctorName).surgeryName;
}

// AI surgeon recommendation: problem -> consulting doctor's specialty -> notes.
function analyzeSurgeonFromRecords(problemText, notesText = '', doctorName = '') {
  return matching.matchSurgeon(problemText, notesText, doctorName);
}

// ---------- AI-drafted Doctor Clinical Notes ----------
// One note per problem field (same ids as orderCatalog). The "Suggested investigations" line is built from the
// order catalog, so the notes and the lab / scan tick-boxes in the check-in drawer always agree.
const NOTE_TOPICS = {
  eye: {
    impression: 'Possible refractive error / digital eye strain; dry eye, cataract or retinal involvement to be ruled out if vision stays blurred.',
    assess: 'visual acuity, intraocular pressure, slit-lamp and fundus examination.',
    advice: 'Follow the 20-20-20 rule for screen use, use lubricating eye drops as prescribed, avoid rubbing the eyes and get enough sleep.',
    urgent: 'sudden loss of vision, severe eye pain, flashes of light or a curtain-like shadow over the vision.',
    followUp: 'Review in 1-2 weeks.'
  },
  heart: {
    impression: 'Chest discomfort - a cardiac cause (angina / hypertensive response) must be excluded; musculoskeletal or acid-related causes are also possible.',
    assess: 'blood pressure, pulse, SpO2, heart sounds and ECG.',
    advice: 'Rest, avoid strenuous activity, reduce salt and fried food, and avoid smoking and alcohol.',
    urgent: 'chest pain spreading to the arm or jaw, sweating, breathlessness or fainting - go to the emergency department immediately.',
    followUp: 'Review within 3-5 days with reports; sooner if symptoms worsen.'
  },
  pulmo: {
    impression: 'Breathing / lung complaint - asthma, bronchitis, pneumonia or other chest infection to be differentiated.',
    assess: 'respiratory rate, SpO2, chest auscultation for wheeze or crepitations, and smoking / allergy history.',
    advice: 'Avoid dust, smoke and cold air, take steam inhalation, drink warm fluids and sleep with the head raised.',
    urgent: 'severe breathlessness, blue lips, SpO2 below 92%, coughing blood or chest pain on breathing.',
    followUp: 'Review in 3-5 days with the chest X-ray report.'
  },
  neuro: {
    impression: 'Headache / dizziness - possible tension-type headache or migraine; secondary causes (raised BP, anaemia, neurological) to be excluded.',
    assess: 'blood pressure, neurological examination (cranial nerves, power, reflexes), vision, sleep and stress history.',
    advice: 'Stay hydrated, keep regular sleep, limit screen time and caffeine, and avoid known triggers.',
    urgent: 'sudden severe headache, weakness or numbness, slurred speech, repeated vomiting or seizures.',
    followUp: 'Review in 1 week; keep a headache diary.'
  },
  ortho: {
    impression: 'Bone / joint injury or pain - fracture, ligament or soft-tissue injury to be confirmed.',
    assess: 'site of tenderness, swelling, deformity, range of movement, distal pulses and sensation.',
    advice: 'Rest and immobilise the limb, apply ice for 15-20 minutes, keep it elevated and avoid weight-bearing until cleared.',
    urgent: 'numbness, a cold or bluish limb, rapidly increasing swelling or an open wound.',
    followUp: 'Orthopaedic review once imaging is done; surgical opinion if a fracture is confirmed.'
  },
  abdomen: {
    impression: 'Acid-related gastric disturbance (gastritis / dyspepsia) is likely; H. pylori infection, peptic ulcer, gallbladder or appendix problems to be considered if symptoms persist.',
    assess: 'abdominal examination (epigastric tenderness), hydration status, diet and medication history (NSAIDs, spicy / oily food).',
    advice: 'Take small, frequent meals; avoid spicy and oily food, tea / coffee, alcohol and late-night eating; do not lie down right after meals; take the acid-reducing medicine before food.',
    urgent: 'black stools, vomiting blood, severe persistent abdominal pain, unexplained weight loss or difficulty swallowing.',
    followUp: 'Review in 5-7 days; sooner if there is no relief.'
  },
  urology: {
    impression: 'Urinary complaint - urinary tract infection, kidney / bladder stone or prostate problem to be differentiated.',
    assess: 'loin and suprapubic tenderness, urine colour, burning or frequency, fever and fluid intake.',
    advice: 'Drink 2-3 litres of water daily, avoid holding urine, and limit salt and caffeine.',
    urgent: 'severe colicky loin pain, blood in urine, fever with chills or inability to pass urine.',
    followUp: 'Review in 3-5 days with urine and imaging reports.'
  },
  gynae: {
    impression: "Women's health complaint - menstrual, hormonal or pregnancy-related cause to be confirmed.",
    assess: 'menstrual and obstetric history, last menstrual period, abdominal and pelvic examination as indicated.',
    advice: 'Maintain a balanced diet with iron and folic acid, stay hydrated and keep a menstrual diary.',
    urgent: 'heavy bleeding, severe lower abdominal pain, fainting, or any bleeding in pregnancy.',
    followUp: 'Review in 1 week with reports.'
  },
  ent: {
    impression: 'Ear / nose / throat complaint - infection, sinusitis, tonsillitis or allergy to be differentiated.',
    assess: 'ear canal and eardrum, nasal mucosa, throat and tonsils, and neck glands.',
    advice: 'Steam inhalation, warm salt-water gargles, avoid cold drinks and dust, and keep ears dry.',
    urgent: 'sudden hearing loss, difficulty swallowing or breathing, high fever or swelling of the neck.',
    followUp: 'Review in 5-7 days.'
  },
  dental: {
    impression: 'Dental complaint - cavity, gum infection or impacted tooth to be confirmed.',
    assess: 'tooth and gum examination, percussion tenderness, swelling and mouth opening.',
    advice: 'Brush gently twice daily, rinse with warm salt water, avoid very hot / cold / sweet food and chew on the opposite side.',
    urgent: 'facial swelling, fever, difficulty opening the mouth or swallowing.',
    followUp: 'Dental review in 3-5 days.'
  },
  skin: {
    impression: 'Skin condition - allergic / contact dermatitis, fungal or other inflammatory rash to be differentiated.',
    assess: 'distribution, appearance and duration of the rash, itching, new products / foods / medicines and family history of allergy.',
    advice: 'Avoid scratching and known triggers, use mild unscented soap and a moisturiser, and wear loose cotton clothes.',
    urgent: 'rapid spread, swelling of the lips or face, breathing difficulty, or fever with blisters.',
    followUp: 'Review in 1 week.'
  },
  endocrine: {
    impression: 'Symptoms suggestive of raised blood sugar or a thyroid / hormone disorder - to be confirmed.',
    assess: 'BMI, blood pressure, neck (thyroid) examination, foot and eye symptoms, family history and diet.',
    advice: 'Cut down sugar and refined carbohydrates, walk 30 minutes daily and drink enough water.',
    urgent: 'extreme thirst, vomiting, drowsiness or fruity-smelling breath.',
    followUp: 'Review with reports in 3-5 days.'
  },
  psychiatry: {
    impression: 'Stress / mood related complaint - anxiety, depression or sleep disorder to be assessed; medical causes to be excluded.',
    assess: 'mood, sleep, appetite, stressors, substance use and any thoughts of self-harm.',
    advice: 'Keep a regular sleep routine, exercise daily, limit caffeine and screens at night, and talk to someone you trust.',
    urgent: 'thoughts of harming yourself or others, severe agitation or not sleeping for several days.',
    followUp: 'Review in 2 weeks.'
  },
  pediatric: {
    impression: "Child health complaint - common childhood infection or feeding / growth issue to be assessed.",
    assess: 'weight, temperature, hydration, throat, chest and abdomen, and vaccination status.',
    advice: 'Give plenty of fluids, continue feeding, keep the child rested and give medicines only as prescribed for the weight.',
    urgent: 'fast breathing, refusing feeds, persistent vomiting, drowsiness, fits or a very high fever.',
    followUp: 'Review in 2-3 days.'
  },
  infection: {
    impression: 'Acute viral or bacterial infection (fever / cold / cough) - the infective source needs to be identified.',
    assess: 'temperature, throat, chest auscultation, SpO2 and hydration status.',
    advice: 'Rest, drink plenty of fluids, eat a light diet, steam inhalation; complete the antibiotic course only if one is prescribed.',
    urgent: 'breathing difficulty, fever above 103 F (39.4 C) or lasting over 3 days, persistent vomiting or confusion.',
    followUp: 'Review in 3 days if fever persists.'
  },
  general: {
    impression: 'General complaint - a detailed evaluation is needed to identify the underlying cause.',
    assess: 'vitals (temperature, pulse, BP, SpO2), systemic examination and symptom history.',
    advice: 'Rest, stay hydrated, eat a balanced diet and avoid self-medication.',
    urgent: 'worsening or new symptoms, high fever, severe pain or breathlessness.',
    followUp: 'Review in 5-7 days.'
  }
};

function generateClinicalNotesByAI(problemText, { age, bloodGroup, doctorName, notes } = {}) {
  const rawProblem = (problemText || '').trim().replace(/[.\s]+$/, '');
  const problem = rawProblem.charAt(0).toUpperCase() + rawProblem.slice(1);
  const orders = catalog.recommend({ problem: problemText, doctorName, notes });
  const topic = NOTE_TOPICS[orders.primaryId] || NOTE_TOPICS.general;

  const lines = [
    `Chief complaint: ${problem || 'Not specified'}.`
  ];
  const who = [age ? `${age} yrs` : null, bloodGroup ? `blood group ${bloodGroup}` : null].filter(Boolean).join(', ');
  if (who) lines.push(`Patient: ${who}.`);
  lines.push(
    `Provisional impression (AI): ${topic.impression}`,
    `To assess on examination: ${topic.assess}`,
    `Suggested blood tests: ${orders.tests.slice(0, 6).join(', ')}.`,
    `Suggested scans / imaging: ${orders.scans.slice(0, 4).join(', ')}.`,
    `Advice: ${topic.advice}`,
    `Seek urgent care if: ${topic.urgent}`,
    `Follow-up: ${topic.followUp}`
  );
  return lines.join('\n');
}

// Tests / scans related to the problem (for the tick-boxes in the check-in drawer).
function suggestOrdersByAI(problemText, notesText = '', doctorName = '') {
  return catalog.recommend({ problem: problemText, notes: notesText, doctorName });
}

module.exports = { analyzeDoctorFromRecords, analyzeSurgeonFromRecords, suggestMedicinesByAI, suggestEmergencySurgeryByAI, generateClinicalNotesByAI, suggestOrdersByAI };
