const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'pulsesocial_secret_jwt_key_2026';

// Middleware to verify JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      req.user = null;
    } else {
      req.user = user;
    }
    next();
  });
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

// REGISTER
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, display_name } = req.body;

    if (!username || !email || !password || !display_name) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!cleanUsername) {
      return res.status(400).json({ error: 'Invalid username' });
    }

    // Check existing
    const existing = await query.get('SELECT id FROM users WHERE username = ? OR email = ?', [cleanUsername, email.trim().toLowerCase()]);
    if (existing) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const defaultAvatar = `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanUsername}`;
    const defaultBanner = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80';

    const result = await query.run(
      `INSERT INTO users (username, email, password_hash, display_name, avatar_url, banner_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [cleanUsername, email.trim().toLowerCase(), password_hash, display_name.trim(), defaultAvatar, defaultBanner]
    );

    const user = await query.get('SELECT id, username, email, display_name, bio, location, website, avatar_url, banner_url, created_at FROM users WHERE id = ?', [result.lastID]);
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const cleanUsername = username.trim().toLowerCase();
    const user = await query.get('SELECT * FROM users WHERE username = ? OR email = ?', [cleanUsername, cleanUsername]);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });

    delete user.password_hash;
    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to log in' });
  }
});

// GET CURRENT LOGGED IN USER
router.get('/me', authenticateToken, async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const user = await query.get(
      'SELECT id, username, email, display_name, bio, location, website, avatar_url, banner_url, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// QUICK DEMO ACCOUNTS LIST & DEMO LOGIN (for easy testing without manual sign up)
router.get('/demo-accounts', async (req, res) => {
  try {
    const users = await query.all('SELECT id, username, display_name, avatar_url, bio FROM users LIMIT 5');
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch demo accounts' });
  }
});

router.post('/demo-login', async (req, res) => {
  try {
    const { username } = req.body;
    const user = await query.get('SELECT id, username, email, display_name, bio, location, website, avatar_url, banner_url, created_at FROM users WHERE username = ?', [username]);

    if (!user) {
      return res.status(404).json({ error: 'Demo user not found' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: 'Demo login error' });
  }
});

module.exports = {
  router,
  authenticateToken,
  requireAuth,
  JWT_SECRET
};
