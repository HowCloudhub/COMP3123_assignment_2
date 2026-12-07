const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  const header = req.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ status: false, message: 'Please log in to continue.' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ status: false, message: 'Your session is invalid or expired. Please log in again.' });
  }
}

module.exports = authenticateToken;
