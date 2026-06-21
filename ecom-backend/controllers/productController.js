// controllers/productController.js — List/filter/search, detail, CRUD, image upload
import db from '../config/db.js';
import path from 'path';

// ─── Helpers ─────────────────────────────────────────────────────

/** Attach images, variants and tags to a product row */
async function hydrate(product) {
  const [[images], [variants], [tags]] = await Promise.all([
    db.execute('SELECT url FROM product_images WHERE product_id = ? ORDER BY sort_order', [product.id]),
    db.execute('SELECT type, value FROM product_variants WHERE product_id = ?', [product.id]),
    db.execute(
      'SELECT t.name FROM tags t JOIN product_tags pt ON pt.tag_id = t.id WHERE pt.product_id = ?',
      [product.id]
    ),
  ]);

  product.images  = images.map(r => r.url);
  product.colors  = variants.filter(v => v.type === 'color').map(v => v.value);
  product.sizes   = variants.filter(v => v.type === 'size').map(v => v.value);
  product.tags    = tags.map(t => t.name);
  return product;
}

// ─── GET /api/products ───────────────────────────────────────────
export async function listProducts(req, res, next) {
  try {
    let { category, search, sort, page = 1, limit = 6, tag } = req.query;
    page  = Math.max(1, parseInt(page)  || 1);
    limit = Math.min(50, parseInt(limit) || 6);
    const offset = (page - 1) * limit;

    let where  = ['p.is_active = 1'];
    let params = [];

    if (search) {
      where.push('MATCH(p.name, p.description) AGAINST(? IN BOOLEAN MODE)');
      params.push(`+${search.trim().split(' ').join('* +')}*`);
    }

    if (category && category.toLowerCase() !== 'all') {
      where.push('c.name = ?');
      params.push(category);
    }

    if (tag) {
      where.push('EXISTS (SELECT 1 FROM product_tags pt JOIN tags t ON pt.tag_id=t.id WHERE pt.product_id=p.id AND t.name=?)');
      params.push(tag);
    }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    let orderBy = 'p.created_at DESC';
    if (sort === 'price-asc')  orderBy = 'p.price ASC';
    if (sort === 'price-desc') orderBy = 'p.price DESC';
    if (sort === 'rating')     orderBy = 'p.rating DESC';
    if (sort === 'popular')    orderBy = 'p.views DESC';

    const countSql = `
      SELECT COUNT(*) AS total
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      ${whereClause}`;

    const dataSql = `
      SELECT p.id, p.name, p.description, p.price, p.stock, p.rating, p.image, p.views,
             c.name AS category
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      ${whereClause}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?`;

    const [[{ total }]] = await db.execute(countSql, params);
    const [rows]        = await db.execute(dataSql, [...params, limit, offset]);

    res.json({
      results: rows,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/products/:id ───────────────────────────────────────
export async function getProduct(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const [[product]] = await db.execute(
      `SELECT p.id, p.name, p.description, p.price, p.stock, p.rating, p.image, p.views,
              c.name AS category
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ? AND p.is_active = 1`,
      [id]
    );

    if (!product) return res.status(404).json({ error: 'Product not found.' });

    // Increment view counter
    await db.execute('UPDATE products SET views = views + 1 WHERE id = ?', [id]);

    // Hydrate full product
    await hydrate(product);

    // Reviews
    const [reviews] = await db.execute(
      `SELECT r.author, r.rating, r.body AS text, DATE_FORMAT(r.created_at,'%Y-%m-%d') AS date
       FROM reviews r WHERE r.product_id = ? ORDER BY r.created_at DESC`,
      [id]
    );
    product.reviews = reviews;

    // Related (same category, different id)
    const [related] = await db.execute(
      `SELECT p.id, p.name, p.price, p.rating, p.image, c.name AS category
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE c.name = ? AND p.id <> ? AND p.is_active = 1
       ORDER BY RAND() LIMIT 3`,
      [product.category, id]
    );
    product.related = related;

    res.json(product);
  } catch (err) {
    next(err);
  }
}

// ─── POST /api/products/:id/view (track view) ────────────────────
export async function trackView(req, res, next) {
  try {
    await db.execute('UPDATE products SET views = views + 1 WHERE id = ?', [req.params.id]);
    const [[row]] = await db.execute('SELECT views FROM products WHERE id = ?', [req.params.id]);
    res.json({ views: row?.views ?? 0 });
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/categories ─────────────────────────────────────────
export async function listCategories(req, res, next) {
  try {
    const [rows] = await db.execute('SELECT id, name, slug FROM categories ORDER BY name');
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// ─── Admin CRUD ──────────────────────────────────────────────────

export async function adminListProducts(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT p.id, p.name, p.price, p.stock, p.rating, p.views, p.image, p.is_active,
              c.name AS category
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.id DESC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req, res, next) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { name, description, price, category, stock, colors, sizes, tags, image } = req.body;

    // Resolve category id
    const [[cat]] = await conn.execute('SELECT id FROM categories WHERE name = ?', [category]);
    if (!cat) {
      await conn.rollback();
      return res.status(400).json({ error: `Category "${category}" not found.` });
    }

    // Derive primary image path (uploaded file OR URL from body)
    let primaryImage = image || null;
    if (req.files?.length) primaryImage = `/uploads/${req.files[0].filename}`;
    else if (req.file) primaryImage = `/uploads/${req.file.filename}`;

    const [result] = await conn.execute(
      `INSERT INTO products (name, description, price, category_id, stock, image)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, description || '', parseInt(price), cat.id, parseInt(stock) || 0, primaryImage]
    );
    const productId = result.insertId;

    // Extra images
    const allFiles = req.files || (req.file ? [req.file] : []);
    for (let i = 0; i < allFiles.length; i++) {
      const url = `/uploads/${allFiles[i].filename}`;
      await conn.execute(
        'INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)',
        [productId, url, i]
      );
    }
    // URL images from body (JSON array)
    const extraUrls = Array.isArray(req.body.images) ? req.body.images : [];
    for (let i = 0; i < extraUrls.length; i++) {
      await conn.execute(
        'INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)',
        [productId, extraUrls[i], i + allFiles.length]
      );
    }

    // Variants
    const colorList = typeof colors === 'string' ? JSON.parse(colors) : (colors || []);
    const sizeList  = typeof sizes  === 'string' ? JSON.parse(sizes)  : (sizes  || []);
    for (const c of colorList) {
      await conn.execute('INSERT INTO product_variants (product_id, type, value) VALUES (?,?,?)', [productId, 'color', c]);
    }
    for (const s of sizeList) {
      await conn.execute('INSERT INTO product_variants (product_id, type, value) VALUES (?,?,?)', [productId, 'size', s]);
    }

    // Tags
    const tagList = typeof tags === 'string' ? JSON.parse(tags) : (tags || []);
    for (const tagName of tagList) {
      await conn.execute('INSERT IGNORE INTO tags (name) VALUES (?)', [tagName]);
      const [[tag]] = await conn.execute('SELECT id FROM tags WHERE name = ?', [tagName]);
      await conn.execute('INSERT IGNORE INTO product_tags (product_id, tag_id) VALUES (?, ?)', [productId, tag.id]);
    }

    await conn.commit();
    res.status(201).json({ id: productId, message: 'Product created successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

export async function updateProduct(req, res, next) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const id = parseInt(req.params.id);
    const [[existing]] = await conn.execute('SELECT id FROM products WHERE id = ?', [id]);
    if (!existing) {
      await conn.rollback();
      return res.status(404).json({ error: 'Product not found.' });
    }

    const { name, description, price, category, stock, colors, sizes, tags, image, is_active } = req.body;
    const fields = [];
    const vals   = [];

    if (name        !== undefined) { fields.push('name = ?');        vals.push(name); }
    if (description !== undefined) { fields.push('description = ?'); vals.push(description); }
    if (price       !== undefined) { fields.push('price = ?');       vals.push(parseInt(price)); }
    if (stock       !== undefined) { fields.push('stock = ?');       vals.push(parseInt(stock)); }
    if (is_active   !== undefined) { fields.push('is_active = ?');   vals.push(is_active ? 1 : 0); }

    if (category) {
      const [[cat]] = await conn.execute('SELECT id FROM categories WHERE name = ?', [category]);
      if (cat) { fields.push('category_id = ?'); vals.push(cat.id); }
    }

    // Handle uploaded image
    if (req.file) {
      const url = `/uploads/${req.file.filename}`;
      fields.push('image = ?');
      vals.push(url);
      await conn.execute(
        'INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, 0)',
        [id, url]
      );
    } else if (image !== undefined) {
      fields.push('image = ?');
      vals.push(image);
    }

    if (fields.length > 0) {
      await conn.execute(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, [...vals, id]);
    }

    // Refresh variants if provided
    if (colors !== undefined || sizes !== undefined) {
      await conn.execute('DELETE FROM product_variants WHERE product_id = ?', [id]);
      const colorList = typeof colors === 'string' ? JSON.parse(colors) : (colors || []);
      const sizeList  = typeof sizes  === 'string' ? JSON.parse(sizes)  : (sizes  || []);
      for (const c of colorList) await conn.execute('INSERT INTO product_variants (product_id, type, value) VALUES (?,?,?)', [id, 'color', c]);
      for (const s of sizeList)  await conn.execute('INSERT INTO product_variants (product_id, type, value) VALUES (?,?,?)', [id, 'size', s]);
    }

    // Refresh tags if provided
    if (tags !== undefined) {
      await conn.execute('DELETE FROM product_tags WHERE product_id = ?', [id]);
      const tagList = typeof tags === 'string' ? JSON.parse(tags) : (tags || []);
      for (const tagName of tagList) {
        await conn.execute('INSERT IGNORE INTO tags (name) VALUES (?)', [tagName]);
        const [[tag]] = await conn.execute('SELECT id FROM tags WHERE name = ?', [tagName]);
        await conn.execute('INSERT IGNORE INTO product_tags (product_id, tag_id) VALUES (?,?)', [id, tag.id]);
      }
    }

    await conn.commit();
    res.json({ message: 'Product updated.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const [result] = await db.execute('UPDATE products SET is_active = 0 WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Product not found.' });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/products/:id/images — upload extra images for a product
export async function uploadProductImages(req, res, next) {
  try {
    const id    = parseInt(req.params.id);
    const files = req.files || (req.file ? [req.file] : []);
    if (!files.length) return res.status(400).json({ error: 'No files uploaded.' });

    const urls = [];
    for (let i = 0; i < files.length; i++) {
      const url = `/uploads/${files[i].filename}`;
      await db.execute(
        'INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)',
        [id, url, i]
      );
      urls.push(url);
    }
    res.status(201).json({ urls });
  } catch (err) {
    next(err);
  }
}
