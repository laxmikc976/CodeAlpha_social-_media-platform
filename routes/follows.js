const express = require('express');
const router = express.Router();
const { query } = require('../db');
const { authenticateToken, requireAuth } = require('./auth');

// TOGGLE FOLLOW / UNFOLLOW
router.post('/:username', authenticateToken, requireAuth, async (req, res) => {
  try {
    const targetUser = await query.get('SELECT id, username FROM users WHERE username = ?', [req.params.username]);

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (targetUser.id === req.user.id) {
      return res.status(400).json({ error: 'You cannot follow yourself' });
    }

    const existing = await query.get(
      'SELECT id FROM follows WHERE follower_id = ? AND following_id = ?',
      [req.user.id, targetUser.id]
    );

    let isFollowing = false;
    if (existing) {
      await query.run('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', [req.user.id, targetUser.id]);
      isFollowing = false;
    } else {
      await query.run('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)', [req.user.id, targetUser.id]);
      isFollowing = true;
    }

    const followersCount = await query.get('SELECT COUNT(*) as count FROM follows WHERE following_id = ?', [targetUser.id]);

    res.json({
      is_following: isFollowing,
      followers_count: followersCount.count,
      username: targetUser.username
    });
  } catch (err) {
    console.error('Follow error:', err);
    res.status(500).json({ error: 'Failed to update follow status' });
  }
});

module.exports = router;
