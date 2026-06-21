/**
 * product-detail.js — Single product page logic.
 */

import { getProduct } from './api.js';
import { formatPrice, getQueryParam, showToast, showError } from './utils.js';
import { addToCart, updateCartBadge } from './cart.js';
import { updateNavAuth } from './auth.js';

let currentProduct = null;
let selectedColor = null;
let selectedSize = null;
let currentImageIndex = 0;

// ─── Render ────────────────────────────────────────────────────────────────

function renderProduct(product) {
  currentProduct = product;
  document.title = `${product.name} — LUXE`;

  // Update breadcrumb
  const breadcrumb = document.getElementById('breadcrumb-name');
  if (breadcrumb) breadcrumb.textContent = product.name;

  // Main image
  const mainImg = document.getElementById('main-product-image');
  if (mainImg) {
    mainImg.src = product.image;
    mainImg.alt = product.name;
  }

  // Thumbnails
  const thumbContainer = document.getElementById('thumbnail-container');
  if (thumbContainer && product.images?.length > 1) {
    thumbContainer.innerHTML = product.images.map((img, i) => `
      <button class="thumb-btn ${i === 0 ? 'thumb-btn--active' : ''}" data-index="${i}" aria-label="View image ${i + 1}">
        <img src="${img}" alt="${product.name} view ${i + 1}" loading="lazy" />
      </button>
    `).join('');
    thumbContainer.querySelectorAll('.thumb-btn').forEach(btn => {
      btn.addEventListener('click', () => switchImage(parseInt(btn.dataset.index)));
    });
  }

  // Category, title, rating
  document.getElementById('product-category').textContent = product.category;
  document.getElementById('product-title').textContent = product.name;

  const starsEl = document.getElementById('product-stars');
  const ratingVal = document.getElementById('product-rating-value');
  const reviewCount = document.getElementById('product-review-count');
  if (starsEl) starsEl.textContent = '★'.repeat(Math.floor(product.rating)) + '☆'.repeat(5 - Math.floor(product.rating));
  if (ratingVal) ratingVal.textContent = product.rating;
  if (reviewCount) reviewCount.textContent = `${product.reviews?.length || 0} reviews`;

  // Price
  document.getElementById('product-price').textContent = formatPrice(product.price);

  // Description
  document.getElementById('product-description').textContent = product.description;

  // Stock
  const stockEl = document.getElementById('product-stock');
  if (stockEl) {
    if (product.stock === 0) {
      stockEl.textContent = 'Out of Stock';
      stockEl.className = 'stock-status stock-status--out';
    } else if (product.stock <= 5) {
      stockEl.textContent = `Only ${product.stock} left in stock!`;
      stockEl.className = 'stock-status stock-status--low';
    } else {
      stockEl.textContent = 'In Stock';
      stockEl.className = 'stock-status stock-status--in';
    }
  }

  // Colors
  const colorsContainer = document.getElementById('colors-container');
  if (colorsContainer && product.colors?.length) {
    colorsContainer.innerHTML = product.colors.map((color, i) => `
      <button class="variant-btn color-btn ${i === 0 ? 'variant-btn--active' : ''}" data-color="${color}" aria-label="Color: ${color}" title="${color}">
        ${color}
      </button>
    `).join('');
    selectedColor = product.colors[0];
    colorsContainer.querySelectorAll('.color-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        colorsContainer.querySelectorAll('.color-btn').forEach(b => b.classList.remove('variant-btn--active'));
        btn.classList.add('variant-btn--active');
        selectedColor = btn.dataset.color;
      });
    });
  }

  // Sizes
  const sizesContainer = document.getElementById('sizes-container');
  if (sizesContainer && product.sizes?.length) {
    sizesContainer.innerHTML = product.sizes.map((size, i) => `
      <button class="variant-btn size-btn ${i === 0 ? 'variant-btn--active' : ''}" data-size="${size}" aria-label="Size: ${size}">
        ${size}
      </button>
    `).join('');
    selectedSize = product.sizes[0];
    sizesContainer.querySelectorAll('.size-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        sizesContainer.querySelectorAll('.size-btn').forEach(b => b.classList.remove('variant-btn--active'));
        btn.classList.add('variant-btn--active');
        selectedSize = btn.dataset.size;
      });
    });
  }

  // Add to Cart button
  const addBtn = document.getElementById('add-to-cart-btn');
  if (addBtn) {
    addBtn.disabled = product.stock === 0;
    addBtn.textContent = product.stock === 0 ? 'Out of Stock' : '🛒 Add to Cart';
    addBtn.addEventListener('click', handleAddToCart);
  }

  // Reviews
  renderReviews(product.reviews);

  // Related products
  if (product.related?.length) {
    renderRelated(product.related);
  }
}

function switchImage(index) {
  if (!currentProduct?.images) return;
  currentImageIndex = index;
  const mainImg = document.getElementById('main-product-image');
  if (mainImg) {
    mainImg.style.opacity = '0';
    setTimeout(() => {
      mainImg.src = currentProduct.images[index];
      mainImg.style.opacity = '1';
    }, 150);
  }
  document.querySelectorAll('.thumb-btn').forEach((btn, i) => {
    btn.classList.toggle('thumb-btn--active', i === index);
  });
}

function renderReviews(reviews) {
  const reviewsContainer = document.getElementById('reviews-list');
  const reviewsSection = document.getElementById('reviews-section');
  if (!reviewsContainer) return;

  if (!reviews || reviews.length === 0) {
    if (reviewsSection) reviewsSection.style.display = 'none';
    return;
  }

  reviewsContainer.innerHTML = reviews.map(r => `
    <div class="review-card">
      <div class="review-card__header">
        <div class="review-card__avatar">${r.author.charAt(0).toUpperCase()}</div>
        <div>
          <strong class="review-card__author">${r.author}</strong>
          <div class="review-card__stars" aria-label="Rating: ${r.rating} out of 5">
            ${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}
          </div>
        </div>
        <span class="review-card__date">${r.date}</span>
      </div>
      <p class="review-card__text">${r.text}</p>
    </div>
  `).join('');
}

function renderRelated(related) {
  const container = document.getElementById('related-grid');
  const section = document.getElementById('related-section');
  if (!container) return;

  container.innerHTML = related.map(p => `
    <a href="/product.html?id=${p.id}" class="related-card">
      <div class="related-card__image-wrap">
        <img src="${p.image}" alt="${p.name}" loading="lazy" />
      </div>
      <div class="related-card__info">
        <h4 class="related-card__name">${p.name}</h4>
        <span class="related-card__price">${formatPrice(p.price)}</span>
      </div>
    </a>
  `).join('');

  if (section) section.style.display = 'block';
}

// ─── Event Handlers ────────────────────────────────────────────────────────

function handleAddToCart() {
  if (!currentProduct) return;
  const productData = {
    id: currentProduct.id,
    name: currentProduct.name,
    price: currentProduct.price,
    image: currentProduct.image,
    category: currentProduct.category,
    color: selectedColor,
    size: selectedSize,
  };
  addToCart(productData);
  showToast(`${currentProduct.name} added to cart!`, 'success');

  const btn = document.getElementById('add-to-cart-btn');
  if (btn) {
    btn.textContent = '✓ Added!';
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = '🛒 Add to Cart';
      btn.disabled = false;
    }, 1500);
  }
}

// ─── Init ──────────────────────────────────────────────────────────────────

async function init() {
  updateNavAuth();
  updateCartBadge();

  const id = getQueryParam('id');
  if (!id) {
    window.location.href = '/index.html';
    return;
  }

  const loadingEl = document.getElementById('product-loading');
  const contentEl = document.getElementById('product-content');
  const errorEl = document.getElementById('error-banner');

  if (loadingEl) loadingEl.style.display = 'flex';
  if (contentEl) contentEl.style.display = 'none';

  try {
    const product = await getProduct(id);
    if (loadingEl) loadingEl.style.display = 'none';
    if (contentEl) contentEl.style.display = 'block';
    renderProduct(product);
  } catch (err) {
    if (loadingEl) loadingEl.style.display = 'none';
    showError('Product not found or failed to load.', 'error-banner');
    if (errorEl) errorEl.hidden = false;
    console.error(err);
  }
}

init();
