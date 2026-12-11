// tests/api.test.js
// Automated API tests (58 checks) for the Smart Expense Tracker.
// 1. Start the server first:   npm run dev
// 2. In a second terminal:      npm run test:api
// It creates two temporary users (alice.../bob...@test.local) and DELETES them and their data at the end.

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');

const BASE = process.argv[2] || `http://localhost:${process.env.PORT || 5000}/api`;
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('  PASS', name); }
  else { fail++; console.log('  FAIL', name, extra); }
};
const req = async (method, path, body, token) => {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  let data = null; try { data = await res.json(); } catch {}
  return { status: res.status, data };
};
const today = new Date().toISOString().slice(0, 10);
const month = today.slice(0, 7);

(async () => {
  const u = Date.now();
  console.log('AUTH');
  let r = await req('GET', '/health'); check('health ok', r.status === 200);
  r = await req('GET', '/meta'); check('meta has 9 categories', r.data.categories.length === 9);
  r = await req('POST', '/auth/register', { name: 'A', email: 'bad', password: '123' });
  check('register rejects invalid input (400)', r.status === 400, JSON.stringify(r.data));
  r = await req('POST', '/auth/register', { name: 'Alice', email: `alice${u}@test.local`, password: 'abcdef' });
  check('register rejects password without number', r.status === 400);
  r = await req('POST', '/auth/register', { name: 'Alice', email: `Alice${u}@TEST.local`, password: 'alice123' });
  check('register alice (201)', r.status === 201 && r.data.token && !r.data.user.password, JSON.stringify(r.data));
  const tokenA = r.data.token;
  r = await req('POST', '/auth/register', { name: 'Alice2', email: `alice${u}@test.local`, password: 'alice123' });
  check('duplicate email (409)', r.status === 409);
  r = await req('POST', '/auth/login', { email: `alice${u}@test.local`, password: 'wrong123' });
  check('wrong password (401)', r.status === 401);
  r = await req('POST', '/auth/login', { email: { $gt: '' }, password: 'alice123' });
  check('NoSQL injection object rejected (400)', r.status === 400);
  r = await req('POST', '/auth/login', { email: `alice${u}@test.local`, password: 'alice123' });
  check('login ok (200)', r.status === 200 && r.data.token);
  r = await req('GET', '/auth/me', undefined, tokenA); check('me with token', r.status === 200 && r.data.user.name === 'Alice');
  r = await req('GET', '/auth/me'); check('me without token (401)', r.status === 401);
  r = await req('GET', '/auth/me', undefined, 'garbage.token.x'); check('me with bad token (401)', r.status === 401);
  // expired token
  const meId = (await req('GET', '/auth/me', undefined, tokenA)).data.user._id;
  const expired = jwt.sign({ id: meId }, process.env.JWT_SECRET, { expiresIn: -10 });
  r = await req('GET', '/auth/me', undefined, expired); check('expired token (401, session expired)', r.status === 401 && /expired/i.test(r.data.message));
  r = await req('POST', '/auth/login', '{bad json', undefined); check('malformed JSON (400)', r.status === 400);

  r = await req('POST', '/auth/register', { name: 'Bob', email: `bob${u}@test.local`, password: 'bob12345' });
  const tokenB = r.data.token;

  console.log('TRANSACTIONS');
  r = await req('POST', '/transactions', { title: 'Salary', amount: 50000, type: 'income', category: 'Salary', date: `${month}-01`, paymentMethod: 'Net Banking' }, tokenA);
  check('create income', r.status === 201, JSON.stringify(r.data));
  r = await req('POST', '/transactions', { title: 'Pizza', amount: 450.555, type: 'expense', category: 'Food', date: today, paymentMethod: 'UPI', description: 'friday treat' }, tokenA);
  check('create expense (amount rounded)', r.status === 201 && r.data.transaction.amount === 450.56, JSON.stringify(r.data));
  const pizzaId = r.data.transaction._id;
  r = await req('POST', '/transactions', { title: 'Shoes', amount: 3000, type: 'expense', category: 'Shopping', date: today, paymentMethod: 'Credit Card' }, tokenA);
  r = await req('POST', '/transactions', { title: '', amount: -5, type: 'x', category: 'Nope', date: '2026-02-31', paymentMethod: '?' }, tokenA);
  check('invalid transaction (400, multiple errors)', r.status === 400 && r.data.message.split(',').length >= 5, JSON.stringify(r.data));
  r = await req('POST', '/transactions', { title: 'x', amount: 5, type: 'expense', category: 'Salary', date: today, paymentMethod: 'Cash' }, tokenA);
  check('salary as expense rejected', r.status === 400);
  r = await req('POST', '/transactions', { title: 'x', amount: 5, type: 'expense', category: 'Food', date: today, paymentMethod: 'Cash' });
  check('create without token (401)', r.status === 401);

  r = await req('GET', '/transactions', undefined, tokenA);
  check('list returns 3 with totals', r.data.transactions.length === 3 && r.data.totals.income === 50000 && r.data.totals.expense === 3450.56, JSON.stringify(r.data.totals));
  r = await req('GET', '/transactions?search=piz', undefined, tokenA); check('search title', r.data.transactions.length === 1);
  r = await req('GET', '/transactions?search=FRIDAY', undefined, tokenA); check('search description case-insensitive', r.data.transactions.length === 1);
  r = await req('GET', '/transactions?search=.*', undefined, tokenA); check('regex chars escaped in search', r.data.transactions.length === 0);
  r = await req('GET', '/transactions?type=income', undefined, tokenA); check('filter type', r.data.transactions.length === 1);
  r = await req('GET', '/transactions?category=Shopping', undefined, tokenA); check('filter category', r.data.transactions.length === 1);
  r = await req('GET', `/transactions?startDate=${today}&endDate=${today}`, undefined, tokenA);
  check('filter date range (inclusive)', r.data.transactions.length === (today.endsWith('-01') ? 3 : 2));
  r = await req('GET', '/transactions?sort=highest&limit=1&page=2', undefined, tokenA);
  check('sort + pagination', r.data.transactions.length === 1 && r.data.transactions[0].title === 'Shoes' && r.data.pagination.pages === 3);

  r = await req('PUT', `/transactions/${pizzaId}`, { title: 'Pizza party', amount: 600, type: 'expense', category: 'Food', date: today, paymentMethod: 'Cash', description: '' }, tokenA);
  check('update own transaction', r.status === 200 && r.data.transaction.amount === 600 && r.data.transaction.title === 'Pizza party');

  console.log('OWNERSHIP');
  r = await req('GET', '/transactions', undefined, tokenB); check('bob sees 0 transactions', r.data.transactions.length === 0);
  r = await req('GET', `/transactions/${pizzaId}`, undefined, tokenB); check('bob cannot read alice tx (404)', r.status === 404);
  r = await req('PUT', `/transactions/${pizzaId}`, { title: 'hack', amount: 1, type: 'expense', category: 'Food', date: today, paymentMethod: 'Cash' }, tokenB);
  check('bob cannot update alice tx (404)', r.status === 404);
  r = await req('DELETE', `/transactions/${pizzaId}`, undefined, tokenB); check('bob cannot delete alice tx (404)', r.status === 404);
  r = await req('POST', '/transactions', { title: 'spoof', amount: 1, type: 'expense', category: 'Food', date: today, paymentMethod: 'Cash', user: meId }, tokenB);
  check('user field in body ignored', r.status === 201 && r.data.transaction.user !== meId);
  r = await req('GET', '/transactions/not-an-id', undefined, tokenA); check('invalid id (400)', r.status === 400);

  console.log('BUDGETS');
  r = await req('POST', '/budgets', { category: 'Food', month, limit: 700 }, tokenA);
  check('create food budget', r.status === 201, JSON.stringify(r.data));
  const foodBudgetId = r.data.budget._id;
  r = await req('POST', '/budgets', { category: 'Food', month, limit: 900 }, tokenA); check('duplicate budget (409)', r.status === 409);
  r = await req('POST', '/budgets', { category: 'Shopping', month, limit: 2000 }, tokenA);
  r = await req('POST', '/budgets', { category: 'Overall', month, limit: 10000 }, tokenA);
  r = await req('POST', '/budgets', { category: 'Salary', month: '2026-13', limit: 0 }, tokenA); check('invalid budget (400)', r.status === 400);
  r = await req('GET', `/budgets?month=${month}`, undefined, tokenA);
  const byCat = Object.fromEntries(r.data.budgets.map((b) => [b.category, b]));
  check('food budget warning (600/700 = 85.71%)', byCat.Food.status === 'warning' && byCat.Food.percent === 85.71, JSON.stringify(byCat.Food));
  check('shopping budget exceeded (3000/2000)', byCat.Shopping.status === 'exceeded');
  check('overall budget safe (3600/10000)', byCat.Overall.status === 'safe' && byCat.Overall.spent === 3600);
  check('budget summary counts', r.data.summary.warning === 1 && r.data.summary.exceeded === 1 && r.data.summary.safe === 1);
  r = await req('PUT', `/budgets/${foodBudgetId}`, { category: 'Food', month, limit: 5000 }, tokenA); check('update budget', r.status === 200 && r.data.budget.limit === 5000);
  r = await req('PUT', `/budgets/${foodBudgetId}`, { category: 'Shopping', month, limit: 5000 }, tokenA); check('update into duplicate (409)', r.status === 409);
  r = await req('DELETE', `/budgets/${foodBudgetId}`, undefined, tokenB); check('bob cannot delete alice budget (404)', r.status === 404);

  console.log('REPORTS');
  r = await req('GET', `/dashboard?month=${month}`, undefined, tokenA);
  check('dashboard balance = 50000-3600', r.status === 200 && r.data.balance === 46400, JSON.stringify(r.data.monthStats));
  check('dashboard month stats + savings rate', r.data.monthStats.savings === 46400 && r.data.monthStats.savingsRate === 92.8);
  check('dashboard recent tx + 6-month summary', r.data.recentTransactions.length === 3 && r.data.monthlySummary.length === 6);
  check('dashboard budget alerts (shopping exceeded)', r.data.budgetAlerts.length === 1 && r.data.budgetAlerts[0].category === 'Shopping');
  r = await req('GET', `/analytics?month=${month}&months=12`, undefined, tokenA);
  check('analytics category breakdown', r.data.categoryBreakdown[0].category === 'Shopping' && r.data.categoryBreakdown.length === 2);
  check('analytics monthly trend 12 months', r.data.monthlyTrend.length === 12);
  check('analytics daily trend full month', r.data.dailyTrend.length >= 28 && r.data.dailyTrend.reduce((s, d) => s + d.total, 0) === 3600);
  check('analytics payment methods', r.data.paymentMethodBreakdown.length === 2);
  r = await req('GET', `/insights?month=${month}`, undefined, tokenA);
  check('insights highest category Shopping', r.data.highlights.highestCategory.category === 'Shopping' && r.data.highlights.highestCategory.percent === 83.33, JSON.stringify(r.data.highlights.highestCategory));
  check('insights suggestions generated', r.data.suggestions.length > 0 && r.data.suggestions.some((s) => s.title.includes('Shopping budget exceeded')), JSON.stringify(r.data.suggestions.map((s) => s.title)));
  r = await req('GET', '/insights?month=2000-01', undefined, tokenB);
  check('insights empty month handled', r.status === 200 && r.data.suggestions[0].title === 'No data for this month');

  console.log('DELETE');
  r = await req('DELETE', `/transactions/${pizzaId}`, undefined, tokenA); check('delete own transaction', r.status === 200);
  r = await req('GET', `/transactions/${pizzaId}`, undefined, tokenA); check('deleted transaction gone (404)', r.status === 404);
  r = await req('GET', '/nope', undefined, tokenA); check('unknown API route (404 JSON)', r.status === 404 && r.data.message);

  // ---- Clean up the temporary test users and their data ----
  await mongoose.connect(process.env.MONGO_URI);
  const testUsers = await User.find({ email: { $in: [`alice${u}@test.local`, `bob${u}@test.local`] } });
  const ids = testUsers.map((x) => x._id);
  await Transaction.deleteMany({ user: { $in: ids } });
  await Budget.deleteMany({ user: { $in: ids } });
  await User.deleteMany({ _id: { $in: ids } });
  await mongoose.disconnect();
  console.log(`Cleaned up ${ids.length} test users.`);

  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
