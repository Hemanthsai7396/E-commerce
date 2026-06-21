/**
 * admin-auth.js — Admin authentication helpers
 */
const ADMIN_TOKEN_KEY = 'admin_token';
const ADMIN_USER_KEY = 'admin_user';

export function saveAdminAuth({ token, admin }) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(admin));
}

export function clearAdminAuth() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
}

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function isAdminLoggedIn() {
  return !!localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function getAdminUser() {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_USER_KEY));
  } catch {
    return null;
  }
}

export function requireAdminAuth() {
  if (!isAdminLoggedIn()) {
    window.location.href = '/login.html';
  }
}
