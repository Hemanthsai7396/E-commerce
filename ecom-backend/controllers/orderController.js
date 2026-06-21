// controllers/orderController.js — Place, track, history, status updates, email notify
import db from '../config/db.js';
import { sendOrderConfirmation, sendStatusUpdate, safelySendMail } from '../utils/mailer.js';

function generateOrderId() {
  const ts   = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${ts}-${rand}`;
}

// POST /api/orders — Place order from cart
export async function placeOrder(req, res, next) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const userId = req.user.id;
    const { shippingAddress, paymentMethod = 'Cash on Delivery' } = req.body;

    if (!shippingAddress?.address || !shippingAddress?.city) {
      await conn.rollback();
      return res.status(400).json({ error: 'Shipping address is required.' });
    }

    // Get cart items
    const [[cartRow]] = await conn.execute('SELECT id FROM carts WHERE user_id = ?', [userId]);
    if (!cartRow) {
      await conn.rollback();
      return res.status(400).json({ error: 'Cart is empty.' });
    }

    const [cartItems] = await conn.execute(
      `SELECT ci.product_id, ci.qty, ci.color, ci.size,
              p.name, p.price, p.image, p.stock,
              c.name AS category
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ci.cart_id = ?`,
      [cartRow.id]
    );

    if (!cartItems.length) {
      await conn.rollback();
      return res.status(400).json({ error: 'Cart is empty.' });
    }

    // Validate stock & compute total
    for (const item of cartItems) {
      if (item.qty > item.stock) {
        await conn.rollback();
        return res.status(400).json({
          error: `"${item.name}" only has ${item.stock} units available.`,
        });
      }
    }

    const subtotal = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
    const shipping = subtotal > 99900 ? 0 : 9900;
    const total    = subtotal + shipping;
    const orderId  = generateOrderId();

    // Insert order
    await conn.execute(
      `INSERT INTO orders
         (id, user_id, total, status, payment_method,
          ship_name, ship_address, ship_city, ship_state, ship_zip, ship_phone)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        orderId, userId, total, 'Processing', paymentMethod,
        shippingAddress.name    || req.user.name,
        shippingAddress.address,
        shippingAddress.city,
        shippingAddress.state   || '',
        shippingAddress.zip     || '',
        shippingAddress.phone   || '',
      ]
    );

    // Insert order items & decrement stock
    for (const item of cartItems) {
      await conn.execute(
        `INSERT INTO order_items (order_id, product_id, name, image, category, price, qty, color, size)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [orderId, item.product_id, item.name, item.image, item.category,
         item.price, item.qty, item.color || null, item.size || null]
      );
      await conn.execute(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.qty, item.product_id]
      );
    }

    // Log initial status
    await conn.execute(
      'INSERT INTO order_status_history (order_id, status, note) VALUES (?,?,?)',
      [orderId, 'Processing', 'Order placed by customer']
    );

    // Clear cart
    await conn.execute('DELETE FROM cart_items WHERE cart_id = ?', [cartRow.id]);

    await conn.commit();

    // Send confirmation email (non-blocking)
    const [[userRow]] = await db.execute('SELECT email FROM users WHERE id = ?', [userId]);
    safelySendMail(sendOrderConfirmation, userRow.email, {
      id: orderId,
      userName: req.user.name,
      date: new Date().toLocaleDateString('en-IN'),
      items: cartItems,
      total,
      shippingAddress,
    });

    res.status(201).json({
      orderId,
      total,
      status: 'Processing',
      message: 'Order placed successfully! Confirmation email sent.',
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

// GET /api/orders — Order history for logged-in user
export async function getOrderHistory(req, res, next) {
  try {
    const [orders] = await db.execute(
      `SELECT id, total, status, payment_method, created_at,
              ship_name, ship_address, ship_city
       FROM orders WHERE user_id = ? ORDER BY created_at DESC`,
      [req.user.id]
    );

    for (const order of orders) {
      const [items] = await db.execute(
        'SELECT name, image, category, price, qty, color, size FROM order_items WHERE order_id = ?',
        [order.id]
      );
      order.items = items;
    }

    res.json(orders);
  } catch (err) {
    next(err);
  }
}

// GET /api/orders/:id — Single order detail
export async function getOrder(req, res, next) {
  try {
    const [[order]] = await db.execute(
      `SELECT o.*, u.name AS user_name, u.email AS user_email
       FROM orders o JOIN users u ON u.id = o.user_id
       WHERE o.id = ? AND o.user_id = ?`,
      [req.params.id, req.user.id]
    );
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const [items] = await db.execute(
      'SELECT * FROM order_items WHERE order_id = ?',
      [order.id]
    );
    const [history] = await db.execute(
      'SELECT status, note, changed_at FROM order_status_history WHERE order_id = ? ORDER BY changed_at ASC',
      [order.id]
    );

    order.items          = items;
    order.statusHistory  = history;
    res.json(order);
  } catch (err) {
    next(err);
  }
}

// POST /api/orders/:id/cancel — Customer cancel (only if Processing)
export async function cancelOrder(req, res, next) {
  try {
    const [[order]] = await db.execute(
      'SELECT id, status, user_id FROM orders WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.status !== 'Processing') {
      return res.status(400).json({ error: 'Only orders in "Processing" status can be cancelled.' });
    }

    await db.execute('UPDATE orders SET status = "Cancelled" WHERE id = ?', [order.id]);
    await db.execute(
      'INSERT INTO order_status_history (order_id, status, note) VALUES (?,?,?)',
      [order.id, 'Cancelled', 'Cancelled by customer']
    );

    // Restore stock
    const [items] = await db.execute('SELECT product_id, qty FROM order_items WHERE order_id = ?', [order.id]);
    for (const item of items) {
      await db.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [item.qty, item.product_id]);
    }

    res.json({ message: 'Order cancelled successfully.' });
  } catch (err) {
    next(err);
  }
}

// ─── Admin routes ─────────────────────────────────────────────────

// GET /api/admin/orders
export async function adminListOrders(req, res, next) {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let where  = '';
    let params = [];
    if (status) { where = 'WHERE o.status = ?'; params.push(status); }

    const [[{ total }]] = await db.execute(`SELECT COUNT(*) AS total FROM orders o ${where}`, params);
    const [orders] = await db.execute(
      `SELECT o.id, o.total, o.status, o.payment_method, o.created_at,
              u.name AS user_name, u.email AS user_email
       FROM orders o JOIN users u ON u.id = o.user_id
       ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    res.json({ orders, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/orders/:id/status
export async function adminUpdateStatus(req, res, next) {
  try {
    const { status, note } = req.body;
    const validStatuses = ['Processing','Confirmed','Shipped','Out for Delivery','Delivered','Cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const [[order]] = await db.execute(
      'SELECT o.id, u.email FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?',
      [req.params.id]
    );
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    await db.execute('UPDATE orders SET status = ? WHERE id = ?', [status, order.id]);
    await db.execute(
      'INSERT INTO order_status_history (order_id, status, note) VALUES (?,?,?)',
      [order.id, status, note || `Status updated to ${status}`]
    );

    // Email notify
    safelySendMail(sendStatusUpdate, order.email, { id: order.id }, status);

    res.json({ message: `Order status updated to "${status}".` });
  } catch (err) {
    next(err);
  }
}
