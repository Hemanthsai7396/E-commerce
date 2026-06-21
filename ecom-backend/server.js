// server.js — Main Express application entry point
import 'dotenv/config';
import express       from 'express';
import cors          from 'cors';
import path          from 'path';
import { fileURLToPath } from 'url';
import rateLimit     from 'express-rate-limit';

import authRoutes    from './routes/auth.js';
import productRoutes from './routes/products.js';
import cartRoutes    from './routes/cart.js';
import orderRoutes   from './routes/orders.js';
import adminRoutes   from './routes/admin.js';
import { errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const app  = express();
const PORT = process.env.PORT || 8000;

// ─── CORS ─────────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:8000',
  'http://localhost:3000',
  'http://127.0.0.1:8000',
  'http://127.0.0.1:5500',
];

app.use(cors({
  origin: (origin, cb) => {
    // Allow Postman / curl (no origin) + our known origins
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS blocked for origin: ${origin}`));
  },
  methods:          ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders:   ['Content-Type','Authorization'],
  credentials:      true,
  optionsSuccessStatus: 204,
}));

// ─── Body parsers ─────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Serve static files (frontend + uploads) ──────────────────────
app.use(express.static(path.join(__dirname, '..', 'e-commerce')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Rate limiting ────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 min
  max: 20,
  message: { error: 'Too many auth requests — please try again in 15 minutes.' },
});
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  message: { error: 'Too many requests — please slow down.' },
});

app.use('/api/auth',     authLimiter);
app.use('/api/admin/login', authLimiter);
app.use('/api',          apiLimiter);

// ─── API Routes ───────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart',     cartRoutes);
app.use('/api/orders',   orderRoutes);
app.use('/api/admin',    adminRoutes);

// ─── Health check ─────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── SPA fallback — serve frontend for all non-API routes ─────────
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found.' });
  }
  res.sendFile(path.join(__dirname, '..', 'e-commerce', 'index.html'));
});

// ─── Global error handler (must be last) ──────────────────────────
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀  Server running at http://localhost:${PORT}`);
  console.log(`📁  API base:        http://localhost:${PORT}/api`);
  console.log(`🔑  Admin login:     POST /api/admin/login`);
  console.log(`📖  Schema file:     config/schema.sql\n`);
});

export default app;
