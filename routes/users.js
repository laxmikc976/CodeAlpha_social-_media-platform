const express = require('express');
const router = express.Router();
const { query } = require('../db');
const { authenticateToken, requireAuth } = require('./auth');

// GET user profile by username
router.get('/:username', authenticateToken, async (req, res) => {
  try {
    const { username } = req.params;
    const user = await query.get(
      'SELECT id, username, display_name, bio, location, website, avatar_url, banner_url, created_at FROM users WHERE username = ?',
      [username]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Counts
    const postsCount = await query.get('SELECT COUNT(*) as count FROM posts WHERE user_id = ?', [user.id]);
    const followersCount = await query.get('SELECT COUNT(*) as count FROM follows WHERE following_id = ?', [user.id]);
    const followingCount = await query.get('SELECT COUNT(*) as count FROM follows WHERE follower_id = ?', [user.id]);
    const likesReceived = await query.get(
      'SELECT COUNT(likes.id) as count FROM likes JOIN posts ON likes.post_id = posts.id WHERE posts.user_id = ?',
      [user.id]
    );

    // Is followed by current user?
    let isFollowing = false;
    if (req.user && req.user.id !== user.id) {
      const followRecord = await query.get(
        'SELECT id FROM follows WHERE follower_id = ? AND following_id = ?',
        [req.user.id, user.id]
      );
      isFollowing = !!followRecord;
    }

    res.json({
      user: {
        ...user,
        stats: {
          posts: postsCount.count,
          followers: followersCount.count,
          following: followingCount.count,
          likes_received: likesReceived.count
        },
        is_following: isFollowing,
        is_self: req.user ? req.user.id === user.id : false
      }
    });
  } catch (err) {
    console.error('Fetch profile error:', err);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// UPDATE user profile
router.put('/profile', authenticateToken, requireAuth, async (req, res) => {
  try {
    const { display_name, bio, location, website, avatar_url, banner_url } = req.body;

    if (!display_name || display_name.trim() === '') {
      return res.status(400).json({ error: 'Display name cannot be empty' });
    }

    await query.run(
      `UPDATE users
       SET display_name = ?, bio = ?, location = ?, website = ?, avatar_url = ?, banner_url = ?
       WHERE id = ?`,
      [
        display_name.trim(),
        (bio || '').trim(),
        (location || '').trim(),
        (website || '').trim(),
        (avatar_url || '').trim(),
        (banner_url || '').trim(),
        req.user.id
      ]
    );

    const updatedUser = await query.get(
      'SELECT id, username, email, display_name, bio, location, website, avatar_url, banner_url, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    res.json({ message: 'Profile updated successfully', user: updatedUser });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// GET user followers list
router.get('/:username/followers', authenticateToken, async (req, res) => {
  try {
    const targetUser = await query.get('SELECT id FROM users WHERE username = ?', [req.params.username]);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const followers = await query.all(
      `SELECT u.id, u.username, u.display_name, u.avatar_url, u.bio
       FROM follows f
       JOIN users u ON f.follower_id = u.id
       WHERE f.following_id = ?
       ORDER BY f.created_at DESC`,
      [targetUser.id]
    );

    // Add follow status relative to current user
    for (let f of followers) {
      if (req.user) {
        const isF = await query.get('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?', [req.user.id, f.id]);
        f.is_following = !!isF;
        f.is_self = req.user.id === f.id;
      } else {
        f.is_following = false;
        f.is_self = false;
      }
    }

    res.json({ followers });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch followers' });
  }
});

// GET user following list
router.get('/:username/following', authenticateToken, async (req, res) => {
  try {
    const targetUser = await query.get('SELECT id FROM users WHERE username = ?', [req.params.username]);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const following = await query.all(
      `SELECT u.id, u.username, u.display_name, u.avatar_url, u.bio
       FROM follows f
       JOIN users u ON f.following_id = u.id
       WHERE f.follower_id = ?
       ORDER BY f.created_at DESC`,
      [targetUser.id]
    );

    for (let f of following) {
      if (req.user) {
        const isF = await query.get('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?', [req.user.id, f.id]);
        f.is_following = !!isF;
        f.is_self = req.user.id === f.id;
      } else {
        f.is_following = false;
        f.is_self = false;
      }
    }

    res.json({ following });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch following' });
  }
});

// SUGGESTED USERS ("Who to Follow")
router.get('/meta/suggested', authenticateToken, async (req, res) => {
  try {
    let sql = 'SELECT id, username, display_name, avatar_url, bio FROM users';
    let params = [];

    if (req.user) {
      sql += ' WHERE id != ? AND id NOT IN (SELECT following_id FROM follows WHERE follower_id = ?)';
      params = [req.user.id, req.user.id];
    }

    sql += ' ORDER BY RANDOM() LIMIT 5';
    const suggestions = await query.all(sql, params);

    res.json({ suggestions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

module.exports = router;
