/**
 * admin-utils.js — Shared admin helpers
 */

export function formatPrice(paise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(paise / 100);
}

export function showToast(message, type = 'success') {
  let container = document.getElementById('admin-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'admin-toast-container';
    container.style.cssText = 'position:fixed;top:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:8px;';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  const colors = { success: '#10b981', error: '#ef4444', info: '#3b82f6' };
  toast.style.cssText = `
    background:${colors[type] || colors.success};
    color:#fff;padding:12px 20px;border-radius:10px;
    font-size:14px;font-weight:600;box-shadow:0 4px 20px rgba(0,0,0,0.15);
    display:flex;align-items:center;gap:8px;
    animation:slideInRight 0.25s ease;min-width:240px;
  `;
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  toast.innerHTML = `<span style="font-size:1.1em">${icons[type]||'✓'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300); }, 3000);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function getStatusClass(status) {
  const map = {
    'Processing': 'status--processing',
    'Confirmed': 'status--confirmed',
    'Shipped': 'status--shipped',
    'Out for Delivery': 'status--out-for-delivery',
    'Delivered': 'status--delivered',
    'Cancelled': 'status--cancelled',
  };
  return map[status] || 'status--processing';
}

// Animate a number counting up
export function animateCount(el, target, duration = 1200, formatter = (v) => Math.round(v).toLocaleString('en-IN')) {
  const start = 0;
  const startTime = performance.now();
  const tick = (now) => {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = formatter(start + (target - start) * eased);
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Draw a simple bar chart using canvas
export function drawBarChart(canvasId, labels, values, color = '#e94560') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const pad = { top: 20, right: 16, bottom: 40, left: 56 };
  const maxVal = Math.max(...values, 1);
  const barCount = labels.length;
  const barW = (W - pad.left - pad.right) / barCount * 0.6;
  const gap = (W - pad.left - pad.right) / barCount * 0.4;

  ctx.clearRect(0, 0, W, H);

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (H - pad.top - pad.bottom) * (i / 4);
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '10px Inter, system-ui';
    ctx.textAlign = 'right';
    const label = formatPrice(maxVal * (1 - i / 4));
    ctx.fillText(label.replace('₹', '₹'), pad.left - 6, y + 4);
  }

  // Bars
  values.forEach((val, i) => {
    const x = pad.left + i * (barW + gap) + gap / 2;
    const barH = val === 0 ? 2 : ((val / maxVal) * (H - pad.top - pad.bottom));
    const y = H - pad.bottom - barH;

    // Bar gradient
    const grad = ctx.createLinearGradient(0, y, 0, H - pad.bottom);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color + '55');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
    ctx.fill();

    // Label
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '10px Inter, system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i].slice(5), x + barW / 2, H - pad.bottom + 14);
  });
}

// Draw a donut/pie chart using canvas
export function drawDonutChart(canvasId, labels, values, colors) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2;
  const outerR = Math.min(cx, cy) - 20;
  const innerR = outerR * 0.55;
  const total = values.reduce((a, b) => a + b, 0);
  if (total === 0) return;

  let startAngle = -Math.PI / 2;
  ctx.clearRect(0, 0, W, H);

  values.forEach((val, i) => {
    const slice = (val / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, outerR, startAngle, startAngle + slice);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();

    // Inner cutout
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, 2 * Math.PI);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    startAngle += slice;
  });

  // Center text
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px Inter, system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatPrice(total), cx, cy - 8);
  ctx.font = '11px Inter, system-ui';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText('Total Revenue', cx, cy + 12);
}
