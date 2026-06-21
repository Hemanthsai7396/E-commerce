/**
 * orders-admin.js — Order management panel
 */
import { adminGetOrders, adminUpdateOrderStatus } from './admin-api.js';
import { formatPrice, showToast, formatDate, getStatusClass } from './admin-utils.js';

const ORDER_STATUSES = ['Processing', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];
let allOrders = [];

export async function loadOrders() {
  const panel = document.getElementById('panel-orders');
  panel.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">🛒 Orders</h2>
        <p class="panel-subtitle">Manage customer orders and shipping</p>
      </div>
    </div>

    <div class="toolbar">
      <input id="order-search" type="search" class="admin-input" placeholder="🔍 Search by order ID or customer…" style="max-width:320px" />
      <select id="order-status-filter" class="admin-select">
        <option value="">All Statuses</option>
        ${ORDER_STATUSES.map(s => `<option value="${s}">${s}</option>`).join('')}
      </select>
    </div>

    <div id="orders-stats" class="mini-stats-row"></div>

    <div class="data-table-wrap">
      <table class="data-table" id="orders-table">
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Customer</th>
            <th>Date</th>
            <th>Items</th>
            <th>Total</th>
            <th>Payment</th>
            <th>Status</th>
            <th style="text-align:right">Action</th>
          </tr>
        </thead>
        <tbody id="orders-body">
          <tr><td colspan="8" style="text-align:center;padding:40px;color:rgba(255,255,255,0.4)">Loading orders…</td></tr>
        </tbody>
      </table>
    </div>

    <!-- Order Detail Drawer -->
    <div id="order-drawer" class="drawer-overlay" style="display:none">
      <div class="drawer">
        <div class="drawer__header">
          <h3 class="drawer__title" id="drawer-order-id">Order Details</h3>
          <button class="modal__close" id="drawer-close">✕</button>
        </div>
        <div class="drawer__body" id="drawer-body"></div>
      </div>
    </div>
  `;

  document.getElementById('order-search')?.addEventListener('input', e => renderOrders(e.target.value, document.getElementById('order-status-filter')?.value));
  document.getElementById('order-status-filter')?.addEventListener('change', e => renderOrders(document.getElementById('order-search')?.value, e.target.value));
  document.getElementById('drawer-close')?.addEventListener('click', closeDrawer);

  await fetchAndRenderOrders();
}

async function fetchAndRenderOrders() {
  try {
    allOrders = await adminGetOrders();
    renderMiniStats(allOrders);
    renderOrders('', '');
  } catch (err) {
    document.getElementById('orders-body').innerHTML =
      `<tr><td colspan="8" style="text-align:center;color:#ef4444;padding:40px">${err.message}</td></tr>`;
  }
}

function renderMiniStats(orders) {
  const statsEl = document.getElementById('orders-stats');
  if (!statsEl) return;
  const counts = {};
  ORDER_STATUSES.forEach(s => counts[s] = 0);
  orders.forEach(o => { if (counts[o.status] !== undefined) counts[o.status]++; });
  statsEl.innerHTML = `
    <div class="mini-stat"><span class="mini-stat__num">${orders.length}</span><span class="mini-stat__label">Total</span></div>
    <div class="mini-stat" style="--c:#8b5cf6"><span class="mini-stat__num">${counts['Processing']}</span><span class="mini-stat__label">Processing</span></div>
    <div class="mini-stat" style="--c:#3b82f6"><span class="mini-stat__num">${counts['Shipped']}</span><span class="mini-stat__label">Shipped</span></div>
    <div class="mini-stat" style="--c:#10b981"><span class="mini-stat__num">${counts['Delivered']}</span><span class="mini-stat__label">Delivered</span></div>
    <div class="mini-stat" style="--c:#ef4444"><span class="mini-stat__num">${counts['Cancelled']}</span><span class="mini-stat__label">Cancelled</span></div>
  `;
}

function renderOrders(search = '', statusFilter = '') {
  const tbody = document.getElementById('orders-body');
  let filtered = allOrders;
  if (search) {
    const term = search.toLowerCase();
    filtered = filtered.filter(o =>
      o.id.toLowerCase().includes(term) ||
      (o.userName || '').toLowerCase().includes(term) ||
      (o.userEmail || '').toLowerCase().includes(term)
    );
  }
  if (statusFilter) filtered = filtered.filter(o => o.status === statusFilter);

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:rgba(255,255,255,0.4);padding:40px">No orders found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(o => `
    <tr class="clickable-row" data-id="${o.id}" style="cursor:pointer">
      <td><span style="font-family:monospace;font-size:13px;color:#e94560">${o.id}</span></td>
      <td>
        <div style="font-weight:600">${o.userName || '—'}</div>
        <div style="font-size:12px;color:rgba(255,255,255,0.4)">${o.userEmail || ''}</div>
      </td>
      <td>${formatDate(o.date)}</td>
      <td>${o.items?.length || 0} item${(o.items?.length || 0) !== 1 ? 's' : ''}</td>
      <td style="font-weight:700;color:#e94560">${formatPrice(o.total)}</td>
      <td><span style="font-size:12px;color:rgba(255,255,255,0.5)">${o.paymentMethod || '—'}</span></td>
      <td><span class="status-badge ${getStatusClass(o.status)}">${o.status}</span></td>
      <td style="text-align:right" onclick="event.stopPropagation()">
        <select class="status-select" data-id="${o.id}">
          ${ORDER_STATUSES.map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </td>
    </tr>
  `).join('');

  // Click row → open drawer
  tbody.querySelectorAll('.clickable-row').forEach(row => {
    row.addEventListener('click', () => openOrderDrawer(row.dataset.id));
  });

  // Status change dropdown
  tbody.querySelectorAll('.status-select').forEach(sel => {
    sel.addEventListener('change', async (e) => {
      const orderId = sel.dataset.id;
      const newStatus = e.target.value;
      try {
        await adminUpdateOrderStatus(orderId, newStatus);
        const order = allOrders.find(o => o.id === orderId);
        if (order) order.status = newStatus;
        renderMiniStats(allOrders);
        // Update the badge in this row without full re-render
        const badge = sel.closest('tr').querySelector('.status-badge');
        if (badge) {
          badge.textContent = newStatus;
          badge.className = `status-badge ${getStatusClass(newStatus)}`;
        }
        showToast(`Order ${orderId} updated to "${newStatus}"`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
        e.target.value = allOrders.find(o => o.id === orderId)?.status || '';
      }
    });
  });
}

function openOrderDrawer(orderId) {
  const order = allOrders.find(o => o.id === orderId);
  if (!order) return;

  document.getElementById('drawer-order-id').textContent = `Order: ${order.id}`;
  const body = document.getElementById('drawer-body');

  const addr = order.shippingAddress
    ? `${order.shippingAddress.name || order.userName}<br>${order.shippingAddress.address}<br>${order.shippingAddress.city} — ${order.shippingAddress.pincode}`
    : '—';

  body.innerHTML = `
    <div class="drawer-section">
      <h4 class="drawer-section-title">📋 Order Info</h4>
      <div class="info-grid">
        <div class="info-row"><span class="info-label">Date</span><span>${formatDate(order.date)}</span></div>
        <div class="info-row"><span class="info-label">Customer</span><span>${order.userName || '—'}</span></div>
        <div class="info-row"><span class="info-label">Email</span><span>${order.userEmail || '—'}</span></div>
        <div class="info-row"><span class="info-label">Payment</span><span>${order.paymentMethod || '—'}</span></div>
        <div class="info-row"><span class="info-label">Status</span>
          <span class="status-badge ${getStatusClass(order.status)}">${order.status}</span>
        </div>
      </div>
    </div>

    <div class="drawer-section">
      <h4 class="drawer-section-title">📦 Shipping Address</h4>
      <div class="address-box">${addr}</div>
    </div>

    <div class="drawer-section">
      <h4 class="drawer-section-title">🛍️ Items Ordered</h4>
      <div class="order-items-drawer">
        ${(order.items || []).map(item => `
          <div class="order-item-drawer">
            <img src="${item.image}" alt="${item.name}" style="width:52px;height:52px;object-fit:cover;border-radius:8px;flex-shrink:0" />
            <div style="flex:1;min-width:0">
              <div style="font-weight:600;font-size:14px">${item.name}</div>
              <div style="font-size:12px;color:rgba(255,255,255,0.5)">
                Qty: ${item.qty}
                ${item.color ? ` · ${item.color}` : ''}
                ${item.size ? ` · Size ${item.size}` : ''}
              </div>
            </div>
            <span style="font-weight:700;color:#e94560;white-space:nowrap">${formatPrice(item.price * item.qty)}</span>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="drawer-section">
      <div class="info-row" style="font-size:18px;font-weight:700;border-top:1px solid rgba(255,255,255,0.1);padding-top:12px">
        <span>Total</span>
        <span style="color:#e94560">${formatPrice(order.total)}</span>
      </div>
    </div>

    <div class="drawer-section">
      <h4 class="drawer-section-title">Update Status</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${ORDER_STATUSES.map(s => `
          <button class="status-action-btn ${order.status === s ? 'status-action-btn--active' : ''}" data-status="${s}" data-order-id="${order.id}">
            ${s}
          </button>
        `).join('')}
      </div>
    </div>
  `;

  body.querySelectorAll('.status-action-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await adminUpdateOrderStatus(order.id, btn.dataset.status);
        order.status = btn.dataset.status;
        allOrders.find(o => o.id === order.id).status = btn.dataset.status;
        renderMiniStats(allOrders);
        renderOrders(
          document.getElementById('order-search')?.value || '',
          document.getElementById('order-status-filter')?.value || ''
        );
        openOrderDrawer(order.id); // re-render drawer
        showToast(`Status updated to "${btn.dataset.status}"`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.getElementById('order-drawer').style.display = 'flex';
}

function closeDrawer() {
  document.getElementById('order-drawer').style.display = 'none';
}
