# Gemini.md — E-Commerce Frontend

> AI assistant context file. This document tells Gemini (or any AI coding assistant) everything it needs to understand the project structure, conventions, and decisions already made — so suggestions stay consistent with the existing codebase.

---

## Project overview

A vanilla HTML/CSS/JavaScript e-commerce storefront. No frontend framework (no React, Vue, or Angular). The backend is a REST API (Django or Express.js) that this frontend consumes via `fetch()`.

**Primary goals:**
- Product listing with search and category filter
- Product detail page
- Shopping cart (localStorage while browsing, synced to server on checkout)
- User registration and login (JWT-based)
- Order placement and order history

---

## Folder structure

```
frontend/
├── index.html              # Product listing / home page
├── product.html            # Single product detail page
├── cart.html               # Cart page
├── checkout.html           # Checkout and order form
├── login.html              # Login / register (tabbed)
├── orders.html             # Order history (auth required)
│
├── css/
│   ├── base.css            # Reset, CSS custom properties, typography
│   ├── layout.css          # Grid, flexbox containers, responsive breakpoints
│   ├── components.css      # Buttons, cards, badges, form inputs, modals
│   └── pages/
│       ├── home.css
│       ├── product.css
│       ├── cart.css
│       └── auth.css
│
├── js/
│   ├── api.js              # All fetch() calls — single source of truth for API URLs
│   ├── auth.js             # Login, register, JWT storage, logout, auth guard
│   ├── cart.js             # Cart read/write to localStorage, cart count badge
│   ├── products.js         # Render product cards, filter, search, pagination
│   ├── product-detail.js   # Single product page logic
│   ├── checkout.js         # Checkout form, order submission
│   └── utils.js            # Shared helpers: formatPrice, debounce, getQueryParam
│
├── assets/
│   ├── images/             # Static UI images (logo, placeholder product image)
│   └── icons/              # SVG icons used across the site
│
└── .env.example            # API base URL placeholder
```

---

## JavaScript conventions

### Module pattern

Each `.js` file is responsible for one concern. Files communicate through exported functions — no global variable pollution.

```js
// js/utils.js
export function formatPrice(cents) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(cents / 100);
}

export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function getQueryParam(key) {
  return new URLSearchParams(window.location.search).get(key);
}
```

### API layer — `js/api.js`

All `fetch()` calls live here. Pages never call `fetch()` directly.

```js
const BASE_URL = 'http://localhost:8000/api'; // swap for production

function getHeaders(auth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = localStorage.getItem('token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function getProducts(params = {}) {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE_URL}/products/?${query}`);
  if (!res.ok) throw new Error('Failed to fetch products');
  return res.json();
}

export async function getProduct(id) {
  const res = await fetch(`${BASE_URL}/products/${id}/`);
  if (!res.ok) throw new Error('Product not found');
  return res.json();
}

export async function login(email, password) {
  const res = await fetch(`${BASE_URL}/auth/login/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error('Invalid credentials');
  return res.json(); // { token, user }
}

export async function register(name, email, password) {
  const res = await fetch(`${BASE_URL}/auth/register/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ name, email, password }),
  });
  if (!res.ok) throw new Error('Registration failed');
  return res.json();
}

export async function placeOrder(cartItems) {
  const res = await fetch(`${BASE_URL}/orders/`, {
    method: 'POST',
    headers: getHeaders(true),
    body: JSON.stringify({ items: cartItems }),
  });
  if (!res.ok) throw new Error('Order placement failed');
  return res.json();
}

export async function getOrders() {
  const res = await fetch(`${BASE_URL}/orders/`, {
    headers: getHeaders(true),
  });
  if (!res.ok) throw new Error('Unauthorized');
  return res.json();
}
```

### Auth — `js/auth.js`

JWT is stored in `localStorage` under the key `token`. User object stored under `user`.

```js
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

// Call at the top of any page that requires login
export function requireAuth(redirectTo = '/login.html') {
  if (!isLoggedIn()) {
    window.location.href = redirectTo;
  }
}
```

### Cart — `js/cart.js`

Cart lives in `localStorage` as a JSON array of `{ id, name, price, qty, image }`.

```js
const CART_KEY = 'cart';

export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

export function addToCart(product) {
  const cart = getCart();
  const existing = cart.find(item => item.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

export function removeFromCart(productId) {
  const cart = getCart().filter(item => item.id !== productId);
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

export function updateQty(productId, qty) {
  const cart = getCart().map(item =>
    item.id === productId ? { ...item, qty: Math.max(1, qty) } : item
  );
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

export function clearCart() {
  localStorage.removeItem(CART_KEY);
  updateCartBadge();
}

export function getCartTotal() {
  return getCart().reduce((sum, item) => sum + item.price * item.qty, 0);
}

export function updateCartBadge() {
  const count = getCart().reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll('.cart-badge').forEach(el => {
    el.textContent = count;
    el.hidden = count === 0;
  });
}
```

---

## CSS conventions

### Custom properties (defined in `css/base.css`)

```css
:root {
  /* Brand colors */
  --color-primary:      #1a1a2e;
  --color-accent:       #e94560;
  --color-accent-hover: #c73652;
  --color-surface:      #ffffff;
  --color-surface-alt:  #f8f8f8;
  --color-border:       #e0e0e0;
  --color-text:         #1a1a1a;
  --color-text-muted:   #6b6b6b;
  --color-success:      #2e7d32;
  --color-error:        #c62828;

  /* Spacing scale */
  --space-xs:  4px;
  --space-sm:  8px;
  --space-md:  16px;
  --space-lg:  24px;
  --space-xl:  40px;
  --space-2xl: 64px;

  /* Typography */
  --font-display: 'Playfair Display', Georgia, serif;
  --font-body:    'Inter', system-ui, sans-serif;
  --font-mono:    'JetBrains Mono', monospace;

  --text-sm:   0.875rem;   /* 14px */
  --text-base: 1rem;       /* 16px */
  --text-lg:   1.125rem;   /* 18px */
  --text-xl:   1.25rem;    /* 20px */
  --text-2xl:  1.5rem;     /* 24px */
  --text-3xl:  2rem;       /* 32px */
  --text-4xl:  2.5rem;     /* 40px */

  /* Borders */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 16px;
  --radius-full: 9999px;

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.08);
  --shadow-md: 0 4px 12px rgba(0,0,0,0.10);
  --shadow-lg: 0 8px 24px rgba(0,0,0,0.12);

  /* Transitions */
  --transition: 200ms ease;
}
```

### Naming — BEM-lite

Use `block__element--modifier` only when nesting is real. Prefer flat class names for components.

```css
/* Component */
.product-card { ... }
.product-card__image { ... }
.product-card__title { ... }
.product-card__price { ... }
.product-card--out-of-stock { opacity: 0.5; }

/* Utility overrides allowed */
.mt-sm { margin-top: var(--space-sm); }
.text-muted { color: var(--color-text-muted); }
```

### Responsive breakpoints

```css
/* Mobile first */
/* base     → 0–599px   (single column) */
/* sm       → 600px+    (2 column grid) */
/* md       → 900px+    (3 column grid, sidebar appears) */
/* lg       → 1200px+   (4 column grid, max content width) */

@media (min-width: 600px)  { ... }
@media (min-width: 900px)  { ... }
@media (min-width: 1200px) { ... }
```

---

## HTML conventions

- Every page includes `<meta name="viewport" content="width=device-width, initial-scale=1">`
- Scripts loaded with `type="module"` at the bottom of `<body>`
- Semantic elements: `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`
- Every `<img>` has `alt` text and `loading="lazy"` (except above-the-fold hero images)
- Forms use `<label for="">` properly linked to inputs
- Use `data-*` attributes to pass data to JS (e.g. `data-product-id="42"`)

---

## Error handling pattern

```js
async function loadProducts() {
  try {
    const data = await getProducts();
    renderProductGrid(data.results);
  } catch (err) {
    showError('Could not load products. Please refresh.');
    console.error(err);
  }
}

function showError(message) {
  const el = document.getElementById('error-banner');
  if (el) {
    el.textContent = message;
    el.hidden = false;
  }
}
```

---

## What Gemini should know

- Do not introduce any frontend framework (React, Vue, etc.) — vanilla JS only
- Do not use jQuery
- All API calls go through `js/api.js` — never call `fetch()` directly in a page script
- Cart state lives in `localStorage` — do not invent a backend cart endpoint
- Auth token is `localStorage.getItem('token')` — do not use `sessionStorage`
- Use `async/await`, not `.then()/.catch()` chains
- Prefer `const` and `let` over `var`
- All prices stored and calculated in paise/cents (integer) — format for display using `formatPrice()`
- CSS custom properties are the single source of truth for colors, spacing, and type — do not hardcode hex values in component CSS