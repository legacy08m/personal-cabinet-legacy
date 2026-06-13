const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.middleware');
const { getReports, upsertReport, getGoalReport, upsertGoalReport, getBlockDailyReport, upsertBlockReport } = require('../controllers/reports.controller');

router.use(requireAuth);

router.get('/', getReports);
router.post('/', upsertReport);

router.get('/goal', getGoalReport);
router.post('/goal', upsertGoalReport);

router.get('/block', getBlockDailyReport);
router.post('/block', upsertBlockReport);

module.exports = router;
