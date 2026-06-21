/**
 * orders.js — Order history page logic (auth required).
 */

import { getOrders } from './api.js';
import { formatPrice, showError } from './utils.js';
import { requireAuth, updateNavAuth } from './auth.js';
import { updateCartBadge } from './cart.js';

requireAuth('/login.html');
updateNavAuth();
updateCartBadge();

function renderOrders(orders) {
  const container = document.getElementById('orders-list');
  const loading = document.getElementById('orders-loading');

  if (loading) loading.style.display = 'none';
  if (container) container.style.display = 'block';

  if (!orders || orders.length === 0) {
    container.innerHTML = `
      <div class="orders-empty">
        <div style="font-size:3.5rem; margin-bottom:var(--space-md)">📦</div>
        <h2 style="font-size:var(--text-2xl); margin-bottom:var(--space-sm)">No orders yet</h2>
        <p style="color:var(--color-text-muted); margin-bottom:var(--space-lg)">Looks like you haven't placed any orders. Start shopping!</p>
        <a href="/index.html" class="btn btn--accent btn--lg">Browse Products</a>
      </div>
    `;
    return;
  }

  container.innerHTML = orders.map(order => {
    const isDelivered = order.status === 'Delivered';
    const address = order.shippingAddress
      ? `${order.shippingAddress.address}, ${order.shippingAddress.city} — ${order.shippingAddress.pincode}`
      : '—';

    return `
      <article class="order-card" aria-label="Order ${order.id}">
        <div class="order-card__header">
          <div>
            <div class="order-card__id">Order: ${order.id}</div>
            <div class="order-card__date">Placed on ${order.date}</div>
          </div>
          <div style="display:flex; gap:var(--space-sm); align-items:center; flex-wrap:wrap;">
            <span class="order-card__status ${isDelivered ? 'order-card__status--delivered' : ''}">
              ${order.status}
            </span>
            ${order.paymentMethod ? `<span style="font-size:var(--text-sm); color:var(--color-text-muted)">${order.paymentMethod}</span>` : ''}
          </div>
        </div>

        <div class="order-card__body">
          <div class="order-items-list">
            ${order.items.map(item => `
              <div class="order-item">
                <img
                  src="${item.image}"
                  alt="${item.name}"
                  class="order-item__image"
                  loading="lazy"
                />
                <div style="flex:1; min-width:0;">
                  <p class="order-item__name">${item.name}</p>
                  <p class="order-item__meta">Qty: ${item.qty}
                    ${item.color ? ` · ${item.color}` : ''}
                    ${item.size ? ` · Size ${item.size}` : ''}
                  </p>
                </div>
                <span class="order-item__price">${formatPrice(item.price * item.qty)}</span>
              </div>
            `).join('')}
          </div>

          <div class="order-card__footer">
            <div class="shipping-address">
              <strong>Ship to:</strong><br />
              ${address}
            </div>
            <div class="order-card__total">
              Total: <span>${formatPrice(order.total)}</span>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

async function init() {
  try {
    const orders = await getOrders();
    renderOrders(orders);
  } catch (err) {
    const loading = document.getElementById('orders-loading');
    if (loading) loading.style.display = 'none';
    showError('Failed to load your orders. Please try again.', 'error-banner');
    console.error(err);
  }
}

init();
