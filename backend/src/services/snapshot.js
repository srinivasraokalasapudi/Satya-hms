const store = require('../db');
const { computeBilling } = require('./billingService');
const { surgeryMatchInfo } = require('./matchingService');

// Recalculate billing, persist, and return everything the UI needs.
function snapshot() {
  const db = store.get();
  computeBilling(db);
  store.save();
  const { patients, consultations, services, pharmacy, billing } = db;
  // Each surgery also carries the surgeons that suit it (computed on the fly, not stored).
  const surgeries = db.surgeries.map(s => ({ ...s, ...surgeryMatchInfo(db, s) }));
  return { patients, consultations, surgeries, services, pharmacy, billing };
}

module.exports = { snapshot };
