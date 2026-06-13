const express = require('express');
const router = express.Router();
const journalCtrl = require('../controllers/journal.controller');
const { requireAuth } = require('../middleware/auth.middleware');

router.use(requireAuth);

router.get('/spaces', journalCtrl.getSpaces);
router.post('/spaces', journalCtrl.createSpace);
router.put('/spaces/:spaceId', journalCtrl.updateSpace);
router.delete('/spaces/:spaceId', journalCtrl.deleteSpace);
router.get('/spaces/:spaceId/pages', journalCtrl.getPagesForSpace);

router.post('/pages', journalCtrl.createPage);
router.get('/pages/:pageId', journalCtrl.getPage);
router.put('/pages/:pageId', journalCtrl.updatePage);
router.delete('/pages/:pageId', journalCtrl.deletePage);

module.exports = router;
