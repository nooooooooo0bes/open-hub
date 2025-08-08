const jwt = require('jsonwebtoken');
const { getDatabase } = require('../database/init');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

function authenticateSocket(socket, next) {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error('Authentication error'));
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return next(new Error('Authentication error'));
    }
    socket.userId = decoded.userId;
    socket.username = decoded.username;
    next();
  });
}

function generateToken(user) {
  return jwt.sign(
    { 
      userId: user.id, 
      username: user.username, 
      email: user.email 
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { userId: user.id },
    JWT_SECRET + 'refresh',
    { expiresIn: '30d' }
  );
}

async function getUserFromToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT u.*, un.name as university_name, un.domain as university_domain 
         FROM users u 
         LEFT JOIN universities un ON u.university_id = un.id 
         WHERE u.id = ?`,
        [decoded.userId],
        (err, user) => {
          if (err) reject(err);
          else resolve(user);
        }
      );
    });
  } catch (error) {
    throw new Error('Invalid token');
  }
}

module.exports = {
  authenticateToken,
  authenticateSocket,
  generateToken,
  generateRefreshToken,
  getUserFromToken
};