/**
 * api.js — Single source of truth for all API fetch() calls.
 * Pages must never call fetch() directly.
 */

const BASE_URL = 'http://localhost:8000/api';

function getHeaders(auth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = localStorage.getItem('token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// ─── Products ────────────────────────────────────────────────

/**
 * Fetch the product listing with optional filters and pagination.
 * @param {{ category?: string, search?: string, sort?: string, page?: number, limit?: number }} params
 */
export async function getProducts(params = {}) {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE_URL}/products/?${query}`);
  if (!res.ok) throw new Error('Failed to fetch products');
  return res.json();
}

/**
 * Fetch a single product by ID.
 * @param {number|string} id
 */
export async function getProduct(id) {
  const res = await fetch(`${BASE_URL}/products/${id}/`);
  if (!res.ok) throw new Error('Product not found');
  return res.json();
}

// ─── Auth ────────────────────────────────────────────────────

/**
 * Login with email and password.
 * @param {string} email
 * @param {string} password
 * @returns {{ token: string, user: object }}
 */
export async function login(email, password) {
  const res = await fetch(`${BASE_URL}/auth/login/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Invalid credentials');
  }
  return res.json();
}
export async function adminLogin(email, password) {
  const res = await fetch(`${BASE_URL}/admin/login`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Admin login failed');
  }

  return res.json();
}

/**
 * Register a new user.
 * @param {string} name
 * @param {string} email
 * @param {string} password
 * @returns {{ token: string, user: object }}
 */
export async function register(name, email, password) {
  const res = await fetch(`${BASE_URL}/auth/register/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ name, email, password }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Registration failed');
  }
  return res.json();
}

// ─── Orders ──────────────────────────────────────────────────

/**
 * Place a new order. Requires authentication.
 * @param {Array} cartItems
 * @param {object} shippingAddress
 * @param {string} paymentMethod
 */
export async function placeOrder(cartItems, shippingAddress, paymentMethod) {
  const res = await fetch(`${BASE_URL}/orders/`, {
    method: 'POST',
    headers: getHeaders(true),
    body: JSON.stringify({ items: cartItems, shippingAddress, paymentMethod }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Order placement failed');
  }
  return res.json();
}

/**
 * Retrieve the current user's order history. Requires authentication.
 */
export async function getOrders() {
  const res = await fetch(`${BASE_URL}/orders/`, {
    headers: getHeaders(true),
  });
  if (!res.ok) throw new Error('Unauthorized');
  return res.json();
}
