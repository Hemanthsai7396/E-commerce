/**
 * dashboard.js — Analytics overview panel
 */
import { getAnalytics } from './admin-api.js';
import { formatPrice, animateCount, drawBarChart, drawDonutChart } from './admin-utils.js';

export async function loadDashboard() {
  const panel = document.getElementById('panel-dashboard');
  panel.innerHTML = `
    <div class="panel-header">
      <h2 class="panel-title">📊 Overview</h2>
      <p class="panel-subtitle">Real-time analytics for your store</p>
    </div>

    <div class="kpi-grid" id="kpi-grid">
      ${['','','',''].map(() => `<div class="kpi-card skeleton-kpi"></div>`).join('')}
    </div>

    <div class="charts-row">
      <div class="chart-card" style="flex:2">
        <div class="chart-card__header">
          <h3 class="chart-card__title">Revenue — Last 7 Days</h3>
        </div>
        <canvas id="revenue-chart" width="600" height="200"></canvas>
      </div>
      <div class="chart-card" style="flex:1">
        <div class="chart-card__header">
          <h3 class="chart-card__title">Revenue by Category</h3>
        </div>
        <canvas id="category-chart" width="260" height="200"></canvas>
        <div id="category-legend" class="chart-legend"></div>
      </div>
    </div>

    <div class="section-header">
      <h3 class="section-title">🏆 Top Selling Products</h3>
    </div>
    <div class="data-table-wrap">
      <table class="data-table" id="top-products-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Units Sold</th>
            <th>Revenue</th>
          </tr>
        </thead>
        <tbody id="top-products-body">
          <tr><td colspan="3" style="text-align:center;color:rgba(255,255,255,0.4);padding:32px">Loading…</td></tr>
        </tbody>
      </table>
    </div>
  `;

  try {
    const data = await getAnalytics();
    renderKPIs(data);
    renderCharts(data);
    renderTopProducts(data.topProducts);
  } catch (err) {
    console.error(err);
  }
}

function renderKPIs(data) {
  const kpis = [
    { icon: '💰', label: 'Total Revenue', value: formatPrice(data.totalRevenue), raw: data.totalRevenue, color: '#e94560' },
    { icon: '🛒', label: 'Total Orders', value: data.totalOrders, raw: data.totalOrders, color: '#8b5cf6' },
    { icon: '📦', label: 'Products', value: data.totalProducts, raw: data.totalProducts, color: '#3b82f6' },
    { icon: '👥', label: 'Customers', value: data.totalCustomers, raw: data.totalCustomers, color: '#10b981' },
  ];

  document.getElementById('kpi-grid').innerHTML = kpis.map((k, i) => `
    <div class="kpi-card" style="--kpi-color:${k.color}">
      <div class="kpi-card__icon">${k.icon}</div>
      <div class="kpi-card__body">
        <div class="kpi-card__value" id="kpi-val-${i}">0</div>
        <div class="kpi-card__label">${k.label}</div>
      </div>
      <div class="kpi-card__glow"></div>
    </div>
  `).join('');

  kpis.forEach((k, i) => {
    const el = document.getElementById(`kpi-val-${i}`);
    if (i === 0) {
      animateCount(el, k.raw / 100, 1200, v => `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`);
    } else {
      animateCount(el, k.raw, 1000);
    }
  });
}

function renderCharts(data) {
  const labels = data.last7Days.map(d => d.date);
  const revenues = data.last7Days.map(d => d.revenue);
  drawBarChart('revenue-chart', labels, revenues, '#e94560');

  const catLabels = Object.keys(data.revenueByCategory);
  const catValues = Object.values(data.revenueByCategory);
  const catColors = ['#e94560', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b'];
  drawDonutChart('category-chart', catLabels, catValues, catColors);

  const legend = document.getElementById('category-legend');
  if (legend) {
    legend.innerHTML = catLabels.map((l, i) => `
      <div class="legend-item">
        <span class="legend-dot" style="background:${catColors[i % catColors.length]}"></span>
        <span>${l}</span>
        <span style="margin-left:auto;opacity:0.6">${formatPrice(catValues[i])}</span>
      </div>
    `).join('');
  }
}

function renderTopProducts(products) {
  const tbody = document.getElementById('top-products-body');
  if (!tbody) return;
  if (!products || products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;color:rgba(255,255,255,0.4);padding:32px">No sales data yet. Place some orders to see stats here.</td></tr>`;
    return;
  }
  tbody.innerHTML = products.map((p, i) => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:12px">
          <span class="rank-badge">#${i + 1}</span>
          ${p.image ? `<img src="${p.image}" style="width:40px;height:40px;border-radius:8px;object-fit:cover;" alt="" />` : ''}
          <span>${p.name}</span>
        </div>
      </td>
      <td>${p.qty} units</td>
      <td style="color:#e94560;font-weight:700">${formatPrice(p.revenue)}</td>
    </tr>
  `).join('');
}
