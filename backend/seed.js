// seed.js
// OPTIONAL: fills the database with a demo user and realistic sample data
// for the last 4 months, so charts and insights have something to show.
//
//   Run:   npm run seed
//   Login: demo@example.com  /  demo1234
//
// It only deletes and re-creates the DEMO user's data. Other users are not touched.

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });
const mongoose = require('mongoose');
const User = require('./models/User');
const Transaction = require('./models/Transaction');
const Budget = require('./models/Budget');
const { currentMonth, shiftMonth, daysInMonth } = require('./utils/dateUtils');

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'demo1234';

// [title, category, paymentMethod, minAmount, maxAmount, timesPerMonth]
const EXPENSE_TEMPLATES = [
  ['Groceries', 'Food', 'UPI', 400, 1500, 4],
  ['Restaurant dinner', 'Food', 'Credit Card', 300, 1200, 2],
  ['Online shopping', 'Shopping', 'Debit Card', 500, 3000, 1],
  ['Metro card recharge', 'Travel', 'UPI', 200, 500, 2],
  ['Course subscription', 'Education', 'Net Banking', 300, 900, 1],
  ['Movie tickets', 'Entertainment', 'Wallet', 250, 800, 1],
  ['Pharmacy', 'Healthcare', 'Cash', 150, 700, 1],
  ['Electricity bill', 'Bills', 'Net Banking', 900, 1800, 1],
  ['Mobile recharge', 'Bills', 'UPI', 299, 599, 1],
];

const random = (min, max) => Math.round(min + Math.random() * (max - min));

const dateIn = (month, day) => new Date(`${month}-${String(day).padStart(2, '0')}T00:00:00.000Z`);

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Remove old demo data
  const old = await User.findOne({ email: DEMO_EMAIL });
  if (old) {
    await Transaction.deleteMany({ user: old._id });
    await Budget.deleteMany({ user: old._id });
    await old.deleteOne();
  }

  const user = await User.create({ name: 'Demo Student', email: DEMO_EMAIL, password: DEMO_PASSWORD });

  const thisMonth = currentMonth();
  const today = new Date().getUTCDate();
  const transactions = [];

  for (let i = 3; i >= 0; i--) {
    const month = shiftMonth(thisMonth, -i);
    // In the current month only use days up to today
    const lastDay = i === 0 ? today : daysInMonth(month);

    transactions.push({
      user: user._id, title: 'Monthly salary / stipend', amount: 30000, type: 'income',
      category: 'Salary', date: dateIn(month, 1), paymentMethod: 'Net Banking', description: 'Monthly credit',
    });
    if (i % 2 === 0) {
      transactions.push({
        user: user._id, title: 'Freelance project', amount: random(3000, 6000), type: 'income',
        category: 'Other', date: dateIn(month, Math.min(15, lastDay)), paymentMethod: 'UPI', description: '',
      });
    }

    EXPENSE_TEMPLATES.forEach(([title, category, paymentMethod, min, max, times]) => {
      for (let t = 0; t < times; t++) {
        transactions.push({
          user: user._id, title, category, paymentMethod, type: 'expense',
          amount: random(min, max) * (i === 0 ? 1.15 : 1), // a bit more spending this month -> insights
          date: dateIn(month, random(1, lastDay)), description: '',
        });
      }
    });
  }

  await Transaction.insertMany(transactions);

  await Budget.insertMany([
    { user: user._id, category: 'Overall', month: thisMonth, limit: 20000 },
    { user: user._id, category: 'Food', month: thisMonth, limit: 5000 },
    { user: user._id, category: 'Shopping', month: thisMonth, limit: 2000 },
    { user: user._id, category: 'Entertainment', month: thisMonth, limit: 1500 },
  ]);

  console.log(`✅ Seeded ${transactions.length} transactions and 4 budgets.`);
  console.log(`   Login with: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
