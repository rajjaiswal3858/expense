// js/theme.js
// Loaded in <head> so the saved theme is applied BEFORE the page is drawn
// (prevents a white "flash" when dark mode is on).
(function () {
  const saved = localStorage.getItem('theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-theme', saved || (prefersDark ? 'dark' : 'light'));
})();

// Switch between light and dark, save the choice, and tell pages (charts) to redraw
function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  document.querySelectorAll('.theme-icon').forEach((icon) => {
    icon.className = `theme-icon fa-solid ${next === 'dark' ? 'fa-sun' : 'fa-moon'}`;
  });
  window.dispatchEvent(new Event('themechange'));
}

function isDarkMode() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}
