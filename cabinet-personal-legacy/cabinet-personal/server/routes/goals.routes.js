const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth.middleware');
const {
    getGoals, getGoal, createGoal, updateGoal, deleteGoal,
    getBlocks, getAllBlocks, createBlock, updateBlock, deleteBlock,
    getTasks, createTask, updateTask, deleteTask
} = require('../controllers/goals.controller');

router.use(requireAuth);

router.get('/all-blocks', getAllBlocks);
router.get('/', getGoals);
router.post('/', createGoal);
router.get('/:id', getGoal);
router.put('/:id', updateGoal);
router.delete('/:id', deleteGoal);

router.get('/:goalId/blocks', getBlocks);
router.post('/:goalId/blocks', createBlock);
router.put('/:goalId/blocks/:blockId', updateBlock);
router.delete('/:goalId/blocks/:blockId', deleteBlock);

module.exports = router;
