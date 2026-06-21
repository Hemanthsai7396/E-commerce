// frontend/js/api.js  ─  Full backend connector for Express + MySQL backend
// ─────────────────────────────────────────────────────────────────────────────
// Centralises every fetch call so the rest of the frontend never touches URLs.
// All monetary values returned by the backend are in PAISE (₹ × 100).
// Helper formatPrice() converts to rupee strings for display.
// ─────────────────────────────────────────────────────────────────────────────

const BASE_URL = window.location.origin;     // same host — backend serves frontend
const API      = `${BASE_URL}/api`;

// ─── Token storage ───────────────────────────────────────────────
const tokenKey = 'ecom_token';
const userKey  = 'ecom_user';

export const Auth = {
  getToken:  ()    => localStorage.getItem(tokenKey),
  getUser:   ()    => { try { return JSON.parse(localStorage.getItem(userKey)); } catch { return null; } },
  setSession:(t,u) => { localStorage.setItem(tokenKey, t); localStorage.setItem(userKey, JSON.stringify(u)); },
  clear:     ()    => { localStorage.removeItem(tokenKey); localStorage.removeItem(userKey); },
  isLoggedIn:()    => !!localStorage.getItem(tokenKey),
};

// ─── Core fetch wrapper ──────────────────────────────────────────
async function request(method, endpoint, body = null, isFormData = false) {
  const headers = {};
  const token   = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData) headers['Content-Type'] = 'application/json';

  const options = { method, headers };
  if (body) options.body = isFormData ? body : JSON.stringify(body);

  try {
    const res  = await fetch(`${API}${endpoint}`, options);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      // Surface validation errors as a readable message
      if (data.fields) {
        const msg = data.fields.map(f => f.msg).join(' · ');
        throw new Error(msg || data.error || `HTTP ${res.status}`);
      }
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  } catch (err) {
    // Network-level failure
    if (err.name === 'TypeError') throw new Error('Network error — is the server running?');
    throw err;
  }
}

const get    = (ep)       => request('GET',    ep);
const post   = (ep, body) => request('POST',   ep, body);
const patch  = (ep, body) => request('PATCH',  ep, body);
const put    = (ep, body) => request('PUT',    ep, body);
const del    = (ep)       => request('DELETE', ep);
const postFD = (ep, fd)   => request('POST',   ep, fd,   true);
const putFD  = (ep, fd)   => request('PUT',    ep, fd,   true);

// ─── Formatting helpers ──────────────────────────────────────────
/** Convert paise integer → "₹1,299.00" */
export function formatPrice(paise) {
  return '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 });
}

/** Build absolute URL for an image path returned by the backend */
export function imageUrl(path) {
  if (!path) return '/images/placeholder.jpg';
  if (path.startsWith('http')) return path;
  return `${BASE_URL}${path}`;
}

// ─── AUTH API ────────────────────────────────────────────────────
export const AuthAPI = {
  async register(name, email, password) {
    const data = await post('/auth/register', { name, email, password });
    Auth.setSession(data.token, data.user);
    return data;
  },

  async login(email, password) {
    const data = await post('/auth/login', { email, password });
    Auth.setSession(data.token, data.user);
    return data;
  },

  async me() {
    return get('/auth/me');
  },

  logout() {
    Auth.clear();
    window.location.href = '/';
  },
};

// ─── PRODUCT API ─────────────────────────────────────────────────
export const ProductAPI = {
  /**
   * List products with optional filters.
   * @param {Object} opts – { category, search, sort, page, limit, tag }
   * @returns { results: Product[], pagination: {...} }
   */
  async list({ category = '', search = '', sort = '', page = 1, limit = 6, tag = '' } = {}) {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search)   params.set('search',   search);
    if (sort)     params.set('sort',     sort);
    if (page)     params.set('page',     page);
    if (limit)    params.set('limit',    limit);
    if (tag)      params.set('tag',      tag);
    return get(`/products?${params}`);
  },

  async get(id) {
    return get(`/products/${id}`);
  },

  async categories() {
    return get('/products/categories');
  },

  async trackView(id) {
    return post(`/products/${id}/view`);
  },
};

// ─── CART API ────────────────────────────────────────────────────
export const CartAPI = {
  async get() {
    return get('/cart');
  },

  /**
   * Add item to cart.
   * @param {number} productId
   * @param {number} qty
   * @param {string} [color]
   * @param {string} [size]
   */
  async add(productId, qty = 1, color = null, size = null) {
    return post('/cart/items', { product_id: productId, qty, color, size });
  },

  async updateQty(itemId, qty) {
    return patch(`/cart/items/${itemId}`, { qty });
  },

  async remove(itemId) {
    return del(`/cart/items/${itemId}`);
  },

  async clear() {
    return del('/cart');
  },
};

// ─── ORDER API ───────────────────────────────────────────────────
export const OrderAPI = {
  /**
   * Place an order from the current cart.
   * @param {Object} shippingAddress – { name, address, city, state, zip, phone }
   * @param {string} [paymentMethod]
   */
  async place(shippingAddress, paymentMethod = 'Cash on Delivery') {
    return post('/orders', { shippingAddress, paymentMethod });
  },

  async history() {
    return get('/orders');
  },

  async get(orderId) {
    return get(`/orders/${orderId}`);
  },

  async cancel(orderId) {
    return post(`/orders/${orderId}/cancel`);
  },
};

// ─── ADMIN API ───────────────────────────────────────────────────
export const AdminAPI = {
  async login(email, password) {
    const data = await post('/admin/login', { email, password });
    // Admin uses a separate storage key
    localStorage.setItem('ecom_admin_token', data.token);
    return data;
  },

  async dashboard() {
    return get('/admin/dashboard');
  },

  async listProducts() {
    return get('/products/admin/all');
  },

  async createProduct(formData) {
    return postFD('/products/admin/products', formData);
  },

  async updateProduct(id, formData) {
    return putFD(`/products/admin/products/${id}`, formData);
  },

  async deleteProduct(id) {
    return del(`/products/admin/products/${id}`);
  },

  async listOrders(status = '', page = 1) {
    const params = new URLSearchParams({ page });
    if (status) params.set('status', status);
    return get(`/orders/admin/all?${params}`);
  },

  async updateOrderStatus(orderId, status, note = '') {
    return patch(`/orders/admin/${orderId}/status`, { status, note });
  },
};

// ─── UI Helper — show toast notifications ────────────────────────
/**
 * Display a brief toast message.
 * Works with or without Bootstrap; falls back to a plain div injected into <body>.
 */
export function showToast(message, type = 'success') {
  // Try Bootstrap toast first
  const container = document.getElementById('toastContainer') || (() => {
    const el = document.createElement('div');
    el.id = 'toastContainer';
    el.style.cssText = 'position:fixed;top:20px;right:20px;z-index:9999;display:flex;flex-direction:column;gap:8px;';
    document.body.appendChild(el);
    return el;
  })();

  const colors = { success: '#198754', error: '#dc3545', warning: '#ffc107', info: '#0dcaf0' };
  const toast  = document.createElement('div');
  toast.style.cssText = `
    background:${colors[type] || colors.info};color:#fff;padding:12px 20px;
    border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,.25);
    font-size:14px;max-width:320px;opacity:0;transition:opacity .3s;
  `;
  toast.textContent = message;
  container.appendChild(toast);

  // Fade in
  requestAnimationFrame(() => { toast.style.opacity = '1'; });
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

/**
 * Wrap any async API call with standard error handling + toast feedback.
 * Usage:
 *   const cart = await apiCall(() => CartAPI.add(id, 1), 'Added to cart!');
 */
export async function apiCall(fn, successMsg = null, errorPrefix = '') {
  try {
    const result = await fn();
    if (successMsg) showToast(successMsg, 'success');
    return result;
  } catch (err) {
    const msg = errorPrefix ? `${errorPrefix}: ${err.message}` : err.message;
    showToast(msg, 'error');
    console.error('[API Error]', msg);
    return null;
  }
}

// ─── Cart badge updater ──────────────────────────────────────────
/** Re-fetch cart count and update any element with id="cartCount" */
export async function refreshCartBadge() {
  if (!Auth.isLoggedIn()) return;
  try {
    const cart  = await CartAPI.get();
    const badge = document.getElementById('cartCount');
    if (badge) badge.textContent = cart.summary?.itemCount ?? 0;
  } catch (_) { /* silently fail */ }
}

// Expose globally for non-module scripts
window.ShopAPI = { Auth, AuthAPI, ProductAPI, CartAPI, OrderAPI, AdminAPI,
                   formatPrice, imageUrl, showToast, apiCall, refreshCartBadge };
