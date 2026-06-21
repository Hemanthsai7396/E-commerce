// middleware/auth.js — JWT guard middleware
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

const JWT_SECRET       = process.env.JWT_SECRET;
const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET;

/** Protect customer routes — requires valid Bearer JWT */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token missing' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      const msg = err.name === 'TokenExpiredError'
        ? 'Token expired — please log in again'
        : 'Invalid token';
      return res.status(401).json({ error: msg });
    }
    req.user = decoded;   // { id, name, email, role }
    next();
  });
}

/** Protect admin routes — requires valid admin Bearer JWT */
export function authenticateAdmin(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Admin access token missing' });
  }

  jwt.verify(token, ADMIN_JWT_SECRET, (err, decoded) => {
    if (err) {
      const msg = err.name === 'TokenExpiredError'
        ? 'Admin session expired'
        : 'Admin token invalid';
      return res.status(401).json({ error: msg });
    }
    if (decoded.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: admin access only' });
    }
    req.admin = decoded;
    next();
  });
}

/** Optional auth — attaches user if token present, never blocks */
export function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return next();

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (!err) req.user = decoded;
    next();
  });
}
