/**
 * auth.js — Authentication state management.
 * JWT stored in localStorage under key 'token'.
 * User object stored under 'user'.
 */

export function saveAuth({ token, user }) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function isLoggedIn() {
  return !!localStorage.getItem('token');
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

/**
 * Redirect to login page if not authenticated.
 * Call at the top of any page that requires login.
 * @param {string} redirectTo
 */
export function requireAuth(redirectTo = '/login.html') {
  if (!isLoggedIn()) {
    window.location.href = redirectTo;
  }
}

/**
 * Update the nav bar based on auth state.
 * Shows/hides login link and user greeting.
 */
export function updateNavAuth() {
  const user = getUser();
  const loginLink = document.getElementById('nav-login-link');
  const logoutBtn = document.getElementById('nav-logout-btn');
  const userGreeting = document.getElementById('nav-user-greeting');
  const ordersLink = document.getElementById('nav-orders-link');

  if (isLoggedIn() && user) {
    if (loginLink) loginLink.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'flex';
    if (userGreeting) {
      userGreeting.textContent = `Hi, ${user.name.split(' ')[0]}`;
      userGreeting.style.display = 'block';
    }
    if (ordersLink) ordersLink.style.display = 'block';
  } else {
    if (loginLink) loginLink.style.display = 'block';
    if (logoutBtn) logoutBtn.style.display = 'none';
    if (userGreeting) userGreeting.style.display = 'none';
    if (ordersLink) ordersLink.style.display = 'none';
  }
}
