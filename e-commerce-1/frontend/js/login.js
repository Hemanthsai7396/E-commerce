/**
 * login.js — Login / Register page logic.
 */

import { login, register, adminLogin } from './api.js';
import { saveAuth, isLoggedIn } from './auth.js';
import { showToast } from './utils.js';
import { updateCartBadge } from './cart.js';

// Redirect if already logged in
if (isLoggedIn()) {
  window.location.href = '/index.html';
}

updateCartBadge();

// ─── Tab Switching ─────────────────────────────────────────────────────────

const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const panelLogin = document.getElementById('panel-login');
const panelRegister = document.getElementById('panel-register');

function showTab(tab) {
  if (tab === 'login') {
    tabLogin.classList.add('auth-tab--active');
    tabRegister.classList.remove('auth-tab--active');
    panelLogin.classList.add('auth-panel--active');
    panelRegister.classList.remove('auth-panel--active');
    tabLogin.setAttribute('aria-selected', 'true');
    tabRegister.setAttribute('aria-selected', 'false');
  } else {
    tabRegister.classList.add('auth-tab--active');
    tabLogin.classList.remove('auth-tab--active');
    panelRegister.classList.add('auth-panel--active');
    panelLogin.classList.remove('auth-panel--active');
    tabRegister.setAttribute('aria-selected', 'true');
    tabLogin.setAttribute('aria-selected', 'false');
  }
}

tabLogin.addEventListener('click', () => showTab('login'));
tabRegister.addEventListener('click', () => showTab('register'));
document.getElementById('switch-to-register')?.addEventListener('click', () => showTab('register'));
document.getElementById('switch-to-login')?.addEventListener('click', () => showTab('login'));

// ─── Password Visibility Toggle ────────────────────────────────────────────

document.querySelectorAll('.toggle-password').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.target);
    if (!input) return;
    input.type = input.type === 'password' ? 'text' : 'password';
    btn.textContent = input.type === 'password' ? '👁' : '🙈';
  });
});

// ─── Login Form ────────────────────────────────────────────────────────────

const ADMIN_EMAIL = 'admin@gmail.com';

const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const loginBtn = document.getElementById('login-submit-btn');

loginForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.hidden = true;

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email || !password) {
    loginError.textContent = 'Please enter your email and password.';
    loginError.hidden = false;
    return;
  }

  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in…';

  // ── Admin credential detection ──────────────────────
  if (email.toLowerCase() === ADMIN_EMAIL) {
    try {
      const data = await adminLogin(email, password);
      // Save admin token under its own key so it doesn't clash with user auth
      localStorage.setItem('admin_token', data.token);
      localStorage.setItem('admin_user', JSON.stringify(data.admin));
      showToast('Welcome, Admin! Redirecting to dashboard…', 'success');
      setTimeout(() => {
        window.location.href = '/admin/dashboard.html';
      }, 700);
    } catch (err) {
      loginError.textContent = err.message || 'Admin login failed. Check your credentials.';
      loginError.hidden = false;
      loginBtn.disabled = false;
      loginBtn.textContent = 'Sign In →';
    }
    return;
  }

  // ── Regular user login ──────────────────────────────
  try {
    const data = await login(email, password);
    saveAuth(data);
    showToast(`Welcome back, ${data.user.name.split(' ')[0]}!`, 'success');
    setTimeout(() => {
      window.location.href = '/index.html';
    }, 700);
  } catch (err) {
    loginError.textContent = err.message || 'Login failed. Please try again.';
    loginError.hidden = false;
    loginBtn.disabled = false;
    loginBtn.textContent = 'Sign In →';
  }
});

// ─── Register Form ─────────────────────────────────────────────────────────

const registerForm = document.getElementById('register-form');
const registerError = document.getElementById('register-error');
const registerBtn = document.getElementById('register-submit-btn');

registerForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  registerError.hidden = true;

  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;

  if (!name || !email || !password) {
    registerError.textContent = 'All fields are required.';
    registerError.hidden = false;
    return;
  }

  if (password.length < 8) {
    registerError.textContent = 'Password must be at least 8 characters.';
    registerError.hidden = false;
    return;
  }

  registerBtn.disabled = true;
  registerBtn.textContent = 'Creating account…';

  try {
    const data = await register(name, email, password);
    saveAuth(data);
    showToast(`Welcome to LUXE, ${data.user.name.split(' ')[0]}! 🎉`, 'success');
    setTimeout(() => {
      window.location.href = '/index.html';
    }, 700);
  } catch (err) {
    registerError.textContent = err.message || 'Registration failed. Please try again.';
    registerError.hidden = false;
    registerBtn.disabled = false;
    registerBtn.textContent = 'Create Account →';
  }
});
