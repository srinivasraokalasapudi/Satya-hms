const store = require('../db');
const { computeBilling } = require('./billingService');

// Recalculate billing, persist, and return everything the UI needs.
function snapshot() {
  const db = store.get();
  computeBilling(db);
  store.save();
  const { patients, consultations, surgeries, services, pharmacy, billing } = db;
  return { patients, consultations, surgeries, services, pharmacy, billing };
}

module.exports = { snapshot };
