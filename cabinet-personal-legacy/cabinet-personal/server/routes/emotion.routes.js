const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.middleware');
const { getSessions, getSession, createSession, updateSession, deleteSession } = require('../controllers/emotion.controller');

router.use(requireAuth);

router.get('/',       getSessions);
router.get('/:id',    getSession);
router.post('/',      createSession);
router.put('/:id',    updateSession);
router.delete('/:id', deleteSession);

module.exports = router;
