const express = require('express');
const router = express.Router();
const { query } = require('../db');
const { authenticateToken, requireAuth } = require('./auth');

// GET POSTS (Supports filters: type=all|following|user|liked|search|tag)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { type = 'all', username, search, tag } = req.query;
    let whereClause = [];
    let params = [];

    if (type === 'following') {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required for following feed' });
      }
      whereClause.push('p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)');
      params.push(req.user.id);
    } else if (type === 'user' && username) {
      const targetUser = await query.get('SELECT id FROM users WHERE username = ?', [username]);
      if (!targetUser) return res.json({ posts: [] });
      whereClause.push('p.user_id = ?');
      params.push(targetUser.id);
    } else if (type === 'liked' && username) {
      const targetUser = await query.get('SELECT id FROM users WHERE username = ?', [username]);
      if (!targetUser) return res.json({ posts: [] });
      whereClause.push('p.id IN (SELECT post_id FROM likes WHERE user_id = ?)');
      params.push(targetUser.id);
    }

    if (tag) {
      whereClause.push('p.tags LIKE ?');
      params.push(`%${tag.trim().toLowerCase()}%`);
    }

    if (search) {
      const s = `%${search.trim().toLowerCase()}%`;
      whereClause.push('(LOWER(p.content) LIKE ? OR LOWER(p.tags) LIKE ? OR LOWER(u.display_name) LIKE ? OR LOWER(u.username) LIKE ?)');
      params.push(s, s, s, s);
    }

    const whereString = whereClause.length > 0 ? 'WHERE ' + whereClause.join(' AND ') : '';

    const postsSql = `
      SELECT 
        p.id, p.content, p.image_url, p.tags, p.created_at, p.user_id,
        u.username, u.display_name, u.avatar_url,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
      ${whereString}
      ORDER BY p.created_at DESC
      LIMIT 50
    `;

    const posts = await query.all(postsSql, params);

    // Attach liked status for current user if logged in
    for (let post of posts) {
      if (req.user) {
        const liked = await query.get('SELECT id FROM likes WHERE user_id = ? AND post_id = ?', [req.user.id, post.id]);
        post.has_liked = !!liked;
        post.is_author = req.user.id === post.user_id;
      } else {
        post.has_liked = false;
        post.is_author = false;
      }
    }

    res.json({ posts });
  } catch (err) {
    console.error('Fetch posts error:', err);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// GET SINGLE POST BY ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const postSql = `
      SELECT 
        p.id, p.content, p.image_url, p.tags, p.created_at, p.user_id,
        u.username, u.display_name, u.avatar_url,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `;

    const post = await query.get(postSql, [req.params.id]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (req.user) {
      const liked = await query.get('SELECT id FROM likes WHERE user_id = ? AND post_id = ?', [req.user.id, post.id]);
      post.has_liked = !!liked;
      post.is_author = req.user.id === post.user_id;
    } else {
      post.has_liked = false;
      post.is_author = false;
    }

    res.json({ post });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch post' });
  }
});

// CREATE NEW POST
router.post('/', authenticateToken, requireAuth, async (req, res) => {
  try {
    const { content, image_url, tags } = req.body;

    if (!content || content.trim() === '') {
      return res.status(400).json({ error: 'Post content cannot be empty' });
    }

    // Extract hashtags from content if tags not explicitly passed
    let tagList = tags || '';
    if (!tagList) {
      const matches = content.match(/#[a-zA-Z0-9_]+/g);
      if (matches) {
        tagList = matches.map(m => m.substring(1)).join(',');
      }
    }

    const result = await query.run(
      'INSERT INTO posts (user_id, content, image_url, tags) VALUES (?, ?, ?, ?)',
      [req.user.id, content.trim(), (image_url || '').trim(), tagList.trim()]
    );

    const newPost = await query.get(
      `SELECT 
        p.id, p.content, p.image_url, p.tags, p.created_at, p.user_id,
        u.username, u.display_name, u.avatar_url,
        0 as likes_count, 0 as comments_count
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [result.lastID]
    );

    newPost.has_liked = false;
    newPost.is_author = true;

    res.status(201).json({ post: newPost });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Failed to create post' });
  }
});

// DELETE POST
router.delete('/:id', authenticateToken, requireAuth, async (req, res) => {
  try {
    const post = await query.get('SELECT user_id FROM posts WHERE id = ?', [req.params.id]);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this post' });
    }

    await query.run('DELETE FROM posts WHERE id = ?', [req.params.id]);
    res.json({ message: 'Post deleted successfully', postId: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

// TOGGLE LIKE POST
router.post('/:id/like', authenticateToken, requireAuth, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;

    const existing = await query.get('SELECT id FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);

    let liked = false;
    if (existing) {
      await query.run('DELETE FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
      liked = false;
    } else {
      await query.run('INSERT INTO likes (user_id, post_id) VALUES (?, ?)', [userId, postId]);
      liked = true;
    }

    const countRes = await query.get('SELECT COUNT(*) as count FROM likes WHERE post_id = ?', [postId]);

    res.json({ liked, likes_count: countRes.count, postId: Number(postId) });
  } catch (err) {
    console.error('Like error:', err);
    res.status(500).json({ error: 'Failed to toggle like' });
  }
});

// GET COMMENTS FOR A POST
router.get('/:id/comments', async (req, res) => {
  try {
    const comments = await query.all(
      `SELECT 
        c.id, c.content, c.created_at, c.user_id, c.post_id,
        u.username, u.display_name, u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`,
      [req.params.id]
    );

    res.json({ comments });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// ADD COMMENT TO A POST
router.post('/:id/comments', authenticateToken, requireAuth, async (req, res) => {
  try {
    const { content } = req.body;
    const postId = req.params.id;

    if (!content || content.trim() === '') {
      return res.status(400).json({ error: 'Comment cannot be empty' });
    }

    const post = await query.get('SELECT id FROM posts WHERE id = ?', [postId]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const result = await query.run(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
      [postId, req.user.id, content.trim()]
    );

    const newComment = await query.get(
      `SELECT 
        c.id, c.content, c.created_at, c.user_id, c.post_id,
        u.username, u.display_name, u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`,
      [result.lastID]
    );

    const commentsCount = await query.get('SELECT COUNT(*) as count FROM comments WHERE post_id = ?', [postId]);

    res.status(201).json({ comment: newComment, comments_count: commentsCount.count });
  } catch (err) {
    console.error('Add comment error:', err);
    res.status(500).json({ error: 'Failed to post comment' });
  }
});

// DELETE COMMENT
router.delete('/comments/:commentId', authenticateToken, requireAuth, async (req, res) => {
  try {
    const comment = await query.get('SELECT user_id, post_id FROM comments WHERE id = ?', [req.params.commentId]);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this comment' });
    }

    await query.run('DELETE FROM comments WHERE id = ?', [req.params.commentId]);
    const commentsCount = await query.get('SELECT COUNT(*) as count FROM comments WHERE post_id = ?', [comment.post_id]);

    res.json({ message: 'Comment deleted', commentId: Number(req.params.commentId), comments_count: commentsCount.count, postId: comment.post_id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

module.exports = router;
