const express = require('express');
const requireAuth = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');
const { createExpense, listExpenses } = require('../controllers/expenseController');

const router = express.Router();

router.get('/', requireAuth, listExpenses);
router.post('/', requireAuth, upload.single('receipt'), createExpense);

module.exports = router;
