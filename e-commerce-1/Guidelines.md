# guidelines.md — E-Commerce Frontend

> Developer handbook. Read this before writing your first line of code. These are the rules the team has agreed on — following them keeps the codebase consistent and avoids rework.

---

## 1. Tech stack

| Layer | Choice | Reason |
|---|---|---|
| Markup | HTML5 (semantic) | Accessibility, SEO |
| Styling | CSS3 + Custom Properties | No build step, full control |
| Logic | Vanilla ES2022+ (modules) | No framework overhead |
| API calls | `fetch()` with `async/await` | Native, no dependency |
| Auth | JWT in `localStorage` | Stateless, works with REST |
| Cart state | `localStorage` JSON | Persists across tabs, instant |

**Hard rule: no frontend frameworks.** No React, Vue, Angular, Svelte. No jQuery. No Lodash. The browser API is enough for this project.

---

## 2. File and folder rules

### One concern per file

```
js/api.js          ← ONLY fetch calls
js/auth.js         ← ONLY auth logic
js/cart.js         ← ONLY cart logic
js/utils.js        ← ONLY shared helpers
js/products.js     ← ONLY product-listing logic
```

If a file is doing two things, split it.

### CSS is split by purpose, not by page

```
css/base.css        ← variables, reset, body/html defaults
css/layout.css      ← grid, containers, spacing
css/components.css  ← reusable UI: button, card, modal, input, badge
css/pages/          ← page-specific overrides only
```

Never put a layout rule inside `components.css`. Never put a component rule inside `layout.css`.

### Assets

- Product images → served by the backend, referenced by URL from the API response
- UI images (logo, placeholder) → `assets/images/`
- SVG icons → `assets/icons/` as individual `.svg` files, inline them in HTML with `<svg>` tags for easy CSS control

---

## 3. JavaScript rules

### Always use ES modules

Every `.js` file is a module. No `<script>` tags without `type="module"`.

```html
<!-- Correct -->
<script type="module" src="js/products.js"></script>

<!-- Wrong -->
<script src="js/products.js"></script>
```

### Never use `var`

```js
// Correct
const baseUrl = 'http://localhost:8000/api';
let currentPage = 1;

// Wrong
var baseUrl = ...
```

### Use `async/await` for all asynchronous code

```js
// Correct
async function loadProduct(id) {
  const product = await getProduct(id);
  renderProduct(product);
}

// Wrong
getProduct(id).then(product => renderProduct(product));
```

### Wrap every async call in `try/catch`

```js
async function loadCart() {
  try {
    renderCartItems(getCart());
  } catch (err) {
    showError('Could not load cart.');
    console.error('loadCart:', err);
  }
}
```

### No direct DOM manipulation in `api.js` or `auth.js`

Those files are pure logic — they return data or throw errors. Rendering happens in the page-level scripts.

### Use `data-*` attributes to pass IDs to event handlers

```html
<button class="btn-add-to-cart" data-product-id="42" data-product-name="Running Shoes">
  Add to cart
</button>
```

```js
document.querySelectorAll('.btn-add-to-cart').forEach(btn => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.productId;
    const name = btn.dataset.productName;
    addToCart({ id, name, ... });
  });
});
```

### Debounce search inputs

```js
import { debounce } from './utils.js';

const searchInput = document.getElementById('search');
searchInput.addEventListener('input', debounce(e => {
  loadProducts({ search: e.target.value });
}, 300));
```

---

## 4. CSS rules

### All colors come from custom properties

```css
/* Correct */
.btn-primary {
  background: var(--color-accent);
  color: var(--color-surface);
}

/* Wrong */
.btn-primary {
  background: #e94560;
  color: #ffffff;
}
```

### All spacing comes from the spacing scale

```css
/* Correct */
.product-card {
  padding: var(--space-md);
  margin-bottom: var(--space-lg);
}

/* Wrong */
.product-card {
  padding: 16px;
  margin-bottom: 24px;
}
```

### Mobile-first media queries

```css
/* Base = mobile */
.product-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-md);
}

/* Tablet */
@media (min-width: 600px) {
  .product-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* Desktop */
@media (min-width: 900px) {
  .product-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
```

### Class naming — BEM-lite

```css
/* Block */
.product-card { }

/* Element — double underscore */
.product-card__image { }
.product-card__title { }
.product-card__price { }

/* Modifier — double dash */
.product-card--featured { }
.product-card--out-of-stock { }

/* Utility classes for one-off overrides */
.hidden    { display: none !important; }
.sr-only   { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }
.text-muted { color: var(--color-text-muted); }
```

### Never use `!important` except in utility classes

Utilities (`.hidden`, `.sr-only`, `.text-center`) may use `!important`. Component styles must not.

---

## 5. HTML rules

### Use semantic elements

```html
<!-- Correct -->
<header>
  <nav>...</nav>
</header>
<main>
  <section class="product-listing">...</section>
</main>
<footer>...</footer>

<!-- Wrong -->
<div id="header">
  <div id="nav">...</div>
</div>
<div id="content">...</div>
```

### Every image needs alt text

```html
<!-- Product image — describe the product -->
<img src="shoes.jpg" alt="Blue running shoes, size range 6–12" loading="lazy">

<!-- Decorative logo — empty alt, not missing -->
<img src="logo.svg" alt="">

<!-- Icon-only button — label the button -->
<button aria-label="Remove item from cart">
  <img src="icons/trash.svg" alt="">
</button>
```

### Form inputs must have associated labels

```html
<!-- Correct -->
<label for="email">Email address</label>
<input id="email" type="email" name="email" autocomplete="email" required>

<!-- Wrong -->
<input type="email" placeholder="Email address">
```

### Page title must be unique and descriptive

```html
<!-- home -->
<title>Shop — StoreName</title>

<!-- product page -->
<title>Blue Running Shoes — StoreName</title>

<!-- cart -->
<title>Your cart (3 items) — StoreName</title>
```

---

## 6. Authentication rules

- JWT token stored in `localStorage` under key `token`
- User object stored in `localStorage` under key `user`
- Call `requireAuth()` at the top of any page that requires login: `cart.html`, `checkout.html`, `orders.html`
- On logout: call `clearAuth()` then redirect to `index.html`
- Token expiry: if the API returns `401`, call `clearAuth()` and redirect to `login.html`
- Never log the token to the console in production code

```js
// Pattern for handling 401 at the API layer
async function authFetch(url, options = {}) {
  const res = await fetch(url, options);
  if (res.status === 401) {
    clearAuth();
    window.location.href = '/login.html';
    return;
  }
  return res;
}
```

---

## 7. Cart rules

- Cart items are `{ id, name, price, qty, image }` — `price` is always in paise/cents (integer)
- Cart is synced to the server only at checkout — not on every add/remove
- `updateCartBadge()` must be called after every cart mutation
- Maximum cart quantity per item: 99
- On successful order placement: call `clearCart()` before redirecting to confirmation

---

## 8. Price formatting

All prices from the API are integers (paise/cents). Never display raw integers to users.

```js
// Always use this helper
import { formatPrice } from './utils.js';

element.textContent = formatPrice(product.price); // ₹1,299.00
```

Never do string concatenation for prices like `'₹' + price`.

---

## 9. Error states

Every user-facing page must handle three states:

| State | What to show |
|---|---|
| Loading | Skeleton cards or a loading spinner with `aria-busy="true"` |
| Error | A visible error banner with a plain-language message and a retry option |
| Empty | A helpful empty-state message that tells the user what to do next |

```html
<!-- Loading -->
<div id="loading" aria-busy="true" aria-label="Loading products">
  <!-- skeleton cards here -->
</div>

<!-- Error -->
<div id="error-banner" role="alert" hidden>
  Could not load products. <button id="retry-btn">Try again</button>
</div>

<!-- Empty -->
<div id="empty-state" hidden>
  <p>No products found. <a href="index.html">Browse all products</a></p>
</div>
```

---

## 10. Performance rules

- Images use `loading="lazy"` except the first visible image on a page
- Search inputs are debounced at 300ms before triggering an API call
- Product cards are rendered via `DocumentFragment` to avoid repeated reflows

```js
function renderProductGrid(products) {
  const fragment = document.createDocumentFragment();
  products.forEach(product => {
    fragment.appendChild(createProductCard(product));
  });
  const grid = document.getElementById('product-grid');
  grid.innerHTML = '';
  grid.appendChild(fragment);
}
```

- Never make an API call inside a `scroll` or `resize` event without debouncing

---

## 11. Accessibility checklist

Before marking any page as done, verify:

- [ ] All images have `alt` text
- [ ] All form inputs have `<label>` elements
- [ ] Keyboard navigation works (Tab through all interactive elements)
- [ ] Error messages use `role="alert"` so screen readers announce them
- [ ] Loading states use `aria-busy="true"`
- [ ] Color contrast ratio is at least 4.5:1 for body text
- [ ] Buttons and links are distinguishable without color alone
- [ ] `prefers-reduced-motion` is respected for any CSS animations

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 12. What not to do

| Do not | Because |
|---|---|
| Call `fetch()` outside `api.js` | Breaks the single source of truth for API URL and headers |
| Store the cart in the backend per request | Adds latency on every page; sync only at checkout |
| Hardcode hex colors in component CSS | Makes theme changes require a full-codebase search |
| Use `innerHTML` with untrusted data | XSS vulnerability |
| Use `.then()` chains | Harder to read and handle errors than `async/await` |
| Skip `try/catch` on API calls | Unhandled promise rejections crash the page silently |
| Use `alert()` or `confirm()` for UI | Blocks the thread and looks unprofessional; use modal components |
| Import lodash or moment.js | Use `Intl`, `Date`, and native array methods instead |

---

## 13. Git commit message format

```
feat: add product search with debounce
fix: cart badge not updating after remove
style: align price to right on product card
refactor: extract formatPrice into utils.js
a11y: add aria-label to cart icon button
```

Format: `<type>: <short description in sentence case>`
Types: `feat`, `fix`, `style`, `refactor`, `a11y`, `perf`, `chore`