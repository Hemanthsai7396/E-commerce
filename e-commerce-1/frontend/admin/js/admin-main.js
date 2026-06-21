/**
 * admin-main.js — Dashboard shell: routing, sidebar nav, auth guard
 */
import { requireAdminAuth, clearAdminAuth, getAdminUser } from './admin-auth.js';
import { loadDashboard } from './dashboard.js';
import { loadProducts } from './products-admin.js';
import { loadOrders } from './orders-admin.js';
import { loadCustomers } from './customers-admin.js';

requireAdminAuth();

const user = getAdminUser();
const adminNameEl = document.getElementById('admin-name');
const adminEmailEl = document.getElementById('admin-email');
if (adminNameEl) adminNameEl.textContent = user?.name || 'Admin';
if (adminEmailEl) adminEmailEl.textContent = user?.email || '';

// ─── Sidebar Navigation ──────────────────────────────────────────

const navItems = document.querySelectorAll('.sidebar__nav-item');
const panels = document.querySelectorAll('.content-panel');

const panelLoaders = {
  dashboard: loadDashboard,
  products: loadProducts,
  orders: loadOrders,
  customers: loadCustomers,
};

const loadedPanels = new Set();

async function switchPanel(target) {
  // Update nav
  navItems.forEach(item => {
    item.classList.toggle('sidebar__nav-item--active', item.dataset.panel === target);
  });

  // Hide all panels, show target
  panels.forEach(p => {
    p.style.display = p.id === `panel-${target}` ? 'block' : 'none';
  });

  // Load data if not loaded yet (or always for dashboard to refresh)
  if (!loadedPanels.has(target) || target === 'dashboard') {
    if (panelLoaders[target]) {
      await panelLoaders[target]();
      loadedPanels.add(target);
    }
  }
}

navItems.forEach(item => {
  item.addEventListener('click', () => switchPanel(item.dataset.panel));
});

// Logout
document.getElementById('logout-btn')?.addEventListener('click', () => {
  clearAdminAuth();
  window.location.href = '/admin/login.html';
});

// Mobile sidebar toggle
document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('sidebar--open');
});

document.getElementById('sidebar-overlay')?.addEventListener('click', () => {
  document.getElementById('sidebar').classList.remove('sidebar--open');
});

// Load default panel
switchPanel('dashboard');
