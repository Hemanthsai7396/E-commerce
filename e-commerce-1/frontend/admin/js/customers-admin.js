/**
 * customers-admin.js — Customer list panel
 */
import { adminGetCustomers } from './admin-api.js';
import { formatPrice, showToast } from './admin-utils.js';

export async function loadCustomers() {
  const panel = document.getElementById('panel-customers');
  panel.innerHTML = `
    <div class="panel-header">
      <div>
        <h2 class="panel-title">👥 Customers</h2>
        <p class="panel-subtitle">Registered user accounts and purchase history</p>
      </div>
    </div>
    <div class="toolbar">
      <input id="customer-search" type="search" class="admin-input" placeholder="🔍 Search by name or email…" style="max-width:320px" />
    </div>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Name</th>
            <th>Email</th>
            <th>Orders</th>
            <th>Total Spent</th>
          </tr>
        </thead>
        <tbody id="customers-body">
          <tr><td colspan="5" style="text-align:center;padding:40px;color:rgba(255,255,255,0.4)">Loading…</td></tr>
        </tbody>
      </table>
    </div>
  `;

  let allCustomers = [];

  try {
    allCustomers = await adminGetCustomers();
    render(allCustomers);
  } catch (err) {
    document.getElementById('customers-body').innerHTML =
      `<tr><td colspan="5" style="text-align:center;color:#ef4444;padding:40px">${err.message}</td></tr>`;
  }

  document.getElementById('customer-search')?.addEventListener('input', e => {
    const term = e.target.value.toLowerCase();
    const filtered = allCustomers.filter(c =>
      c.name.toLowerCase().includes(term) || c.email.toLowerCase().includes(term)
    );
    render(filtered);
  });
}

function render(customers) {
  const tbody = document.getElementById('customers-body');
  if (customers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:rgba(255,255,255,0.4);padding:40px">
      ${tbody.textContent.includes('Loading') ? 'No customers have registered yet.' : 'No results found.'}
    </td></tr>`;
    return;
  }
  tbody.innerHTML = customers.map((c, i) => `
    <tr>
      <td style="color:rgba(255,255,255,0.4);font-size:13px">${c.id || i + 1}</td>
      <td>
        <div style="display:flex;align-items:center;gap:10px">
          <div style="
            width:36px;height:36px;border-radius:50%;
            background:linear-gradient(135deg,#e94560,#8b5cf6);
            display:flex;align-items:center;justify-content:center;
            font-weight:700;font-size:14px;color:#fff;flex-shrink:0
          ">${c.name.charAt(0).toUpperCase()}</div>
          <span style="font-weight:600">${c.name}</span>
        </div>
      </td>
      <td style="color:rgba(255,255,255,0.6)">${c.email}</td>
      <td>
        <span style="
          background:rgba(139,92,246,0.15);color:#a78bfa;
          padding:4px 10px;border-radius:20px;font-size:13px;font-weight:600
        ">${c.orderCount} order${c.orderCount !== 1 ? 's' : ''}</span>
      </td>
      <td style="font-weight:700;color:#e94560">${formatPrice(c.totalSpent)}</td>
    </tr>
  `).join('');
}
