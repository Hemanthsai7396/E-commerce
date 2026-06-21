/**
 * checkout.js — Checkout form, order submission, and order confirmation.
 */

import { placeOrder } from './api.js';
import { formatPrice, showToast } from './utils.js';
import { getCart, getCartTotal, clearCart, updateCartBadge } from './cart.js';
import { isLoggedIn, requireAuth, updateNavAuth } from './auth.js';

function renderOrderSummary() {
  const cart = getCart();
  const summaryList = document.getElementById('checkout-items');
  const totalEl = document.getElementById('checkout-total');
  const subtotalEl = document.getElementById('checkout-subtotal');

  if (!summaryList) return;

  if (cart.length === 0) {
    window.location.href = '/cart.html';
    return;
  }

  summaryList.innerHTML = cart.map(item => `
    <div class="checkout-item">
      <img src="${item.image}" alt="${item.name}" class="checkout-item__image" />
      <div class="checkout-item__details">
        <p class="checkout-item__name">${item.name}</p>
        <p class="checkout-item__meta">Qty: ${item.qty}</p>
        ${item.color ? `<p class="checkout-item__meta">Color: ${item.color}</p>` : ''}
        ${item.size ? `<p class="checkout-item__meta">Size: ${item.size}</p>` : ''}
      </div>
      <span class="checkout-item__price">${formatPrice(item.price * item.qty)}</span>
    </div>
  `).join('');

  const total = getCartTotal();
  const shipping = total > 50000 ? 0 : 9900; // Free shipping over ₹500
  const grandTotal = total + shipping;

  if (subtotalEl) subtotalEl.textContent = formatPrice(total);

  const shippingEl = document.getElementById('checkout-shipping');
  if (shippingEl) shippingEl.textContent = shipping === 0 ? 'FREE' : formatPrice(shipping);

  if (totalEl) totalEl.textContent = formatPrice(grandTotal);
}

async function handleCheckoutSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const submitBtn = document.getElementById('place-order-btn');
  const errorBanner = document.getElementById('error-banner');
  const successBanner = document.getElementById('success-banner');

  if (errorBanner) errorBanner.hidden = true;
  if (successBanner) successBanner.hidden = true;

  const name = document.getElementById('checkout-name')?.value.trim();
  const address = document.getElementById('checkout-address')?.value.trim();
  const city = document.getElementById('checkout-city')?.value.trim();
  const pincode = document.getElementById('checkout-pincode')?.value.trim();
  const paymentMethod = document.querySelector('input[name="payment"]:checked')?.value;

  if (!name || !address || !city || !pincode || !paymentMethod) {
    if (errorBanner) {
      errorBanner.textContent = 'Please fill in all required fields.';
      errorBanner.hidden = false;
    }
    return;
  }

  const cart = getCart();
  if (cart.length === 0) {
    window.location.href = '/cart.html';
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Placing Order…';

  try {
    const order = await placeOrder(
      cart,
      { name, address, city, pincode },
      paymentMethod
    );

    clearCart();
    updateCartBadge();

    // Show confirmation
    document.getElementById('checkout-form-section').style.display = 'none';
    document.getElementById('order-summary-section').style.display = 'none';

    const confirmation = document.getElementById('order-confirmation');
    if (confirmation) {
      confirmation.style.display = 'block';
      const orderIdEl = document.getElementById('confirm-order-id');
      if (orderIdEl) orderIdEl.textContent = order.id;
    }

  } catch (err) {
    if (errorBanner) {
      errorBanner.textContent = err.message || 'Failed to place order. Please try again.';
      errorBanner.hidden = false;
    }
    submitBtn.disabled = false;
    submitBtn.textContent = 'Place Order';
    console.error(err);
  }
}

function init() {
  requireAuth('/login.html');
  updateNavAuth();
  updateCartBadge();
  renderOrderSummary();

  const form = document.getElementById('checkout-form');
  if (form) form.addEventListener('submit', handleCheckoutSubmit);
}

init();
