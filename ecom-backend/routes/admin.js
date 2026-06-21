// routes/admin.js — Admin auth + dashboard stats
import { Router } from 'express';
import { adminLogin } from '../controllers/authController.js';
import { authenticateAdmin } from '../middleware/auth.js';
import db from '../config/db.js';

const router = Router();

router.post('/login', adminLogin);

// GET /api/admin/dashboard — quick stats
router.get('/dashboard', authenticateAdmin, async (req, res, next) => {
  try {
    const [[{ totalOrders }]]   = await db.execute('SELECT COUNT(*) AS totalOrders FROM orders');
    const [[{ totalRevenue }]]  = await db.execute("SELECT COALESCE(SUM(total),0) AS totalRevenue FROM orders WHERE status <> 'Cancelled'");
    const [[{ totalProducts }]] = await db.execute('SELECT COUNT(*) AS totalProducts FROM products WHERE is_active=1');
    const [[{ totalUsers }]]    = await db.execute("SELECT COUNT(*) AS totalUsers FROM users WHERE role='customer'");
    const [recentOrders]        = await db.execute(
      `SELECT o.id, o.total, o.status, o.created_at, u.name AS user_name
       FROM orders o JOIN users u ON u.id=o.user_id
       ORDER BY o.created_at DESC LIMIT 5`
    );
    res.json({ totalOrders, totalRevenue, totalProducts, totalUsers, recentOrders });
  } catch (err) {
    next(err);
  }
});

export default router;
