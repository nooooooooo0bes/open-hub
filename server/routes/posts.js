const express = require('express');
const { body, validationResult } = require('express-validator');
const { getDatabase } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Create a post
router.post('/', authenticateToken, [
  body('content').trim().isLength({ min: 1, max: 2000 }),
  body('postType').optional().isIn(['general', 'academic', 'event', 'job', 'housing']),
  body('visibility').optional().isIn(['public', 'university', 'connections'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { content, imageUrl, postType = 'general', visibility = 'public' } = req.body;
    const db = getDatabase();

    const postId = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO posts (user_id, content, image_url, post_type, visibility)
         VALUES (?, ?, ?, ?, ?)`,
        [req.user.userId, content, imageUrl || null, postType, visibility],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    // Get the created post with user info
    const post = await new Promise((resolve, reject) => {
      db.get(
        `SELECT p.*, u.first_name, u.last_name, u.username, u.profile_picture,
                u.university_id, un.name as university_name
         FROM posts p
         JOIN users u ON p.user_id = u.id
         LEFT JOIN universities un ON u.university_id = un.id
         WHERE p.id = ?`,
        [postId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    res.status(201).json({
      message: 'Post created successfully',
      post: {
        id: post.id,
        content: post.content,
        imageUrl: post.image_url,
        postType: post.post_type,
        visibility: post.visibility,
        likesCount: post.likes_count,
        commentsCount: post.comments_count,
        sharesCount: post.shares_count,
        createdAt: post.created_at,
        user: {
          id: post.user_id,
          firstName: post.first_name,
          lastName: post.last_name,
          username: post.username,
          profilePicture: post.profile_picture,
          universityId: post.university_id,
          universityName: post.university_name
        }
      }
    });

  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get posts feed
router.get('/feed', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, type = 'all' } = req.query;
    const db = getDatabase();

    let query = `
      SELECT p.*, u.first_name, u.last_name, u.username, u.profile_picture,
             u.university_id, un.name as university_name,
             (SELECT COUNT(*) FROM likes WHERE target_id = p.id AND target_type = 'post' AND user_id = ?) as user_liked
      FROM posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN universities un ON u.university_id = un.id
      WHERE p.visibility = 'public'
    `;

    const params = [req.user.userId];

    // Add university-specific posts if user has a university
    const currentUser = await new Promise((resolve, reject) => {
      db.get('SELECT university_id FROM users WHERE id = ?', [req.user.userId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (currentUser.university_id) {
      query += ` OR (p.visibility = 'university' AND u.university_id = ?)`;
      params.push(currentUser.university_id);
    }

    // Add posts from connections
    query += ` OR (p.visibility = 'connections' AND p.user_id IN (
      SELECT CASE WHEN requester_id = ? THEN addressee_id ELSE requester_id END
      FROM connections 
      WHERE (requester_id = ? OR addressee_id = ?) AND status = 'accepted'
    ))`;
    params.push(req.user.userId, req.user.userId, req.user.userId);

    // Filter by post type if specified
    if (type !== 'all') {
      query += ` AND p.post_type = ?`;
      params.push(type);
    }

    query += ` ORDER BY p.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const posts = await new Promise((resolve, reject) => {
      db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    const formattedPosts = posts.map(post => ({
      id: post.id,
      content: post.content,
      imageUrl: post.image_url,
      postType: post.post_type,
      visibility: post.visibility,
      likesCount: post.likes_count,
      commentsCount: post.comments_count,
      sharesCount: post.shares_count,
      createdAt: post.created_at,
      userLiked: post.user_liked > 0,
      user: {
        id: post.user_id,
        firstName: post.first_name,
        lastName: post.last_name,
        username: post.username,
        profilePicture: post.profile_picture,
        universityId: post.university_id,
        universityName: post.university_name
      }
    }));

    res.json({ posts: formattedPosts });

  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user posts
router.get('/user/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const db = getDatabase();

    const posts = await new Promise((resolve, reject) => {
      db.all(
        `SELECT p.*, u.first_name, u.last_name, u.username, u.profile_picture,
                u.university_id, un.name as university_name,
                (SELECT COUNT(*) FROM likes WHERE target_id = p.id AND target_type = 'post' AND user_id = ?) as user_liked
         FROM posts p
         JOIN users u ON p.user_id = u.id
         LEFT JOIN universities un ON u.university_id = un.id
         WHERE p.user_id = ?
         ORDER BY p.created_at DESC
         LIMIT ? OFFSET ?`,
        [req.user.userId, userId, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    const formattedPosts = posts.map(post => ({
      id: post.id,
      content: post.content,
      imageUrl: post.image_url,
      postType: post.post_type,
      visibility: post.visibility,
      likesCount: post.likes_count,
      commentsCount: post.comments_count,
      sharesCount: post.shares_count,
      createdAt: post.created_at,
      userLiked: post.user_liked > 0,
      user: {
        id: post.user_id,
        firstName: post.first_name,
        lastName: post.last_name,
        username: post.username,
        profilePicture: post.profile_picture,
        universityId: post.university_id,
        universityName: post.university_name
      }
    }));

    res.json({ posts: formattedPosts });

  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Like/unlike a post
router.post('/:id/like', authenticateToken, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.userId;
    const db = getDatabase();

    // Check if post exists
    const post = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM posts WHERE id = ?', [postId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check if already liked
    const existingLike = await new Promise((resolve, reject) => {
      db.get(
        'SELECT id FROM likes WHERE user_id = ? AND target_id = ? AND target_type = ?',
        [userId, postId, 'post'],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (existingLike) {
      // Unlike
      await new Promise((resolve, reject) => {
        db.run('DELETE FROM likes WHERE id = ?', [existingLike.id], (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      await new Promise((resolve, reject) => {
        db.run('UPDATE posts SET likes_count = likes_count - 1 WHERE id = ?', [postId], (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      res.json({ message: 'Post unliked', liked: false });
    } else {
      // Like
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO likes (user_id, target_id, target_type) VALUES (?, ?, ?)',
          [userId, postId, 'post'],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      await new Promise((resolve, reject) => {
        db.run('UPDATE posts SET likes_count = likes_count + 1 WHERE id = ?', [postId], (err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      res.json({ message: 'Post liked', liked: true });
    }

  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add comment to post
router.post('/:id/comments', authenticateToken, [
  body('content').trim().isLength({ min: 1, max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const postId = req.params.id;
    const { content, parentCommentId } = req.body;
    const db = getDatabase();

    // Check if post exists
    const post = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM posts WHERE id = ?', [postId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Create comment
    const commentId = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO comments (post_id, user_id, content, parent_comment_id) VALUES (?, ?, ?, ?)',
        [postId, req.user.userId, content, parentCommentId || null],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    // Update post comments count
    await new Promise((resolve, reject) => {
      db.run('UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?', [postId], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Get the created comment with user info
    const comment = await new Promise((resolve, reject) => {
      db.get(
        `SELECT c.*, u.first_name, u.last_name, u.username, u.profile_picture
         FROM comments c
         JOIN users u ON c.user_id = u.id
         WHERE c.id = ?`,
        [commentId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    res.status(201).json({
      message: 'Comment added successfully',
      comment: {
        id: comment.id,
        content: comment.content,
        parentCommentId: comment.parent_comment_id,
        likesCount: comment.likes_count,
        createdAt: comment.created_at,
        user: {
          id: comment.user_id,
          firstName: comment.first_name,
          lastName: comment.last_name,
          username: comment.username,
          profilePicture: comment.profile_picture
        }
      }
    });

  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get post comments
router.get('/:id/comments', authenticateToken, async (req, res) => {
  try {
    const postId = req.params.id;
    const { page = 1, limit = 20 } = req.query;
    const db = getDatabase();

    const comments = await new Promise((resolve, reject) => {
      db.all(
        `SELECT c.*, u.first_name, u.last_name, u.username, u.profile_picture,
                (SELECT COUNT(*) FROM likes WHERE target_id = c.id AND target_type = 'comment' AND user_id = ?) as user_liked
         FROM comments c
         JOIN users u ON c.user_id = u.id
         WHERE c.post_id = ?
         ORDER BY c.created_at ASC
         LIMIT ? OFFSET ?`,
        [req.user.userId, postId, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    const formattedComments = comments.map(comment => ({
      id: comment.id,
      content: comment.content,
      parentCommentId: comment.parent_comment_id,
      likesCount: comment.likes_count,
      createdAt: comment.created_at,
      userLiked: comment.user_liked > 0,
      user: {
        id: comment.user_id,
        firstName: comment.first_name,
        lastName: comment.last_name,
        username: comment.username,
        profilePicture: comment.profile_picture
      }
    }));

    res.json({ comments: formattedComments });

  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete post
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const postId = req.params.id;
    const db = getDatabase();

    // Check if post exists and belongs to user
    const post = await new Promise((resolve, reject) => {
      db.get('SELECT user_id FROM posts WHERE id = ?', [postId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.user_id !== req.user.userId) {
      return res.status(403).json({ error: 'Not authorized to delete this post' });
    }

    // Delete post (cascade will handle comments and likes)
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM posts WHERE id = ?', [postId], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ message: 'Post deleted successfully' });

  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;