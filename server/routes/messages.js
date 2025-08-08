const express = require('express');
const { body, validationResult } = require('express-validator');
const { getDatabase } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get user conversations
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const db = getDatabase();

    // Get latest message for each conversation
    const conversations = await new Promise((resolve, reject) => {
      db.all(
        `SELECT 
          CASE 
            WHEN m.sender_id = ? THEN m.receiver_id 
            ELSE m.sender_id 
          END as other_user_id,
          MAX(m.created_at) as last_message_time,
          (SELECT content FROM messages m2 
           WHERE (m2.sender_id = ? AND m2.receiver_id = other_user_id) 
              OR (m2.sender_id = other_user_id AND m2.receiver_id = ?)
           ORDER BY m2.created_at DESC LIMIT 1) as last_message,
          (SELECT COUNT(*) FROM messages m3 
           WHERE m3.sender_id = other_user_id AND m3.receiver_id = ? AND m3.is_read = 0) as unread_count
         FROM messages m
         WHERE (m.sender_id = ? OR m.receiver_id = ?) AND m.group_id IS NULL
         GROUP BY other_user_id
         ORDER BY last_message_time DESC
         LIMIT ? OFFSET ?`,
        [
          req.user.userId, req.user.userId, req.user.userId, req.user.userId,
          req.user.userId, req.user.userId,
          parseInt(limit), (parseInt(page) - 1) * parseInt(limit)
        ],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    // Get user details for each conversation
    const conversationsWithUsers = await Promise.all(
      conversations.map(async (conv) => {
        const user = await new Promise((resolve, reject) => {
          db.get(
            `SELECT u.id, u.first_name, u.last_name, u.username, u.profile_picture,
                    u.last_seen, un.name as university_name
             FROM users u
             LEFT JOIN universities un ON u.university_id = un.id
             WHERE u.id = ?`,
            [conv.other_user_id],
            (err, row) => {
              if (err) reject(err);
              else resolve(row);
            }
          );
        });

        return {
          userId: user.id,
          user: {
            id: user.id,
            firstName: user.first_name,
            lastName: user.last_name,
            username: user.username,
            profilePicture: user.profile_picture,
            lastSeen: user.last_seen,
            universityName: user.university_name
          },
          lastMessage: conv.last_message,
          lastMessageTime: conv.last_message_time,
          unreadCount: conv.unread_count
        };
      })
    );

    res.json({ conversations: conversationsWithUsers });

  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get messages with a specific user
router.get('/user/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const db = getDatabase();

    // Mark messages as read
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ?',
        [userId, req.user.userId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Get messages
    const messages = await new Promise((resolve, reject) => {
      db.all(
        `SELECT m.*, u.first_name, u.last_name, u.username, u.profile_picture
         FROM messages m
         JOIN users u ON m.sender_id = u.id
         WHERE ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?))
           AND m.group_id IS NULL
         ORDER BY m.created_at DESC
         LIMIT ? OFFSET ?`,
        [req.user.userId, userId, userId, req.user.userId, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.reverse()); // Reverse to show oldest first
        }
      );
    });

    const formattedMessages = messages.map(message => ({
      id: message.id,
      content: message.content,
      messageType: message.message_type,
      fileUrl: message.file_url,
      isRead: message.is_read,
      createdAt: message.created_at,
      sender: {
        id: message.sender_id,
        firstName: message.first_name,
        lastName: message.last_name,
        username: message.username,
        profilePicture: message.profile_picture
      }
    }));

    res.json({ messages: formattedMessages });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send message to user
router.post('/user/:userId', authenticateToken, [
  body('content').trim().isLength({ min: 1, max: 1000 }),
  body('messageType').optional().isIn(['text', 'image', 'file'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId } = req.params;
    const { content, messageType = 'text', fileUrl } = req.body;
    const db = getDatabase();

    // Check if target user exists
    const targetUser = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM users WHERE id = ? AND is_active = 1', [userId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Create message
    const messageId = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO messages (sender_id, receiver_id, content, message_type, file_url) VALUES (?, ?, ?, ?, ?)',
        [req.user.userId, userId, content, messageType, fileUrl || null],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    // Get the created message with sender info
    const message = await new Promise((resolve, reject) => {
      db.get(
        `SELECT m.*, u.first_name, u.last_name, u.username, u.profile_picture
         FROM messages m
         JOIN users u ON m.sender_id = u.id
         WHERE m.id = ?`,
        [messageId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    res.status(201).json({
      message: 'Message sent successfully',
      messageData: {
        id: message.id,
        content: message.content,
        messageType: message.message_type,
        fileUrl: message.file_url,
        isRead: message.is_read,
        createdAt: message.created_at,
        sender: {
          id: message.sender_id,
          firstName: message.first_name,
          lastName: message.last_name,
          username: message.username,
          profilePicture: message.profile_picture
        }
      }
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get group messages
router.get('/group/:groupId', authenticateToken, async (req, res) => {
  try {
    const { groupId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const db = getDatabase();

    // Check if user is member of the group
    const membership = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, req.user.userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!membership) {
      return res.status(403).json({ error: 'Not a member of this group' });
    }

    // Get messages
    const messages = await new Promise((resolve, reject) => {
      db.all(
        `SELECT m.*, u.first_name, u.last_name, u.username, u.profile_picture
         FROM messages m
         JOIN users u ON m.sender_id = u.id
         WHERE m.group_id = ?
         ORDER BY m.created_at DESC
         LIMIT ? OFFSET ?`,
        [groupId, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.reverse()); // Reverse to show oldest first
        }
      );
    });

    const formattedMessages = messages.map(message => ({
      id: message.id,
      content: message.content,
      messageType: message.message_type,
      fileUrl: message.file_url,
      createdAt: message.created_at,
      sender: {
        id: message.sender_id,
        firstName: message.first_name,
        lastName: message.last_name,
        username: message.username,
        profilePicture: message.profile_picture
      }
    }));

    res.json({ messages: formattedMessages });

  } catch (error) {
    console.error('Get group messages error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Send message to group
router.post('/group/:groupId', authenticateToken, [
  body('content').trim().isLength({ min: 1, max: 1000 }),
  body('messageType').optional().isIn(['text', 'image', 'file'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { groupId } = req.params;
    const { content, messageType = 'text', fileUrl } = req.body;
    const db = getDatabase();

    // Check if user is member of the group
    const membership = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, req.user.userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!membership) {
      return res.status(403).json({ error: 'Not a member of this group' });
    }

    // Create message
    const messageId = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO messages (sender_id, group_id, content, message_type, file_url) VALUES (?, ?, ?, ?, ?)',
        [req.user.userId, groupId, content, messageType, fileUrl || null],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    // Get the created message with sender info
    const message = await new Promise((resolve, reject) => {
      db.get(
        `SELECT m.*, u.first_name, u.last_name, u.username, u.profile_picture
         FROM messages m
         JOIN users u ON m.sender_id = u.id
         WHERE m.id = ?`,
        [messageId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    res.status(201).json({
      message: 'Message sent successfully',
      messageData: {
        id: message.id,
        content: message.content,
        messageType: message.message_type,
        fileUrl: message.file_url,
        createdAt: message.created_at,
        sender: {
          id: message.sender_id,
          firstName: message.first_name,
          lastName: message.last_name,
          username: message.username,
          profilePicture: message.profile_picture
        }
      }
    });

  } catch (error) {
    console.error('Send group message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark messages as read
router.put('/mark-read', authenticateToken, [
  body('messageIds').isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { messageIds } = req.body;
    const db = getDatabase();

    if (messageIds.length === 0) {
      return res.json({ message: 'No messages to mark as read' });
    }

    const placeholders = messageIds.map(() => '?').join(',');
    const params = [...messageIds, req.user.userId];

    await new Promise((resolve, reject) => {
      db.run(
        `UPDATE messages SET is_read = 1 
         WHERE id IN (${placeholders}) AND receiver_id = ?`,
        params,
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ message: 'Messages marked as read' });

  } catch (error) {
    console.error('Mark messages as read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;