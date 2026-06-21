// routes/products.js
import { Router } from 'express';
import {
  listProducts, getProduct, trackView, listCategories,
  adminListProducts, createProduct, updateProduct, deleteProduct, uploadProductImages,
} from '../controllers/productController.js';
import { authenticateAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

// Public
router.get('/',           listProducts);
router.get('/categories', listCategories);
router.get('/:id',        getProduct);
router.post('/:id/view',  trackView);

// Admin CRUD
router.get('/admin/all',              authenticateAdmin, adminListProducts);
router.post('/admin/products',        authenticateAdmin, upload.array('images', 6), createProduct);
router.put('/admin/products/:id',     authenticateAdmin, upload.single('image'), updateProduct);
router.delete('/admin/products/:id',  authenticateAdmin, deleteProduct);
router.post('/admin/products/:id/images', authenticateAdmin, upload.array('images', 6), uploadProductImages);

export default router;
