const jwt = require('jsonwebtoken');
const { requireEnv } = require('../config/env');

function requireAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ error: { message: 'Missing or invalid Authorization header' } });
    }

    const JWT_SECRET = requireEnv('JWT_SECRET');
    const payload = jwt.verify(token, JWT_SECRET);

    if (!payload || payload.role !== 'admin') {
      return res.status(403).json({ error: { message: 'Forbidden' } });
    }

    req.admin = {
      adminId: payload.adminId,
      role: payload.role,
    };

    return next();
  } catch (err) {
    return res.status(401).json({ error: { message: 'Invalid or expired token' } });
  }
}

module.exports = { requireAdmin };

