import { loadAnalytics } from './analytics.js';

let KEY = 'cookie-consent';

// storage can throw in private mode / locked-down browsers
function read() {
  try {
    return localStorage.getItem(KEY);
  } catch (e) {
    return null;
  }
}

function save(value) {
  try {
    localStorage.setItem(KEY, value);
  } catch (e) {}
}

export function initCookies() {
  let banner = document.querySelector('.cookies');
  if (!banner) return;

  let choice = read();

  if (choice === 'accepted') loadAnalytics();
  if (choice) return;

  banner.hidden = false;
  setTimeout(() => banner.classList.add('show'), 600);

  banner.querySelectorAll('[data-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      let value = button.dataset.choice;
      save(value);
      if (value === 'accepted') loadAnalytics();

      banner.classList.remove('show');
      setTimeout(() => (banner.hidden = true), 400);
    });
  });
}
