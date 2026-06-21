// utils/mailer.js — Nodemailer wrapper for order notifications
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST || 'smtp.gmail.com',
  port:   parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,          // STARTTLS
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/** Helper — returns styled HTML email shell */
function layout(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <style>
    body { font-family: Arial, sans-serif; background:#f4f4f4; margin:0; padding:0; }
    .wrapper { max-width:600px; margin:32px auto; background:#fff; border-radius:8px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,.1); }
    .header  { background:#1a1a2e; padding:24px 32px; }
    .header h1 { color:#fff; margin:0; font-size:22px; }
    .body    { padding:32px; color:#333; }
    .footer  { background:#f9f9f9; padding:16px 32px; font-size:12px; color:#888; }
    table.items { width:100%; border-collapse:collapse; margin:16px 0; }
    table.items th { background:#f0f0f0; padding:8px 12px; text-align:left; font-size:13px; }
    table.items td { padding:8px 12px; border-bottom:1px solid #eee; font-size:13px; }
    .badge { display:inline-block; padding:4px 12px; border-radius:20px; font-size:12px; font-weight:bold; }
    .total-row { font-size:16px; font-weight:bold; color:#1a1a2e; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header"><h1>🛍️ ShopLuxe &nbsp;|&nbsp; ${title}</h1></div>
    <div class="body">${body}</div>
    <div class="footer">© ${new Date().getFullYear()} ShopLuxe. This is an automated message — please do not reply.</div>
  </div>
</body>
</html>`;
}

/** Send order-confirmation email after a new order is placed */
export async function sendOrderConfirmation(to, order) {
  const rows = order.items.map(i => `
    <tr>
      <td>${i.name}${i.color ? ` <small>(${i.color}${i.size ? ', '+i.size : ''})</small>` : ''}</td>
      <td>${i.qty}</td>
      <td>₹${(i.price / 100).toFixed(2)}</td>
      <td>₹${(i.price * i.qty / 100).toFixed(2)}</td>
    </tr>`).join('');

  const body = `
    <p>Hi <strong>${order.userName}</strong>,</p>
    <p>Thank you for your order! We have received it and it is now being processed.</p>
    <p><strong>Order ID:</strong> ${order.id} &nbsp; | &nbsp; <strong>Date:</strong> ${order.date}</p>
    <table class="items">
      <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr class="total-row">
          <td colspan="3" style="text-align:right;padding:10px 12px;">Total</td>
          <td style="padding:10px 12px;">₹${(order.total / 100).toFixed(2)}</td>
        </tr>
      </tfoot>
    </table>
    <p><strong>Shipping to:</strong> ${order.shippingAddress?.address || ''}, ${order.shippingAddress?.city || ''}</p>
    <p>We will notify you when your order ships. 🚚</p>`;

  await transporter.sendMail({
    from:    `"ShopLuxe" <${process.env.EMAIL_FROM}>`,
    to,
    subject: `Order Confirmed — ${order.id}`,
    html:    layout('Order Confirmed', body),
  });
}

/** Send order-status-update email */
export async function sendStatusUpdate(to, order, newStatus) {
  const statusColors = {
    Confirmed:         '#4CAF50',
    Shipped:           '#2196F3',
    'Out for Delivery':'#FF9800',
    Delivered:         '#009688',
    Cancelled:         '#f44336',
  };
  const color = statusColors[newStatus] || '#555';

  const body = `
    <p>Hi there,</p>
    <p>Your order <strong>${order.id}</strong> status has been updated:</p>
    <p><span class="badge" style="background:${color};color:#fff;">${newStatus}</span></p>
    <p>If you have any questions, reply to this email or visit your order history.</p>`;

  await transporter.sendMail({
    from:    `"ShopLuxe" <${process.env.EMAIL_FROM}>`,
    to,
    subject: `Order ${order.id} — Status: ${newStatus}`,
    html:    layout('Order Update', body),
  });
}

/** Graceful wrapper — logs error instead of crashing the request */
export async function safelySendMail(fn, ...args) {
  try {
    await fn(...args);
  } catch (err) {
    console.error('[Mailer] Failed to send email:', err.message);
  }
}
