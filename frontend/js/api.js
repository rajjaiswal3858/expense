// js/api.js
// One place that talks to the backend using the Fetch API.
// It automatically adds the JWT token and handles errors.

// If the page is served by our Express server, use the same origin ("/api").
// If it is opened with VS Code Live Server (port 5500) or as a file, call port 5000.
const API_BASE =
  window.location.protocol === 'file:' || window.location.port === '5500'
    ? 'http://localhost:5000/api'
    : '/api';

// ---------- Token & user storage ----------
function getToken() {
  return localStorage.getItem('token');
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify({ name: user.name, email: user.email }));
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

// ---------- Generic request function ----------
// Example: const data = await apiRequest('/transactions', { method: 'POST', body: {...} });
async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(API_BASE + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (networkError) {
    throw new Error('Cannot reach the server. Is the backend running (npm run dev)?');
  }

  // Some responses may not be JSON (e.g. server crashed) - handle safely
  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  // Token missing/expired on a protected route -> log out and go to login
  if (response.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
    clearAuth();
    sessionStorage.setItem('authMessage', data.message || 'Please log in again.');
    window.location.href = 'login.html';
    throw new Error(data.message || 'Not authorized');
  }

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

// Dropdown lists (categories, payment methods...) come from the backend,
// so the frontend and backend always use the same values.
let metaCache = null;
async function getMeta() {
  if (!metaCache) metaCache = await apiRequest('/meta');
  return metaCache;
}
