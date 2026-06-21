/**
 * cart-page.js — Cart page rendering and interaction logic.
 */

import { formatPrice } from './utils.js';
import { getCart, removeFromCart, updateQty, clearCart, getCartTotal, updateCartBadge } from './cart.js';
import { updateNavAuth } from './auth.js';

const cartContainer = document.getElementById('cart-items-container');
const subtotalEl = document.getElementById('cart-subtotal');
const shippingEl = document.getElementById('cart-shipping');
const totalEl = document.getElementById('cart-total');
const shippingNote = document.getElementById('shipping-note');
const clearBtn = document.getElementById('clear-cart-btn');
const checkoutBtn = document.getElementById('checkout-btn');

function renderCart() {
  const cart = getCart();
  updateCartBadge();

  if (cart.length === 0) {
    if (clearBtn) clearBtn.style.display = 'none';
    if (checkoutBtn) {
      checkoutBtn.classList.add('btn--outline');
      checkoutBtn.classList.remove('btn--accent');
      checkoutBtn.style.pointerEvents = 'none';
      checkoutBtn.style.opacity = '0.5';
    }
    cartContainer.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty__icon">🛒</div>
        <h3 class="cart-empty__title">Your cart is empty</h3>
        <p class="cart-empty__text">Looks like you haven't added anything yet. Explore our collection!</p>
        <a href="/index.html" class="btn btn--accent btn--lg">Start Shopping →</a>
      </div>
    `;
    if (subtotalEl) subtotalEl.textContent = '₹0.00';
    if (shippingEl) shippingEl.textContent = '—';
    if (totalEl) totalEl.textContent = '₹0.00';
    if (shippingNote) shippingNote.textContent = '';
    return;
  }

  if (clearBtn) clearBtn.style.display = 'inline-flex';
  if (checkoutBtn) {
    checkoutBtn.classList.remove('btn--outline');
    checkoutBtn.classList.add('btn--accent');
    checkoutBtn.style.pointerEvents = '';
    checkoutBtn.style.opacity = '';
  }

  cartContainer.innerHTML = cart.map(item => `
    <div class="cart-item" data-id="${item.id}">
      <a href="/product.html?id=${item.id}">
        <img
          src="${item.image}"
          alt="${item.name}"
          class="cart-item__image"
          loading="lazy"
        />
      </a>
      <div class="cart-item__details">
        <span class="cart-item__category">${item.category || ''}</span>
        <h3 class="cart-item__name">${item.name}</h3>
        <p class="cart-item__meta">
          ${item.color ? `Color: ${item.color}` : ''}
          ${item.size ? ` &nbsp;|&nbsp; Size: ${item.size}` : ''}
        </p>
        <div class="cart-item__price-row">
          <div class="qty-control" aria-label="Quantity for ${item.name}">
            <button
              class="qty-control__btn"
              data-action="decrease"
              data-id="${item.id}"
              aria-label="Decrease quantity"
            >−</button>
            <span class="qty-control__value" aria-live="polite">${item.qty}</span>
            <button
              class="qty-control__btn"
              data-action="increase"
              data-id="${item.id}"
              aria-label="Increase quantity"
            >+</button>
          </div>
          <div>
            <span class="cart-item__unit-price">${formatPrice(item.price)} each</span>
            <br />
            <span class="cart-item__total">${formatPrice(item.price * item.qty)}</span>
          </div>
        </div>
      </div>
      <button
        class="cart-item__remove"
        data-id="${item.id}"
        aria-label="Remove ${item.name} from cart"
        title="Remove"
      >✕</button>
    </div>
  `).join('');

  // Quantity + remove event listeners
  cartContainer.querySelectorAll('.qty-control__btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      const item = getCart().find(i => i.id === id);
      if (!item) return;
      if (btn.dataset.action === 'increase') {
        updateQty(id, item.qty + 1);
      } else {
        if (item.qty <= 1) {
          removeFromCart(id);
        } else {
          updateQty(id, item.qty - 1);
        }
      }
      renderCart();
    });
  });

  cartContainer.querySelectorAll('.cart-item__remove').forEach(btn => {
    btn.addEventListener('click', () => {
      removeFromCart(parseInt(btn.dataset.id));
      renderCart();
    });
  });

  updateSummary();
}

function updateSummary() {
  const total = getCartTotal();
  const shipping = total > 50000 ? 0 : 9900; // Free over ₹500
  const grandTotal = total + shipping;

  if (subtotalEl) subtotalEl.textContent = formatPrice(total);
  if (shippingEl) shippingEl.textContent = shipping === 0 ? 'FREE' : formatPrice(shipping);
  if (totalEl) totalEl.textContent = formatPrice(grandTotal);
  if (shippingNote) {
    shippingNote.textContent = shipping === 0
      ? '✓ You qualify for free shipping!'
      : `Add ${formatPrice(50000 - total)} more for free shipping`;
  }
}

function init() {
  updateNavAuth();
  renderCart();

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Remove all items from your cart?')) {
        clearCart();
        renderCart();
      }
    });
  }
}

init();
