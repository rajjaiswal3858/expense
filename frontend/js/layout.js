// js/layout.js
// Builds the shared sidebar + top bar for all logged-in pages,
// protects pages from logged-out users, and provides modal helpers.

// ---------- Page protection ----------
// Call at the top of every private page. No token -> go to login.
function requireAuth() {
  if (!getToken()) {
    window.location.replace('login.html');
    return false;
  }
  return true;
}

function logout() {
  clearAuth();
  sessionStorage.setItem('authMessage', 'You have been logged out.');
  window.location.href = 'login.html';
}

// ---------- Sidebar & top bar ----------
const NAV_ITEMS = [
  { page: 'dashboard', href: 'dashboard.html', icon: 'fa-gauge-high', label: 'Dashboard' },
  { page: 'transactions', href: 'transactions.html', icon: 'fa-right-left', label: 'Transactions' },
  { page: 'budgets', href: 'budgets.html', icon: 'fa-bullseye', label: 'Budgets' },
  { page: 'analytics', href: 'analytics.html', icon: 'fa-chart-pie', label: 'Analytics' },
  { page: 'insights', href: 'insights.html', icon: 'fa-lightbulb', label: 'Smart Insights' },
];

function initLayout(activePage, title, subtitle) {
  const user = getStoredUser() || { name: 'User', email: '' };
  const dark = isDarkMode();

  // Sidebar
  const sidebar = document.getElementById('sidebar');
  sidebar.innerHTML = `
    <a href="dashboard.html" class="brand" style="text-decoration:none">
      <span class="brand-logo"><i class="fa-solid fa-wallet"></i></span> Smart Expense
    </a>
    <ul class="nav-links">
      ${NAV_ITEMS.map(
        (item) => `<li><a href="${item.href}" class="${item.page === activePage ? 'active' : ''}">
          <i class="fa-solid ${item.icon}"></i> ${item.label}</a></li>`
      ).join('')}
    </ul>
    <div class="sidebar-footer">
      <button type="button" id="sidebarThemeBtn"><i class="theme-icon fa-solid ${dark ? 'fa-sun' : 'fa-moon'}"></i> Toggle theme</button>
      <button type="button" class="logout" id="logoutBtn"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
    </div>`;

  // Top bar (user name is inserted with textContent -> safe)
  const topbar = document.getElementById('topbar');
  topbar.innerHTML = `
    <div class="topbar-left">
      <button type="button" class="icon-btn menu-btn" id="menuBtn" aria-label="Open menu"><i class="fa-solid fa-bars"></i></button>
      <div><h1></h1><div class="subtitle"></div></div>
    </div>
    <div class="topbar-right">
      <button type="button" class="icon-btn" id="themeBtn" aria-label="Toggle dark mode"><i class="theme-icon fa-solid ${dark ? 'fa-sun' : 'fa-moon'}"></i></button>
      <div class="user-chip">
        <div class="avatar"></div>
        <div class="details"><div class="name"></div><div class="email"></div></div>
      </div>
    </div>`;
  topbar.querySelector('h1').textContent = title;
  topbar.querySelector('.subtitle').textContent = subtitle;
  topbar.querySelector('.avatar').textContent = (user.name || 'U').charAt(0).toUpperCase();
  topbar.querySelector('.name').textContent = user.name;
  topbar.querySelector('.email').textContent = user.email;
  document.title = `${title} | Smart Expense Tracker`;

  // Footer at the bottom of every logged-in page
  const footer = document.createElement('footer');
  footer.className = 'footer app-footer';
  footer.innerHTML = `© ${new Date().getFullYear()} Smart Expense Tracker · Developed by <strong>Shreya Jaiswal</strong>`;
  document.querySelector('.main').appendChild(footer);

  // Events
  document.getElementById('logoutBtn').addEventListener('click', logout);
  document.getElementById('themeBtn').addEventListener('click', toggleTheme);
  document.getElementById('sidebarThemeBtn').addEventListener('click', toggleTheme);

  const overlay = document.getElementById('sidebarOverlay');
  const toggleMenu = (open) => {
    sidebar.classList.toggle('open', open);
    overlay.classList.toggle('open', open);
  };
  document.getElementById('menuBtn').addEventListener('click', () => toggleMenu(true));
  overlay.addEventListener('click', () => toggleMenu(false));
}

// ---------- Modals ----------
function openModal(id) {
  document.getElementById(id).classList.add('open');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// Close a modal by clicking the dark background, a [data-close] button, or pressing Escape
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-backdrop')) e.target.classList.remove('open');
  const closeBtn = e.target.closest('[data-close]');
  if (closeBtn) closeModal(closeBtn.dataset.close);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
});

// A nicer replacement for window.confirm(). Usage: if (await confirmDialog('Delete?')) {...}
function confirmDialog(message, confirmText = 'Delete') {
  return new Promise((resolve) => {
    let modal = document.getElementById('confirmModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'confirmModal';
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal small" role="dialog" aria-modal="true">
          <div class="modal-header"><h3><i class="fa-solid fa-triangle-exclamation" style="color:var(--danger)"></i> Are you sure?</h3></div>
          <p class="confirm-message text-muted" style="margin-bottom:20px"></p>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" data-answer="no">Cancel</button>
            <button type="button" class="btn btn-danger" data-answer="yes"></button>
          </div>
        </div>`;
      document.body.appendChild(modal);
    }
    modal.querySelector('.confirm-message').textContent = message;
    modal.querySelector('[data-answer="yes"]').textContent = confirmText;
    modal.classList.add('open');

    const finish = (answer) => {
      modal.classList.remove('open');
      modal.removeEventListener('click', onClick);
      resolve(answer);
    };
    const onClick = (e) => {
      const btn = e.target.closest('[data-answer]');
      if (btn) finish(btn.dataset.answer === 'yes');
      else if (e.target === modal) finish(false);
    };
    modal.addEventListener('click', onClick);
  });
}

// ---------- Form helpers ----------
// Fill a <select> with options. placeholder = first "All ..." option (optional)
function fillSelect(select, values, placeholder) {
  select.innerHTML = '';
  if (placeholder) select.add(new Option(placeholder, ''));
  values.forEach((v) => select.add(new Option(v, v)));
}

// Disable a button and show a spinner text while waiting for the server
function setLoading(button, loading, loadingText = 'Please wait...') {
  if (loading) {
    button.dataset.originalHtml = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${loadingText}`;
  } else {
    button.disabled = false;
    if (button.dataset.originalHtml) button.innerHTML = button.dataset.originalHtml;
  }
}

function showFormError(element, message) {
  element.textContent = message;
  element.classList.toggle('hidden', !message);
}
