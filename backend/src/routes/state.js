const router = require('express').Router();
const store = require('../db');
const { snapshot } = require('../services/snapshot');

router.get('/doctors', (req, res) => res.json(store.get().doctors));
router.get('/surgeons', (req, res) => res.json(store.get().surgeons));
router.get('/state', (req, res) => res.json(snapshot()));

module.exports = router;
