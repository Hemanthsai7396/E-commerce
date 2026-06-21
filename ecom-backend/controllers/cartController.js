// controllers/cartController.js — Add/remove/update cart items, price calculation
import db from '../config/db.js';

/** Get or create a cart row for the user */
async function getOrCreateCart(userId) {
  const [rows] = await db.execute('SELECT id FROM carts WHERE user_id = ?', [userId]);
  if (rows.length) return rows[0].id;
  const [result] = await db.execute('INSERT INTO carts (user_id) VALUES (?)', [userId]);
  return result.insertId;
}

/** Build the full cart response with items + totals */
async function buildCartResponse(cartId) {
  const [items] = await db.execute(
    `SELECT ci.id, ci.product_id, ci.qty, ci.color, ci.size,
            p.name, p.price, p.image, p.stock,
            c.name AS category
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ci.cart_id = ?`,
    [cartId]
  );

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const shipping = subtotal > 99900 ? 0 : 9900;   // Free shipping over ₹999
  const total    = subtotal + shipping;

  return {
    items,
    summary: {
      subtotal,
      shipping,
      total,
      itemCount: items.reduce((s, i) => s + i.qty, 0),
    },
  };
}

// GET /api/cart
export async function getCart(req, res, next) {
  try {
    const cartId = await getOrCreateCart(req.user.id);
    res.json(await buildCartResponse(cartId));
  } catch (err) {
    next(err);
  }
}

// POST /api/cart/items
export async function addItem(req, res, next) {
  try {
    const { product_id, qty = 1, color, size } = req.body;
    const cartId = await getOrCreateCart(req.user.id);

    // Validate product
    const [[product]] = await db.execute(
      'SELECT id, stock FROM products WHERE id = ? AND is_active = 1',
      [product_id]
    );
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    // Check existing cart item
    const [existing] = await db.execute(
      `SELECT id, qty FROM cart_items
       WHERE cart_id = ? AND product_id = ?
         AND COALESCE(color,'') = COALESCE(?,'')
         AND COALESCE(size,'')  = COALESCE(?,'')`,
      [cartId, product_id, color || null, size || null]
    );

    if (existing.length) {
      const newQty = existing[0].qty + parseInt(qty);
      if (newQty > product.stock) {
        return res.status(400).json({ error: `Only ${product.stock} units available.` });
      }
      await db.execute('UPDATE cart_items SET qty = ? WHERE id = ?', [newQty, existing[0].id]);
    } else {
      if (parseInt(qty) > product.stock) {
        return res.status(400).json({ error: `Only ${product.stock} units available.` });
      }
      await db.execute(
        'INSERT INTO cart_items (cart_id, product_id, qty, color, size) VALUES (?,?,?,?,?)',
        [cartId, product_id, parseInt(qty), color || null, size || null]
      );
    }

    res.status(200).json(await buildCartResponse(cartId));
  } catch (err) {
    next(err);
  }
}

// PATCH /api/cart/items/:itemId
export async function updateItem(req, res, next) {
  try {
    const { qty } = req.body;
    const itemId  = parseInt(req.params.itemId);
    const cartId  = await getOrCreateCart(req.user.id);

    // Confirm item belongs to this cart
    const [[item]] = await db.execute(
      'SELECT ci.id, ci.product_id FROM cart_items ci WHERE ci.id = ? AND ci.cart_id = ?',
      [itemId, cartId]
    );
    if (!item) return res.status(404).json({ error: 'Cart item not found.' });

    const [[product]] = await db.execute('SELECT stock FROM products WHERE id = ?', [item.product_id]);
    const newQty = parseInt(qty);
    if (newQty < 1) return res.status(400).json({ error: 'Quantity must be at least 1.' });
    if (newQty > product.stock) {
      return res.status(400).json({ error: `Only ${product.stock} units available.` });
    }

    await db.execute('UPDATE cart_items SET qty = ? WHERE id = ?', [newQty, itemId]);
    res.json(await buildCartResponse(cartId));
  } catch (err) {
    next(err);
  }
}

// DELETE /api/cart/items/:itemId
export async function removeItem(req, res, next) {
  try {
    const itemId = parseInt(req.params.itemId);
    const cartId = await getOrCreateCart(req.user.id);

    const [result] = await db.execute(
      'DELETE FROM cart_items WHERE id = ? AND cart_id = ?',
      [itemId, cartId]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Cart item not found.' });

    res.json(await buildCartResponse(cartId));
  } catch (err) {
    next(err);
  }
}

// DELETE /api/cart
export async function clearCart(req, res, next) {
  try {
    const cartId = await getOrCreateCart(req.user.id);
    await db.execute('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    res.json({ message: 'Cart cleared.', items: [], summary: { subtotal: 0, shipping: 0, total: 0, itemCount: 0 } });
  } catch (err) {
    next(err);
  }
}
