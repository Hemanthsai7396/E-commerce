/**
 * products.js — Home page product listing, filtering, search, and pagination.
 */

import { getProducts } from './api.js';
import { formatPrice, debounce, showToast, showError, hideError } from './utils.js';
import { addToCart, updateCartBadge } from './cart.js';
import { updateNavAuth } from './auth.js';

// State
const state = {
  category: 'All',
  search: '',
  sort: '',
  page: 1,
  limit: 8,
  loading: false,
};

// DOM refs
const productGrid = document.getElementById('product-grid');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const paginationContainer = document.getElementById('pagination');
const filterTags = document.querySelectorAll('.filter-tag');
const resultsCount = document.getElementById('results-count');

// ─── Render ────────────────────────────────────────────────────────────────

function renderSkeletons(count = 8) {
  productGrid.innerHTML = Array(count).fill(0).map(() => `
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton-card__image skeleton-shimmer"></div>
      <div class="skeleton-card__content">
        <div class="skeleton-card__line skeleton-card__line--short skeleton-shimmer"></div>
        <div class="skeleton-card__line skeleton-card__line--medium skeleton-shimmer"></div>
        <div class="skeleton-card__line skeleton-card__line--long skeleton-shimmer"></div>
        <div class="skeleton-card__line skeleton-card__line--medium skeleton-shimmer"></div>
      </div>
    </div>
  `).join('');
}

function renderProductCard(product) {
  const stars = '★'.repeat(Math.floor(product.rating)) + (product.rating % 1 >= 0.5 ? '½' : '') + '☆'.repeat(5 - Math.ceil(product.rating));
  const outOfStock = product.stock === 0;
  return `
    <article class="product-card" data-product-id="${product.id}">
      <a href="/product.html?id=${product.id}" class="product-card__image-container" aria-label="${product.name}">
        <img
          class="product-card__image"
          src="${product.image}"
          alt="${product.name}"
          loading="lazy"
        />
        ${outOfStock ? '<span class="product-card__oos-badge">Out of Stock</span>' : ''}
      </a>
      <div class="product-card__content">
        <span class="product-card__category">${product.category}</span>
        <a href="/product.html?id=${product.id}">
          <h2 class="product-card__title">${product.name}</h2>
        </a>
        <div class="product-card__rating" aria-label="Rating: ${product.rating} out of 5">
          <span class="rating-star">${stars}</span>
          <span>${product.rating}</span>
          <span class="text-muted">(${product.reviews?.length || 0})</span>
        </div>
        <p class="product-card__price">${formatPrice(product.price)}</p>
        <div class="product-card__footer">
          <button
            class="btn btn--accent btn--block add-to-cart-btn"
            data-product-id="${product.id}"
            data-product-name="${product.name}"
            data-product-price="${product.price}"
            data-product-image="${product.image}"
            data-product-category="${product.category}"
            ${outOfStock ? 'disabled' : ''}
            aria-label="Add ${product.name} to cart"
          >
            ${outOfStock ? 'Out of Stock' : '🛒 Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderPagination(pagination) {
  paginationContainer.innerHTML = '';
  if (pagination.pages <= 1) return;

  const { page, pages } = pagination;

  const createBtn = (label, targetPage, disabled = false, active = false) => {
    const btn = document.createElement('button');
    btn.className = `btn btn--outline pagination__btn${active ? ' pagination__btn--active' : ''}`;
    btn.textContent = label;
    btn.disabled = disabled;
    btn.setAttribute('aria-label', `Go to page ${targetPage}`);
    if (active) btn.setAttribute('aria-current', 'page');
    btn.addEventListener('click', () => {
      state.page = targetPage;
      loadProducts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    return btn;
  };

  paginationContainer.appendChild(createBtn('← Prev', page - 1, page === 1));

  for (let i = 1; i <= pages; i++) {
    paginationContainer.appendChild(createBtn(i, i, false, i === page));
  }

  paginationContainer.appendChild(createBtn('Next →', page + 1, page === pages));
}

// ─── Data Loading ──────────────────────────────────────────────────────────

async function loadProducts() {
  if (state.loading) return;
  state.loading = true;
  hideError();
  renderSkeletons(state.limit);

  try {
    const params = {
      page: state.page,
      limit: state.limit,
    };
    if (state.category && state.category !== 'All') params.category = state.category;
    if (state.search) params.search = state.search;
    if (state.sort) params.sort = state.sort;

    const data = await getProducts(params);
    const { results, pagination } = data;

    if (results.length === 0) {
      productGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1/-1; text-align:center; padding: var(--space-2xl) 0;">
          <div style="font-size:3rem;margin-bottom:var(--space-md)">🔍</div>
          <h3 style="margin-bottom:var(--space-sm)">No products found</h3>
          <p style="color:var(--color-text-muted)">Try adjusting your search or filter to find what you're looking for.</p>
        </div>
      `;
      paginationContainer.innerHTML = '';
      if (resultsCount) resultsCount.textContent = '0 products';
    } else {
      productGrid.innerHTML = results.map(renderProductCard).join('');
      renderPagination(pagination);
      if (resultsCount) {
        resultsCount.textContent = `${pagination.total} product${pagination.total !== 1 ? 's' : ''}`;
      }
    }

    // Bind add-to-cart buttons
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
      btn.addEventListener('click', handleAddToCart);
    });

  } catch (err) {
    showError('Could not load products. Please check your connection and refresh.');
    console.error(err);
  } finally {
    state.loading = false;
  }
}

// ─── Event Handlers ────────────────────────────────────────────────────────

function handleAddToCart(e) {
  const btn = e.currentTarget;
  const product = {
    id: parseInt(btn.dataset.productId),
    name: btn.dataset.productName,
    price: parseInt(btn.dataset.productPrice),
    image: btn.dataset.productImage,
    category: btn.dataset.productCategory,
  };
  addToCart(product);
  showToast(`${product.name} added to cart!`, 'success');
  btn.textContent = '✓ Added!';
  btn.disabled = true;
  setTimeout(() => {
    btn.textContent = '🛒 Add to Cart';
    btn.disabled = false;
  }, 1500);
}

function handleFilterTag(e) {
  filterTags.forEach(t => t.classList.remove('filter-tag--active'));
  e.currentTarget.classList.add('filter-tag--active');
  state.category = e.currentTarget.dataset.category;
  state.page = 1;
  loadProducts();
}

const handleSearch = debounce(() => {
  state.search = searchInput.value.trim();
  state.page = 1;
  loadProducts();
}, 400);

function handleSort() {
  state.sort = sortSelect.value;
  state.page = 1;
  loadProducts();
}

// ─── Init ──────────────────────────────────────────────────────────────────

function init() {
  updateNavAuth();
  updateCartBadge();

  // Attach filter events
  filterTags.forEach(tag => tag.addEventListener('click', handleFilterTag));
  if (searchInput) searchInput.addEventListener('input', handleSearch);
  if (sortSelect) sortSelect.addEventListener('change', handleSort);

  loadProducts();
}

init();
