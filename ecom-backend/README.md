# 🛍️ ShopLuxe — Express.js + MySQL Backend

Full-featured e-commerce backend with Auth, Products, Cart, Orders and Email notifications.

---

## 📁 Project Structure

```
ecom-backend/
├── server.js                 ← Entry point (Express app)
├── .env.example              ← Copy → .env and fill values
├── package.json
│
├── config/
│   ├── db.js                 ← MySQL connection pool
│   └── schema.sql            ← Database schema (run once)
│
├── middleware/
│   ├── auth.js               ← JWT guard (customer + admin)
│   ├── errorHandler.js       ← Global error handler + validator
│   └── upload.js             ← Multer image upload config
│
├── controllers/
│   ├── authController.js     ← Register, Login, JWT
│   ├── productController.js  ← Products CRUD + search/filter
│   ├── cartController.js     ← Cart operations + price calc
│   └── orderController.js    ← Orders, status updates, emails
│
├── routes/
│   ├── auth.js
│   ├── products.js
│   ├── cart.js
│   ├── orders.js
│   └── admin.js
│
├── utils/
│   └── mailer.js             ← Nodemailer email templates
│
├── uploads/                  ← Uploaded product images (auto-created)
└── frontend-api.js           ← Drop into frontend/js/api.js
```

---

## ⚡ Quick Start

### 1 · Prerequisites
- Node.js 18+
- MySQL 8.x running locally (or remote)

### 2 · Clone & install
```bash
cd ecom-backend
npm install
```

### 3 · Set up the database
```bash
# Create DB and all tables
mysql -u root -p < config/schema.sql
```

### 4 · Configure environment
```bash
cp .env.example .env
# Edit .env with your MySQL credentials, JWT secrets, email SMTP
```

### 5 · Start the server
```bash
# Production
npm start

# Development (auto-reload)
npm run dev
```

Server runs at **http://localhost:8000**

---

## 🔑 API Reference

### Auth  `/api/auth`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | Public | Register new user |
| POST | `/login` | Public | Login, receive JWT |
| GET  | `/me` | Bearer | Get logged-in user |

**Register body:**
```json
{ "name": "Ravi Kumar", "email": "ravi@example.com", "password": "secure123" }
```
**Login body:**
```json
{ "email": "ravi@example.com", "password": "secure123" }
```
**Response:**
```json
{ "token": "eyJ...", "user": { "id": 1, "name": "Ravi Kumar", "email": "...", "role": "customer" } }
```

---

### Products  `/api/products`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List with filters |
| GET | `/:id` | Public | Product detail |
| GET | `/categories` | Public | All categories |
| POST | `/:id/view` | Public | Increment view count |

**Query params for `GET /`:**
```
?category=Shoes&search=nike&sort=price-asc&page=1&limit=6&tag=new
```
Sort options: `price-asc`, `price-desc`, `rating`, `popular`

---

### Cart  `/api/cart`  🔒 JWT required

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Get cart with totals |
| POST | `/items` | Add item |
| PATCH | `/items/:itemId` | Update quantity |
| DELETE | `/items/:itemId` | Remove item |
| DELETE | `/` | Clear cart |

**Add item body:**
```json
{ "product_id": 3, "qty": 1, "color": "Black", "size": "42" }
```

**Cart response includes:**
```json
{
  "items": [...],
  "summary": {
    "subtotal": 299900,
    "shipping": 9900,
    "total": 309800,
    "itemCount": 2
  }
}
```
> All prices are in **paise** (divide by 100 for ₹). Free shipping above ₹999.

---

### Orders  `/api/orders`  🔒 JWT required

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/` | Place order (clears cart) |
| GET | `/` | Order history |
| GET | `/:id` | Single order detail |
| POST | `/:id/cancel` | Cancel (Processing only) |

**Place order body:**
```json
{
  "shippingAddress": {
    "name": "Ravi Kumar",
    "address": "42 MG Road",
    "city": "Hyderabad",
    "state": "Telangana",
    "zip": "500001",
    "phone": "9876543210"
  },
  "paymentMethod": "Cash on Delivery"
}
```

---

### Admin  `/api/admin`  🔐 Admin JWT

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/login` | Admin login |
| GET  | `/dashboard` | Stats summary |
| GET  | `/products/admin/all` | All products |
| POST | `/products/admin/products` | Create product (multipart) |
| PUT  | `/products/admin/products/:id` | Update product |
| DELETE | `/products/admin/products/:id` | Soft-delete product |
| GET  | `/orders/admin/all` | All orders |
| PATCH | `/orders/admin/:id/status` | Update order status |

---

## 🖼️ Image Upload

Products accept images via `multipart/form-data`:
- Field name: `images` (multiple) or `image` (single)
- Allowed types: `jpg`, `png`, `webp`, `gif`
- Max size: 5 MB per file (configurable in `.env`)
- Served at: `http://localhost:8000/uploads/<filename>`

---

## 📧 Email Notifications

Emails are sent automatically:
- **Order placed** → confirmation with item table
- **Status changed** (admin) → status badge email

Configure in `.env`:
```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=you@gmail.com
EMAIL_PASS=your_app_password      # Gmail App Password (not account password)
EMAIL_FROM=no-reply@shopluxe.com
```

> To get a Gmail App Password: Google Account → Security → 2-Step Verification → App Passwords

---

## 🔗 Frontend Integration

1. Copy `frontend-api.js` → your frontend as `js/api.js`
2. Import in your HTML:
   ```html
   <script type="module" src="js/api.js"></script>
   ```
3. Or use the global `window.ShopAPI` object for non-module scripts.

**Usage examples:**
```javascript
// Login
const { token, user } = await ShopAPI.AuthAPI.login('ravi@example.com', 'pass123');

// List products
const { results, pagination } = await ShopAPI.ProductAPI.list({
  category: 'Shoes', sort: 'price-asc', page: 1
});

// Add to cart
const cart = await ShopAPI.CartAPI.add(productId, 1, 'Black', '42');
console.log(ShopAPI.formatPrice(cart.summary.total));   // ₹3,098.00

// Place order
const order = await ShopAPI.OrderAPI.place({
  address: '42 MG Road', city: 'Hyderabad', zip: '500001'
});
```

---

## 🐛 Common Errors & Fixes

| Error | Cause | Fix |
|-------|-------|-----|
| `MySQL connection failed` | Wrong DB credentials | Check `.env` DB_* values |
| `ER_NO_SUCH_TABLE` | Schema not imported | Run `mysql < config/schema.sql` |
| `Token expired` | JWT expired | Re-login to get a new token |
| `CORS blocked for origin` | Origin not whitelisted | Add your frontend URL to `FRONTEND_URL` in `.env` |
| `Only image files allowed` | Wrong file type in upload | Use jpg/png/webp |
| `Network error — is the server running?` | Backend down | Run `npm start` |
| `Too many auth requests` | Rate limiter triggered | Wait 15 minutes |

---

## 🔒 Security Features

- Passwords hashed with **bcrypt** (12 salt rounds)
- JWTs signed with separate secrets for users and admins
- Rate limiting on auth endpoints (20 req / 15 min)
- Input validation on all POST endpoints via `express-validator`
- SQL injection protection via **parameterised queries** (mysql2)
- File type + MIME validation on uploads
- Soft-delete for products (data never permanently lost)
- Stock validation before order placement
