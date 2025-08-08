const express = require('express');
const { body, validationResult } = require('express-validator');
const { getDatabase } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get user profile
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.params.id;

    const user = await new Promise((resolve, reject) => {
      db.get(
        `SELECT u.id, u.first_name, u.last_name, u.username, u.university_id,
                u.year_of_study, u.major, u.bio, u.profile_picture, u.is_verified,
                u.created_at, un.name as university_name, un.country as university_country
         FROM users u
         LEFT JOIN universities un ON u.university_id = un.id
         WHERE u.id = ? AND u.is_active = 1`,
        [userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get connection status with current user
    let connectionStatus = 'none';
    if (userId != req.user.userId) {
      const connection = await new Promise((resolve, reject) => {
        db.get(
          `SELECT status FROM connections 
           WHERE (requester_id = ? AND addressee_id = ?) 
              OR (requester_id = ? AND addressee_id = ?)`,
          [req.user.userId, userId, userId, req.user.userId],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });
      
      if (connection) {
        connectionStatus = connection.status;
      }
    }

    // Get user stats
    const stats = await new Promise((resolve, reject) => {
      db.get(
        `SELECT 
          (SELECT COUNT(*) FROM posts WHERE user_id = ?) as posts_count,
          (SELECT COUNT(*) FROM connections WHERE (requester_id = ? OR addressee_id = ?) AND status = 'accepted') as connections_count
        `,
        [userId, userId, userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    res.json({
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        username: user.username,
        universityId: user.university_id,
        universityName: user.university_name,
        universityCountry: user.university_country,
        yearOfStudy: user.year_of_study,
        major: user.major,
        bio: user.bio,
        profilePicture: user.profile_picture,
        isVerified: user.is_verified,
        createdAt: user.created_at,
        connectionStatus,
        stats: {
          postsCount: stats.posts_count || 0,
          connectionsCount: stats.connections_count || 0
        }
      }
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user profile
router.put('/profile', authenticateToken, [
  body('firstName').optional().trim().isLength({ min: 1 }),
  body('lastName').optional().trim().isLength({ min: 1 }),
  body('bio').optional().trim().isLength({ max: 500 }),
  body('yearOfStudy').optional().isInt({ min: 1, max: 10 }),
  body('major').optional().trim().isLength({ max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { firstName, lastName, bio, yearOfStudy, major } = req.body;
    const db = getDatabase();

    const updates = [];
    const values = [];

    if (firstName !== undefined) {
      updates.push('first_name = ?');
      values.push(firstName);
    }
    if (lastName !== undefined) {
      updates.push('last_name = ?');
      values.push(lastName);
    }
    if (bio !== undefined) {
      updates.push('bio = ?');
      values.push(bio);
    }
    if (yearOfStudy !== undefined) {
      updates.push('year_of_study = ?');
      values.push(yearOfStudy);
    }
    if (major !== undefined) {
      updates.push('major = ?');
      values.push(major);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    values.push(req.user.userId);

    await new Promise((resolve, reject) => {
      db.run(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        values,
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ message: 'Profile updated successfully' });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search users
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { q, university, page = 1, limit = 20 } = req.query;
    const db = getDatabase();
    
    let query = `
      SELECT u.id, u.first_name, u.last_name, u.username, u.profile_picture,
             u.university_id, un.name as university_name, un.country as university_country
      FROM users u
      LEFT JOIN universities un ON u.university_id = un.id
      WHERE u.is_active = 1 AND u.id != ?
    `;
    
    const params = [req.user.userId];

    if (q) {
      query += ` AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.username LIKE ?)`;
      const searchTerm = `%${q}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (university) {
      query += ` AND u.university_id = ?`;
      params.push(university);
    }

    query += ` ORDER BY u.first_name, u.last_name LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const users = await new Promise((resolve, reject) => {
      db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    const formattedUsers = users.map(user => ({
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      username: user.username,
      profilePicture: user.profile_picture,
      universityId: user.university_id,
      universityName: user.university_name,
      universityCountry: user.university_country
    }));

    res.json({ users: formattedUsers });

  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send connection request
router.post('/:id/connect', authenticateToken, async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const requesterId = req.user.userId;

    if (targetUserId == requesterId) {
      return res.status(400).json({ error: 'Cannot connect to yourself' });
    }

    const db = getDatabase();

    // Check if target user exists
    const targetUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE id = ? AND is_active = 1', [targetUserId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if connection already exists
    const existingConnection = await new Promise((resolve, reject) => {
      db.get(
        `SELECT * FROM connections 
         WHERE (requester_id = ? AND addressee_id = ?) 
            OR (requester_id = ? AND addressee_id = ?)`,
        [requesterId, targetUserId, targetUserId, requesterId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (existingConnection) {
      return res.status(400).json({ error: 'Connection already exists' });
    }

    // Create connection request
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO connections (requester_id, addressee_id, status) VALUES (?, ?, ?)',
        [requesterId, targetUserId, 'pending'],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ message: 'Connection request sent' });

  } catch (error) {
    console.error('Send connection request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Accept/reject connection request
router.put('/connections/:id', authenticateToken, [
  body('action').isIn(['accept', 'reject'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const connectionId = req.params.id;
    const { action } = req.body;
    const db = getDatabase();

    // Get connection request
    const connection = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM connections WHERE id = ? AND addressee_id = ? AND status = ?',
        [connectionId, req.user.userId, 'pending'],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!connection) {
      return res.status(404).json({ error: 'Connection request not found' });
    }

    const newStatus = action === 'accept' ? 'accepted' : 'rejected';

    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE connections SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newStatus, connectionId],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ message: `Connection request ${action}ed` });

  } catch (error) {
    console.error('Update connection error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user connections
router.get('/:id/connections', authenticateToken, async (req, res) => {
  try {
    const userId = req.params.id;
    const { page = 1, limit = 20 } = req.query;
    const db = getDatabase();

    const connections = await new Promise((resolve, reject) => {
      db.all(
        `SELECT u.id, u.first_name, u.last_name, u.username, u.profile_picture,
                u.university_id, un.name as university_name, c.created_at as connected_at
         FROM connections c
         JOIN users u ON (CASE WHEN c.requester_id = ? THEN c.addressee_id ELSE c.requester_id END) = u.id
         LEFT JOIN universities un ON u.university_id = un.id
         WHERE (c.requester_id = ? OR c.addressee_id = ?) AND c.status = 'accepted'
         ORDER BY c.created_at DESC
         LIMIT ? OFFSET ?`,
        [userId, userId, userId, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    const formattedConnections = connections.map(conn => ({
      id: conn.id,
      firstName: conn.first_name,
      lastName: conn.last_name,
      username: conn.username,
      profilePicture: conn.profile_picture,
      universityId: conn.university_id,
      universityName: conn.university_name,
      connectedAt: conn.connected_at
    }));

    res.json({ connections: formattedConnections });

  } catch (error) {
    console.error('Get connections error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;