// Simple JSON-file persistence (replaces the browser's localStorage).
// Swap this module for a real database later without touching the routes.
const fs = require('fs');
const path = require('path');
const { buildSeed, DOCTORS, SURGEONS } = require('./data/seed');

const FILE = path.join(__dirname, '..', 'data', 'db.json');
let db;

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}

function load() {
  try {
    db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    db = buildSeed();
  }
  // Older db.json files have no doctors / surgeons / activity: add them (editable from the admin dashboard).
  if (!Array.isArray(db.doctors)) db.doctors = JSON.parse(JSON.stringify(DOCTORS));
  if (!Array.isArray(db.surgeons)) db.surgeons = JSON.parse(JSON.stringify(SURGEONS));
  if (!Array.isArray(db.activity)) db.activity = [];
  save();
}

load();

module.exports = {
  get: () => db,
  save,
  // Clears patient records only. Doctors, surgeons and the login log are kept.
  reset() {
    const { doctors, surgeons, activity } = db;
    db = { ...buildSeed(), doctors, surgeons, activity };
    save();
  },
  logActivity(type, name, phone) {
    db.activity.push({ type, name, phone, at: new Date().toISOString() });
    if (db.activity.length > 300) db.activity = db.activity.slice(-300);
    save();
  }
};
