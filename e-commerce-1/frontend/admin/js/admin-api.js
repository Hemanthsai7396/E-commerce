/**
 * admin-api.js — All admin fetch() calls
 */
import { getAdminToken, clearAdminAuth } from './admin-auth.js';

const BASE = 'http://localhost:8000/api';

function adminHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getAdminToken()}`
  };
}

async function handleResponse(res) {
  if (res.status === 401) {
    clearAdminAuth();
    window.location.href = '/admin/login.html';
    throw new Error('Session expired');
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Auth
export async function adminLogin(email, password) {
  const res = await fetch(`${BASE}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  return handleResponse(res);
}

// Analytics
export async function getAnalytics() {
  const res = await fetch(`${BASE}/admin/analytics`, { headers: adminHeaders() });
  return handleResponse(res);
}

// Products
export async function adminGetProducts() {
  const res = await fetch(`${BASE}/admin/products`, { headers: adminHeaders() });
  return handleResponse(res);
}

export async function adminAddProduct(data) {
  const res = await fetch(`${BASE}/admin/products`, {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}

export async function adminUpdateProduct(id, data) {
  const res = await fetch(`${BASE}/admin/products/${id}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}

export async function adminDeleteProduct(id) {
  const res = await fetch(`${BASE}/admin/products/${id}`, {
    method: 'DELETE',
    headers: adminHeaders()
  });
  return handleResponse(res);
}

// Orders
export async function adminGetOrders() {
  const res = await fetch(`${BASE}/admin/orders`, { headers: adminHeaders() });
  return handleResponse(res);
}

export async function adminUpdateOrderStatus(id, status) {
  const res = await fetch(`${BASE}/admin/orders/${id}/status`, {
    method: 'PATCH',
    headers: adminHeaders(),
    body: JSON.stringify({ status })
  });
  return handleResponse(res);
}

// Customers
export async function adminGetCustomers() {
  const res = await fetch(`${BASE}/admin/customers`, { headers: adminHeaders() });
  return handleResponse(res);
}
