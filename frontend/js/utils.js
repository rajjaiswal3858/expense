// js/utils.js
// Small helper functions used by every page.

// ---------- Formatting ----------
// Whole amounts show without paise ("₹1,500"); others show 2 decimals ("₹450.50")
const wholeFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const decimalFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatCurrency(amount) {
  const value = Math.round((Number(amount) || 0) * 100) / 100; // avoid 0.1+0.2 style float errors
  return Number.isInteger(value) ? wholeFormatter.format(value) : decimalFormatter.format(value);
}

// Dates are stored in UTC midnight, so we format them in UTC too
function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

// "2026-12" -> "Dec 2026"
function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// Today's date in the user's local time as "YYYY-MM-DD"
function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Current month in local time as "YYYY-MM"
function currentMonthLocal() {
  return todayLocal().slice(0, 7);
}

// IMPORTANT for security: always escape user text before putting it in innerHTML.
// Otherwise a title like <img src=x onerror=alert(1)> would run as code (XSS attack).
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Run a function only after the user stops typing for `delay` ms
function debounce(fn, delay = 400) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// ---------- Category icons & colors ----------
const CATEGORY_ICONS = {
  Overall: 'fa-wallet',
  Food: 'fa-utensils',
  Shopping: 'fa-bag-shopping',
  Travel: 'fa-plane',
  Education: 'fa-graduation-cap',
  Entertainment: 'fa-film',
  Healthcare: 'fa-heart-pulse',
  Bills: 'fa-file-invoice-dollar',
  Salary: 'fa-money-bill-wave',
  Other: 'fa-ellipsis',
};

// A FIXED color for each category (a category always keeps the same color in
// every chart). Palette tested for color-blind safety, with light & dark versions.
const CATEGORY_COLORS = {
  light: {
    Food: '#257de0', Shopping: '#f47230', Travel: '#00b894', Education: '#f2a600',
    Entertainment: '#ee7fac', Healthcare: '#008a17', Bills: '#6a4ce2', Other: '#ec4647', Salary: '#8a8f98',
  },
  dark: {
    Food: '#338ced', Shopping: '#e76624', Travel: '#00a888', Education: '#d28e05',
    Entertainment: '#e24d8b', Healthcare: '#0aac23', Bills: '#9887ef', Other: '#eb6263', Salary: '#8a8f98',
  },
};

// Same 8-color palette in fixed order, for things that are not categories (payment methods)
const SERIES_COLORS = {
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
};

function themeKey() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function categoryColor(category) {
  return CATEGORY_COLORS[themeKey()][category] || '#8a8f98';
}

function categoryIcon(category) {
  return CATEGORY_ICONS[category] || 'fa-tag';
}

// Colors for chart text, grid lines and income/expense series
function chartTheme() {
  const dark = themeKey() === 'dark';
  return {
    text: dark ? '#cbd5e1' : '#475569',
    grid: dark ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.12)',
    surface: dark ? '#141b2e' : '#ffffff',
    income: dark ? '#00a888' : '#00b894',
    expense: dark ? '#e76624' : '#f47230',
    series: SERIES_COLORS[themeKey()],
  };
}

// ---------- Toast notifications ----------
function showToast(message, type = 'success') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    document.body.appendChild(container);
  }
  const icons = { success: 'fa-circle-check', error: 'fa-circle-exclamation', info: 'fa-circle-info' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span></span>`;
  toast.querySelector('span').textContent = message; // textContent = safe from XSS
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}
