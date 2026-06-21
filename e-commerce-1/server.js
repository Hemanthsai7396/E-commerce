import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8000;
const JWT_SECRET = 'ecommerce_mock_secret_key_123456';
const ADMIN_JWT_SECRET = 'admin_secret_key_luxe_9988776';

// Fixed Admin Credentials
const ADMIN_EMAIL = 'admin@gmail.com';
const ADMIN_PASSWORD = '7396414766';

// Track product view counts (in-memory)
const productViews = {};
// Track sales per product
const productSales = {};

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'frontend')));

// In-memory databases
const users = [];
const orders = [];

const products = [
  {
    id: 1,
    name: 'Apex Trail Runner X',
    description: 'Designed for rugged terrain, the Apex Trail Runner X features breathable mesh, high-traction Vibram outsoles, and responsive foam cushioning to make every trail run feel effortless.',
    price: 499900, // ₹4,999.00
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Shoes',
    rating: 4.8,
    reviews: [
      { author: 'Aarav Mehta', rating: 5, text: 'Absolutely phenomenal grip on wet rocks. Very comfortable.', date: '2026-05-12' },
      { author: 'Neha Sen', rating: 4, text: 'Great cushioning, but runs slightly narrow in the toe box.', date: '2026-05-28' }
    ],
    stock: 15,
    colors: ['Crimson Red', 'Stealth Black', 'Electric Blue'],
    sizes: ['7', '8', '9', '10', '11']
  },
  {
    id: 2,
    name: 'Heritage Leather Boots',
    description: 'Handcrafted from premium full-grain leather, these boots only look better with age. Features Goodyear welt construction and a durable rubber lug outsole for lasting traction.',
    price: 799900, // ₹7,999.00
    image: 'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Shoes',
    rating: 4.6,
    reviews: [
      { author: 'Vikram Singh', rating: 5, text: 'True heirloom quality boots. Took a week to break in, but now they fit like a glove.', date: '2026-04-10' }
    ],
    stock: 8,
    colors: ['Chestnut Brown', 'Charcoal Black'],
    sizes: ['8', '9', '10', '11']
  },
  {
    id: 3,
    name: 'Urban Knit Sneakers',
    description: 'Slip into ultimate comfort. The knit upper adapts to your foot shape for a sock-like fit, making it the perfect choice for everyday walking and casual outings.',
    price: 349900, // ₹3,499.00
    image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Shoes',
    rating: 4.4,
    reviews: [
      { author: 'Priya Sharma', rating: 4, text: 'Super lightweight and breathable. Perfect for summer days.', date: '2026-06-02' }
    ],
    stock: 25,
    colors: ['Cloud Gray', 'Sandstone Beige', 'Stealth Black'],
    sizes: ['6', '7', '8', '9', '10']
  },
  {
    id: 4,
    name: 'Waterproof Mountain Hiker',
    description: 'Equipped with a waterproof membrane and padded ankle collar, these hikers keep your feet dry and supported during long backcountry excursions.',
    price: 599900, // ₹5,999.00
    image: 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1539185441755-769473a23570?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Shoes',
    rating: 4.7,
    reviews: [],
    stock: 12,
    colors: ['Forest Green', 'Desert Tan'],
    sizes: ['8', '9', '10', '11']
  },
  {
    id: 5,
    name: 'Organic Cotton Classic Tee',
    description: 'Made from 100% certified organic cotton. Features a relaxed crewneck fit, mid-weight feel, and extra-soft combed finish. Pre-washed to prevent shrinkage.',
    price: 129900, // ₹1,299.00
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Apparel',
    rating: 4.5,
    reviews: [
      { author: 'Rohan Joshi', rating: 5, text: 'Softest t-shirt I own. Color does not fade after washing.', date: '2026-05-20' }
    ],
    stock: 40,
    colors: ['Off-White', 'Classic Black', 'Navy Blue', 'Olive Green'],
    sizes: ['S', 'M', 'L', 'XL']
  },
  {
    id: 6,
    name: 'Slim-Fit Stretch Chinos',
    description: 'Engineered for versatility, these chinos blend classic styling with flexible stretch comfort. Perfect for transitioning from office to evening wear.',
    price: 249900, // ₹2,499.00
    image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Apparel',
    rating: 4.2,
    reviews: [],
    stock: 30,
    colors: ['Khaki', 'Dark Navy', 'Stone Gray'],
    sizes: ['30', '32', '34', '36']
  },
  {
    id: 7,
    name: 'Heavyweight Fleece Hoodie',
    description: 'Constructed with a dense 400gsm French Terry fleece. Includes a double-lined hood, ribbed side panels, and flatlock seams for ultimate durability.',
    price: 399900, // ₹3,999.00
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Apparel',
    rating: 4.9,
    reviews: [
      { author: 'Meera Nair', rating: 5, text: 'Insanely thick and warm. Feels like a premium luxury brand hoodie.', date: '2026-03-15' }
    ],
    stock: 18,
    colors: ['Heather Gray', 'Pitch Black', 'Forest Green'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL']
  },
  {
    id: 8,
    name: 'Water-Resistant Windbreaker',
    description: 'A lightweight ripstop layer that packs down into its own pocket. Featuring adjustable hood draws and water-resistant finish to protect you on stormy commutes.',
    price: 459900, // ₹4,599.00
    image: 'https://images.unsplash.com/photo-1544441892-794166f4c3be?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1544441892-794166f4c3be?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Apparel',
    rating: 4.3,
    reviews: [],
    stock: 22,
    colors: ['Mustard Yellow', 'Deep Sea Teal', 'Charcoal'],
    sizes: ['S', 'M', 'L', 'XL']
  },
  {
    id: 9,
    name: 'Minimalist Leather Wallet',
    description: 'Ditch the bulk. Featuring RFID-blocking tech, top-grain leather, and card-slot access for up to 8 cards plus folded cash.',
    price: 189900, // ₹1,899.00
    image: 'https://images.unsplash.com/photo-1627124765138-b6b777583f70?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1627124765138-b6b777583f70?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Accessories',
    rating: 4.6,
    reviews: [
      { author: 'Karan Patel', rating: 4, text: 'Holds my 6 essential cards nicely. Extremely thin profile.', date: '2026-05-10' }
    ],
    stock: 50,
    colors: ['Cognac Brown', 'Matte Black', 'Navy Saffiano'],
    sizes: ['One Size']
  },
  {
    id: 10,
    name: 'All-Day Canvas Backpack',
    description: 'Features a padded 15-inch laptop compartment, dual water bottle pockets, and heavy-duty water-resistant canvas fabric to guard your tech items during transit.',
    price: 299900, // ₹2,999.00
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1547949003-9792a18a2601?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Accessories',
    rating: 4.7,
    reviews: [
      { author: 'Anjali Verma', rating: 5, text: 'Beautiful design. Plenty of interior pockets and compartments. Highly recommend.', date: '2026-06-01' }
    ],
    stock: 14,
    colors: ['Olive Drab', 'Classic Black', 'Heritage Tan'],
    sizes: ['One Size']
  },
  {
    id: 11,
    name: 'Classic Aviator Sunglasses',
    description: 'Gold-rimmed iconic design featuring polarized UV400 protective lenses, self-adjusting nose pads, and lightweight metal frames.',
    price: 219900, // ₹2,199.00
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Accessories',
    rating: 4.4,
    reviews: [],
    stock: 35,
    colors: ['Gold/Green G15', 'Silver/Mirror Dark'],
    sizes: ['One Size']
  },
  {
    id: 12,
    name: 'Chronograph Sport Watch',
    description: 'Meticulously crafted stainless steel housing, scratch-resistant sapphire window, and water-resistance up to 100m. Built for performance and everyday style.',
    price: 899900, // ₹8,999.00
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=600&auto=format&fit=crop&q=80'
    ],
    category: 'Accessories',
    rating: 4.9,
    reviews: [
      { author: 'Aditya Rao', rating: 5, text: 'Stunning watch, weight is solid, dial shines beautifully in sun.', date: '2026-05-15' }
    ],
    stock: 5,
    colors: ['Silver Chrome', 'Stealth Gold'],
    sizes: ['One Size']
  }
];

// Auth Helpers
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: Bearer token

  if (!token) return res.status(401).json({ error: 'Access token missing' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(401).json({ error: 'Token expired or invalid' });
    req.user = user;
    next();
  });
}

// ----------------------------------------------------
// PRODUCT ENDPOINTS
// ----------------------------------------------------

// GET /api/products/
app.get('/api/products/', (req, res) => {
  let { category, search, sort, page = 1, limit = 6 } = req.query;
  page = parseInt(page);
  limit = parseInt(limit);

  let filtered = [...products];

  // Search filter
  if (search) {
    const term = search.toLowerCase();
    filtered = filtered.filter(p => 
      p.name.toLowerCase().includes(term) || 
      p.description.toLowerCase().includes(term)
    );
  }

  // Category filter
  if (category && category !== 'All') {
    filtered = filtered.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }

  // Sorting
  if (sort === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sort === 'rating') {
    filtered.sort((a, b) => b.rating - a.rating);
  }

  // Pagination
  const totalCount = filtered.length;
  const startIndex = (page - 1) * limit;
  const paginated = filtered.slice(startIndex, startIndex + limit);

  res.json({
    results: paginated,
    pagination: {
      total: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit)
    }
  });
});

// GET /api/products/:id
app.get('/api/products/:id/', (req, res) => {
  const id = parseInt(req.params.id);
  const product = products.find(p => p.id === id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  
  // Attach related products (same category, excluding current)
  const related = products
    .filter(p => p.category === product.category && p.id !== id)
    .slice(0, 3);

  res.json({ ...product, related });
});

// ----------------------------------------------------
// AUTH ENDPOINTS
// ----------------------------------------------------

// POST /api/auth/register/
app.post('/api/auth/register/', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'User with this email already exists' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = { id: users.length + 1, name, email, password: hashedPassword };
    users.push(newUser);

    const token = jwt.sign({ id: newUser.id, name: newUser.name, email: newUser.email }, JWT_SECRET, { expiresIn: '24h' });
    res.status(201).json({
      token,
      user: { id: newUser.id, name: newUser.name, email: newUser.email }
    });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login/
app.post('/api/auth/login/', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  try {
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// ----------------------------------------------------
// ORDERS ENDPOINTS (Requires Auth)
// ----------------------------------------------------

// POST /api/orders/
app.post('/api/orders/', authenticateToken, (req, res) => {
  const { items, shippingAddress, paymentMethod } = req.body;
  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  const orderTotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  const newOrder = {
    id: `ORD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 100)}`,
    userId: req.user.id,
    userEmail: req.user.email,
    userName: req.user.name,
    items,
    total: orderTotal,
    shippingAddress,
    paymentMethod,
    status: 'Processing',
    date: new Date().toISOString().split('T')[0]
  };

  orders.push(newOrder);
  res.status(201).json(newOrder);
});

// GET /api/orders/
app.get('/api/orders/', authenticateToken, (req, res) => {
  const userOrders = orders.filter(o => o.userId === req.user.id);
  // Sort by newest order first
  userOrders.sort((a, b) => b.id.localeCompare(a.id));
  res.json(userOrders);
});

// ----------------------------------------------------
// ADMIN AUTH MIDDLEWARE
// ----------------------------------------------------

function authenticateAdmin(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Admin access token missing' });
  jwt.verify(token, ADMIN_JWT_SECRET, (err, admin) => {
    if (err) return res.status(401).json({ error: 'Admin token expired or invalid' });
    req.admin = admin;
    next();
  });
}

// ----------------------------------------------------
// ADMIN ENDPOINTS
// ----------------------------------------------------

// POST /api/admin/login
app.post('/api/admin/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  if (email.toLowerCase() !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Invalid admin credentials' });
  }
  const token = jwt.sign(
    { role: 'admin', email: ADMIN_EMAIL },
    ADMIN_JWT_SECRET,
    { expiresIn: '8h' }
  );
  res.json({ token, admin: { email: ADMIN_EMAIL, name: 'Admin' } });
});

// GET /api/admin/analytics
app.get('/api/admin/analytics', authenticateAdmin, (req, res) => {
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const todayStr = new Date().toISOString().split('T')[0];
  const ordersToday = orders.filter(o => o.date === todayStr).length;

  // Orders per day (last 7 days)
  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const dayOrders = orders.filter(o => o.date === dateStr);
    last7.push({
      date: dateStr,
      orders: dayOrders.length,
      revenue: dayOrders.reduce((s, o) => s + o.total, 0)
    });
  }

  // Revenue by category
  const revenueByCategory = {};
  orders.forEach(order => {
    order.items.forEach(item => {
      const cat = item.category || 'Other';
      revenueByCategory[cat] = (revenueByCategory[cat] || 0) + item.price * item.qty;
    });
  });

  // Top products by sales
  const salesMap = {};
  orders.forEach(order => {
    order.items.forEach(item => {
      salesMap[item.id] = salesMap[item.id] || { id: item.id, name: item.name, image: item.image, qty: 0, revenue: 0 };
      salesMap[item.id].qty += item.qty;
      salesMap[item.id].revenue += item.price * item.qty;
    });
  });
  const topProducts = Object.values(salesMap)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  res.json({
    totalRevenue,
    totalOrders: orders.length,
    ordersToday,
    totalProducts: products.length,
    totalCustomers: users.length,
    last7Days: last7,
    revenueByCategory,
    topProducts
  });
});

// GET /api/admin/products
app.get('/api/admin/products', authenticateAdmin, (req, res) => {
  const productsWithStats = products.map(p => ({
    ...p,
    views: productViews[p.id] || 0,
    sales: productSales[p.id] || 0
  }));
  res.json(productsWithStats);
});

// POST /api/admin/products
app.post('/api/admin/products', authenticateAdmin, (req, res) => {
  const { name, description, price, category, stock, colors, sizes, image, images } = req.body;
  if (!name || !price || !category) {
    return res.status(400).json({ error: 'name, price, and category are required' });
  }
  const newProduct = {
    id: products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1,
    name,
    description: description || '',
    price: parseInt(price),
    category,
    stock: parseInt(stock) || 0,
    colors: colors || [],
    sizes: sizes || [],
    image: image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
    images: images || (image ? [image] : []),
    rating: 0,
    reviews: []
  };
  products.push(newProduct);
  res.status(201).json(newProduct);
});

// PUT /api/admin/products/:id
app.put('/api/admin/products/:id', authenticateAdmin, (req, res) => {
  const id = parseInt(req.params.id);
  const idx = products.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  const { name, description, price, category, stock, colors, sizes, image, images } = req.body;
  if (name !== undefined) products[idx].name = name;
  if (description !== undefined) products[idx].description = description;
  if (price !== undefined) products[idx].price = parseInt(price);
  if (category !== undefined) products[idx].category = category;
  if (stock !== undefined) products[idx].stock = parseInt(stock);
  if (colors !== undefined) products[idx].colors = colors;
  if (sizes !== undefined) products[idx].sizes = sizes;
  if (image !== undefined) products[idx].image = image;
  if (images !== undefined) products[idx].images = images;
  res.json(products[idx]);
});

// DELETE /api/admin/products/:id
app.delete('/api/admin/products/:id', authenticateAdmin, (req, res) => {
  const id = parseInt(req.params.id);
  const idx = products.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  products.splice(idx, 1);
  res.json({ success: true });
});

// GET /api/admin/orders
app.get('/api/admin/orders', authenticateAdmin, (req, res) => {
  const sorted = [...orders].sort((a, b) => b.id.localeCompare(a.id));
  res.json(sorted);
});

// PATCH /api/admin/orders/:id/status
app.patch('/api/admin/orders/:id/status', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const validStatuses = ['Processing', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value' });
  }
  const order = orders.find(o => o.id === id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  order.status = status;
  res.json(order);
});

// GET /api/admin/customers
app.get('/api/admin/customers', authenticateAdmin, (req, res) => {
  const customers = users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    orderCount: orders.filter(o => o.userId === u.id).length,
    totalSpent: orders.filter(o => o.userId === u.id).reduce((s, o) => s + o.total, 0)
  }));
  res.json(customers);
});

// Track product views (called from product page)
app.post('/api/products/:id/view', (req, res) => {
  const id = parseInt(req.params.id);
  productViews[id] = (productViews[id] || 0) + 1;
  res.json({ views: productViews[id] });
});

// Catch-all route to serve index.html for undefined frontend routes
app.get('*', (req, res) => {
  // Don't serve index.html for /admin routes - let the folder serve its own index
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`Mock server is running at http://localhost:${PORT}`);
});
