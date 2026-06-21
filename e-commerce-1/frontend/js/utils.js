/**
 * utils.js — Shared helper utilities
 */

/**
 * Format a price in paise/cents to INR currency string.
 * @param {number} paise - Price in paise (integer)
 * @returns {string} Formatted price string e.g. "₹4,999.00"
 */
export function formatPrice(paise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(paise / 100);
}

/**
 * Debounce a function call.
 * @param {Function} fn
 * @param {number} delay - milliseconds
 * @returns {Function}
 */
export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Get a URL query parameter value by key.
 * @param {string} key
 * @returns {string|null}
 */
export function getQueryParam(key) {
  return new URLSearchParams(window.location.search).get(key);
}

/**
 * Generate star rating HTML string.
 * @param {number} rating - e.g. 4.5
 * @returns {string} HTML string of stars
 */
export function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return (
    '★'.repeat(full) +
    (half ? '½' : '') +
    '☆'.repeat(empty)
  );
}

/**
 * Show a toast notification message.
 * @param {string} message
 * @param {'success'|'error'|'info'} type
 * @param {number} duration - ms before auto-dismiss
 */
export function showToast(message, type = 'success', duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  const iconMap = { success: '✓', error: '✕', info: 'ℹ' };
  toast.className = 'toast';
  if (type === 'error') toast.style.backgroundColor = 'var(--color-error)';
  if (type === 'info') toast.style.backgroundColor = '#0284c7';
  toast.innerHTML = `<span>${iconMap[type] || '✓'}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/**
 * Show a page-level error banner.
 * @param {string} message
 * @param {string} bannerId
 */
export function showError(message, bannerId = 'error-banner') {
  const el = document.getElementById(bannerId);
  if (el) {
    el.textContent = message;
    el.hidden = false;
  }
}

/**
 * Hide a page-level error banner.
 * @param {string} bannerId
 */
export function hideError(bannerId = 'error-banner') {
  const el = document.getElementById(bannerId);
  if (el) el.hidden = true;
}
