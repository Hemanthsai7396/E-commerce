-- ================================================================
-- E-Commerce MySQL Schema
-- Run this once to initialise the database:
--   mysql -u root -p < config/schema.sql
-- ================================================================

CREATE DATABASE IF NOT EXISTS ecommerce_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ecommerce_db;

-- ─── Users ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120)         NOT NULL,
  email         VARCHAR(255)         NOT NULL UNIQUE,
  password_hash VARCHAR(255)         NOT NULL,
  role          ENUM('customer','admin') DEFAULT 'customer',
  is_active     TINYINT(1)           DEFAULT 1,
  created_at    DATETIME             DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME             DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)
);

-- ─── Categories ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL UNIQUE,
  slug       VARCHAR(120) NOT NULL UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO categories (name, slug) VALUES
  ('Shoes',       'shoes'),
  ('Apparel',     'apparel'),
  ('Accessories', 'accessories');

-- ─── Products ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(255)      NOT NULL,
  description  TEXT,
  price        INT               NOT NULL COMMENT 'Price in paise (₹ × 100)',
  category_id  INT,
  stock        INT               DEFAULT 0,
  rating       DECIMAL(3,2)      DEFAULT 0.00,
  image        VARCHAR(512),
  views        INT               DEFAULT 0,
  is_active    TINYINT(1)        DEFAULT 1,
  created_at   DATETIME          DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME          DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  FULLTEXT idx_ft_product (name, description)
);

-- ─── Product Images ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS product_images (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT          NOT NULL,
  url        VARCHAR(512) NOT NULL,
  sort_order INT          DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ─── Product Tags ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tags (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS product_tags (
  product_id INT NOT NULL,
  tag_id     INT NOT NULL,
  PRIMARY KEY (product_id, tag_id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id)     REFERENCES tags(id)     ON DELETE CASCADE
);

-- ─── Product Variants (colors / sizes) ───────────────────────────
CREATE TABLE IF NOT EXISTS product_variants (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT         NOT NULL,
  type       ENUM('color','size') NOT NULL,
  value      VARCHAR(80) NOT NULL,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ─── Product Reviews ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT          NOT NULL,
  user_id    INT,
  author     VARCHAR(120) NOT NULL,
  rating     TINYINT      NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body       TEXT,
  created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE SET NULL
);

-- ─── Cart Sessions ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS carts (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNIQUE NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS cart_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  cart_id    INT NOT NULL,
  product_id INT NOT NULL,
  qty        INT NOT NULL DEFAULT 1 CHECK (qty > 0),
  color      VARCHAR(80),
  size       VARCHAR(20),
  added_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cart_product_variant (cart_id, product_id, color, size),
  FOREIGN KEY (cart_id)    REFERENCES carts(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ─── Orders ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id              VARCHAR(30)  PRIMARY KEY,
  user_id         INT          NOT NULL,
  total           INT          NOT NULL COMMENT 'Total in paise',
  status          ENUM('Processing','Confirmed','Shipped','Out for Delivery','Delivered','Cancelled')
                  DEFAULT 'Processing',
  payment_method  VARCHAR(60),
  -- Shipping address (denormalised for immutability)
  ship_name       VARCHAR(120),
  ship_address    VARCHAR(255),
  ship_city       VARCHAR(80),
  ship_state      VARCHAR(80),
  ship_zip        VARCHAR(20),
  ship_country    VARCHAR(80) DEFAULT 'India',
  ship_phone      VARCHAR(20),
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_created (created_at)
);

CREATE TABLE IF NOT EXISTS order_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   VARCHAR(30) NOT NULL,
  product_id INT,
  name       VARCHAR(255) NOT NULL COMMENT 'Snapshot of product name',
  image      VARCHAR(512),
  category   VARCHAR(100),
  price      INT         NOT NULL COMMENT 'Unit price in paise at time of order',
  qty        INT         NOT NULL DEFAULT 1,
  color      VARCHAR(80),
  size       VARCHAR(20),
  FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- ─── Order Status History ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_status_history (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   VARCHAR(30) NOT NULL,
  status     VARCHAR(60) NOT NULL,
  note       VARCHAR(255),
  changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);
