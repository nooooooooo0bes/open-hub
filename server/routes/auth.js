const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { getDatabase } = require('../database/init');
const { generateToken, authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Register
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('firstName').trim().isLength({ min: 1 }),
  body('lastName').trim().isLength({ min: 1 }),
  body('username').trim().isLength({ min: 3 }).matches(/^[a-zA-Z0-9_]+$/),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, firstName, lastName, username, universityId, yearOfStudy, major } = req.body;
    const db = getDatabase();

    // Check if user already exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE email = ? OR username = ?', [email, username], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User with this email or username already exists' });
    }

    // Validate university domain if provided
    if (universityId) {
      const university = await new Promise((resolve, reject) => {
        db.get('SELECT domain FROM universities WHERE id = ?', [universityId], (err, row) => {
          if (err) reject(err);
          else resolve(row);
        });
      });

      if (university) {
        const emailDomain = email.split('@')[1];
        if (emailDomain !== university.domain) {
          return res.status(400).json({ 
            error: 'Email domain does not match selected university' 
          });
        }
      }
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Create user
    const userId = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO users (email, password_hash, first_name, last_name, username, university_id, year_of_study, major)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [email, passwordHash, firstName, lastName, username, universityId || null, yearOfStudy || null, major || null],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    // Get created user
    const user = await new Promise((resolve, reject) => {
      db.get(
        `SELECT u.id, u.email, u.first_name, u.last_name, u.username, u.university_id,
                u.year_of_study, u.major, u.bio, u.profile_picture, u.is_verified,
                un.name as university_name, un.domain as university_domain
         FROM users u
         LEFT JOIN universities un ON u.university_id = un.id
         WHERE u.id = ?`,
        [userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    const token = generateToken(user);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        username: user.username,
        universityId: user.university_id,
        universityName: user.university_name,
        yearOfStudy: user.year_of_study,
        major: user.major,
        bio: user.bio,
        profilePicture: user.profile_picture,
        isVerified: user.is_verified
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').exists()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    const db = getDatabase();

    // Get user
    const user = await new Promise((resolve, reject) => {
      db.get(
        `SELECT u.*, un.name as university_name, un.domain as university_domain
         FROM users u
         LEFT JOIN universities un ON u.university_id = un.id
         WHERE u.email = ? AND u.is_active = 1`,
        [email],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last seen
    db.run('UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

    const token = generateToken(user);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        username: user.username,
        universityId: user.university_id,
        universityName: user.university_name,
        yearOfStudy: user.year_of_study,
        major: user.major,
        bio: user.bio,
        profilePicture: user.profile_picture,
        isVerified: user.is_verified
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const db = getDatabase();
    
    const user = await new Promise((resolve, reject) => {
      db.get(
        `SELECT u.id, u.email, u.first_name, u.last_name, u.username, u.university_id,
                u.year_of_study, u.major, u.bio, u.profile_picture, u.is_verified,
                un.name as university_name, un.domain as university_domain
         FROM users u
         LEFT JOIN universities un ON u.university_id = un.id
         WHERE u.id = ?`,
        [req.user.userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        username: user.username,
        universityId: user.university_id,
        universityName: user.university_name,
        yearOfStudy: user.year_of_study,
        major: user.major,
        bio: user.bio,
        profilePicture: user.profile_picture,
        isVerified: user.is_verified
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout (client-side token removal, but we can track it server-side if needed)
router.post('/logout', authenticateToken, (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;