/**
 * cart.js — Shopping cart state management using localStorage.
 * Cart items: Array of { id, name, price, qty, image, category }
 */

const CART_KEY = 'cart';

export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

export function addToCart(product) {
  const cart = getCart();
  const existing = cart.find(item => item.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

export function removeFromCart(productId) {
  const cart = getCart().filter(item => item.id !== productId);
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

export function updateQty(productId, qty) {
  const newQty = Math.max(1, qty);
  const cart = getCart().map(item =>
    item.id === productId ? { ...item, qty: newQty } : item
  );
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

export function clearCart() {
  localStorage.removeItem(CART_KEY);
  updateCartBadge();
}

export function getCartTotal() {
  return getCart().reduce((sum, item) => sum + item.price * item.qty, 0);
}

export function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

export function updateCartBadge() {
  const count = getCartCount();
  document.querySelectorAll('.cart-badge').forEach(el => {
    el.textContent = count;
    el.hidden = count === 0;
  });
}
