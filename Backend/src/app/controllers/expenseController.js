const Expense = require('../models/Expense');

async function createExpense(req, res) {
  try {
    const { date, title, amount, category, description } = req.body;

    if (!date || !title || !amount) {
      return res.status(400).json({ message: 'Date, title, and amount are required' });
    }

    const receiptFilePath = req.file ? `/uploads/${req.file.filename}` : '';

    const expense = await Expense.create({
      userId: req.user.sub,
      date: new Date(date),
      title,
      amount: Number(amount),
      category: category || undefined,
      description: description || '',
      receiptFilePath,
    });

    return res.status(201).json({
      message: 'Expense created',
      expense,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

async function listExpenses(req, res) {
  try {
    const expenses = await Expense.find({ userId: req.user.sub })
      .sort({ date: -1 })
      .populate('category', 'name');
    return res.json({ expenses });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  createExpense,
  listExpenses,
};
