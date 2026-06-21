// routes/orders.js
import { Router } from 'express';
import {
  placeOrder, getOrderHistory, getOrder, cancelOrder,
  adminListOrders, adminUpdateStatus,
} from '../controllers/orderController.js';
import { authenticateToken, authenticateAdmin } from '../middleware/auth.js';

const router = Router();

// Customer routes
router.post('/',           authenticateToken, placeOrder);
router.get('/',            authenticateToken, getOrderHistory);
router.get('/:id',         authenticateToken, getOrder);
router.post('/:id/cancel', authenticateToken, cancelOrder);

// Admin routes
router.get('/admin/all',              authenticateAdmin, adminListOrders);
router.patch('/admin/:id/status',     authenticateAdmin, adminUpdateStatus);

export default router;
