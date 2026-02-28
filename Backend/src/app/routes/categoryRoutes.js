const express = require('express');
const requireAuth = require('../middlewares/auth');
const { createCategory, listCategories } = require('../controllers/categoryController');

const router = express.Router();

router.get('/', requireAuth, listCategories);
router.post('/', requireAuth, createCategory);

module.exports = router;
