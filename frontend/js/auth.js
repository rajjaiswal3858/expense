// js/auth.js
// Handles the Login and Register forms.

// Already logged in? Skip the login/register page.
if (getToken()) window.location.replace('dashboard.html');

// Set the correct sun/moon icon for the theme button
document.querySelectorAll('.theme-icon').forEach((icon) => {
  icon.className = `theme-icon fa-solid ${isDarkMode() ? 'fa-sun' : 'fa-moon'}`;
});

// Show / hide password buttons
document.querySelectorAll('.toggle-password').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.target);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.innerHTML = `<i class="fa-solid ${show ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
  });
});

const formError = document.getElementById('formError');
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Message passed from another page (e.g. "Session expired" or "logged out")
const authMessage = sessionStorage.getItem('authMessage');
if (authMessage) {
  sessionStorage.removeItem('authMessage');
  showToast(authMessage, 'info');
}

// ---------- LOGIN ----------
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // stop the browser from reloading the page
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // Client-side validation (the server validates again)
    if (!EMAIL_REGEX.test(email)) return showFormError(formError, 'Please enter a valid email.');
    if (!password) return showFormError(formError, 'Please enter your password.');
    showFormError(formError, '');

    const btn = document.getElementById('submitBtn');
    setLoading(btn, true, 'Logging in...');
    try {
      const data = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
      saveAuth(data.token, data.user);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showFormError(formError, err.message);
      setLoading(btn, false);
    }
  });
}

// ---------- REGISTER ----------
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (name.length < 2) return showFormError(formError, 'Name must be at least 2 characters.');
    if (!EMAIL_REGEX.test(email)) return showFormError(formError, 'Please enter a valid email.');
    if (password.length < 6) return showFormError(formError, 'Password must be at least 6 characters.');
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
      return showFormError(formError, 'Password must contain at least one letter and one number.');
    if (password !== confirmPassword) return showFormError(formError, 'Passwords do not match.');
    showFormError(formError, '');

    const btn = document.getElementById('submitBtn');
    setLoading(btn, true, 'Creating account...');
    try {
      const data = await apiRequest('/auth/register', { method: 'POST', body: { name, email, password } });
      saveAuth(data.token, data.user);
      sessionStorage.setItem('welcome', '1');
      window.location.href = 'dashboard.html';
    } catch (err) {
      showFormError(formError, err.message);
      setLoading(btn, false);
    }
  });
}
