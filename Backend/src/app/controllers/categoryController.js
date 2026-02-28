const Category = require('../models/Category');

async function createCategory(req, res) {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const category = await Category.create({
      name: name.trim(),
      userId: req.user.sub,
    });

    return res.status(201).json({
      message: 'Category created',
      category,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Category already exists' });
    }
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

async function listCategories(req, res) {
  try {
    const categories = await Category.find({ userId: req.user.sub }).sort({ name: 1 });
    return res.json({ categories });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  createCategory,
  listCategories,
};
