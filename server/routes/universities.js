const express = require('express');
const { body, validationResult } = require('express-validator');
const { getDatabase } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all universities
router.get('/', async (req, res) => {
  try {
    const { search, country, page = 1, limit = 50 } = req.query;
    const db = getDatabase();

    let query = 'SELECT * FROM universities WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (name LIKE ? OR domain LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (country) {
      query += ' AND country = ?';
      params.push(country);
    }

    query += ' ORDER BY name LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const universities = await new Promise((resolve, reject) => {
      db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    res.json({ universities });

  } catch (error) {
    console.error('Get universities error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get university by ID
router.get('/:id', async (req, res) => {
  try {
    const universityId = req.params.id;
    const db = getDatabase();

    const university = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM universities WHERE id = ?', [universityId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!university) {
      return res.status(404).json({ error: 'University not found' });
    }

    // Get university stats
    const stats = await new Promise((resolve, reject) => {
      db.get(
        `SELECT 
          COUNT(DISTINCT u.id) as student_count,
          COUNT(DISTINCT g.id) as groups_count,
          COUNT(DISTINCT e.id) as events_count
         FROM universities un
         LEFT JOIN users u ON un.id = u.university_id AND u.is_active = 1
         LEFT JOIN groups g ON un.id = g.university_id
         LEFT JOIN events e ON un.id = e.university_id
         WHERE un.id = ?`,
        [universityId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    res.json({
      university: {
        ...university,
        stats: {
          studentCount: stats.student_count || 0,
          groupsCount: stats.groups_count || 0,
          eventsCount: stats.events_count || 0
        }
      }
    });

  } catch (error) {
    console.error('Get university error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get university students
router.get('/:id/students', authenticateToken, async (req, res) => {
  try {
    const universityId = req.params.id;
    const { page = 1, limit = 20 } = req.query;
    const db = getDatabase();

    const students = await new Promise((resolve, reject) => {
      db.all(
        `SELECT u.id, u.first_name, u.last_name, u.username, u.profile_picture,
                u.year_of_study, u.major, u.created_at
         FROM users u
         WHERE u.university_id = ? AND u.is_active = 1 AND u.id != ?
         ORDER BY u.first_name, u.last_name
         LIMIT ? OFFSET ?`,
        [universityId, req.user.userId, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    const formattedStudents = students.map(student => ({
      id: student.id,
      firstName: student.first_name,
      lastName: student.last_name,
      username: student.username,
      profilePicture: student.profile_picture,
      yearOfStudy: student.year_of_study,
      major: student.major,
      joinedAt: student.created_at
    }));

    res.json({ students: formattedStudents });

  } catch (error) {
    console.error('Get university students error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get university groups
router.get('/:id/groups', authenticateToken, async (req, res) => {
  try {
    const universityId = req.params.id;
    const { page = 1, limit = 20 } = req.query;
    const db = getDatabase();

    const groups = await new Promise((resolve, reject) => {
      db.all(
        `SELECT g.*, u.first_name as creator_first_name, u.last_name as creator_last_name,
                u.username as creator_username
         FROM groups g
         JOIN users u ON g.creator_id = u.id
         WHERE g.university_id = ? AND g.is_public = 1
         ORDER BY g.member_count DESC, g.created_at DESC
         LIMIT ? OFFSET ?`,
        [universityId, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    const formattedGroups = groups.map(group => ({
      id: group.id,
      name: group.name,
      description: group.description,
      memberCount: group.member_count,
      coverImage: group.cover_image,
      createdAt: group.created_at,
      creator: {
        firstName: group.creator_first_name,
        lastName: group.creator_last_name,
        username: group.creator_username
      }
    }));

    res.json({ groups: formattedGroups });

  } catch (error) {
    console.error('Get university groups error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get countries with universities
router.get('/meta/countries', async (req, res) => {
  try {
    const db = getDatabase();

    const countries = await new Promise((resolve, reject) => {
      db.all(
        'SELECT DISTINCT country, COUNT(*) as university_count FROM universities GROUP BY country ORDER BY country',
        [],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    res.json({ countries });

  } catch (error) {
    console.error('Get countries error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Request to add new university (for admin approval)
router.post('/request', authenticateToken, [
  body('name').trim().isLength({ min: 1 }),
  body('domain').isEmail().normalizeEmail(),
  body('country').trim().isLength({ min: 1 }),
  body('city').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, domain, country, city } = req.body;
    const db = getDatabase();

    // Check if university already exists
    const existingUniversity = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM universities WHERE domain = ?', [domain], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (existingUniversity) {
      return res.status(400).json({ error: 'University with this domain already exists' });
    }

    // For now, we'll auto-approve university requests
    // In production, this would create a pending request for admin approval
    const universityId = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO universities (name, domain, country, city, verified) VALUES (?, ?, ?, ?, ?)',
        [name, domain, country, city || null, 0],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    res.status(201).json({
      message: 'University request submitted successfully',
      universityId
    });

  } catch (error) {
    console.error('Request university error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;