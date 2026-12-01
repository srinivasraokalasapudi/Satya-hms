const router = require('express').Router();
const ai = require('../services/aiService');

router.post('/match-doctor', (req, res) => {
  res.json(ai.analyzeDoctorFromRecords(req.body.problem));
});

// AI surgeon recommendation (used when "Route to Surgery" is ticked).
// Uses the patient's problem AND the consulting doctor's specialty, so the surgeon is always related.
router.post('/match-surgeon', (req, res) => {
  const { problem, notes, doctorName } = req.body;
  res.json(ai.analyzeSurgeonFromRecords(problem, notes, doctorName));
});

router.post('/consultation-suggestions', (req, res) => {
  const { problem, notes, age, bloodGroup, doctorName } = req.body;
  const match = ai.analyzeSurgeonFromRecords(problem, notes, doctorName);
  res.json({
    clinicalNotes: ai.generateClinicalNotesByAI(problem, { age, bloodGroup, doctorName }),
    orders: ai.suggestOrdersByAI(problem, notes, doctorName),
    medicines: ai.suggestMedicinesByAI(problem, notes),
    surgeryName: match.surgeryName,
    surgeon: match.surgeon,
    surgeonReason: match.reason,
    recommendedSurgeonIds: match.recommendedIds
  });
});

module.exports = router;
