const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'social_media.db');
const db = new sqlite3.Database(dbPath);

// Promisify database methods for clean async/await
const query = {
  get: (sql, params = []) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  }),
  all: (sql, params = []) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  }),
  run: (sql, params = []) => new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  })
};

async function initDatabase() {
  console.log('Initializing database schema...');

  // Enable foreign keys
  await query.run('PRAGMA foreign_keys = ON;');

  // Users Table
  await query.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      bio TEXT DEFAULT '',
      location TEXT DEFAULT '',
      website TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      banner_url TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Posts Table
  await query.run(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT DEFAULT '',
      tags TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Comments Table
  await query.run(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Likes Table
  await query.run(`
    CREATE TABLE IF NOT EXISTS likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      post_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, post_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    )
  `);

  // Follows Table
  await query.run(`
    CREATE TABLE IF NOT EXISTS follows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      follower_id INTEGER NOT NULL,
      following_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(follower_id, following_id),
      FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await seedInitialData();
}

async function seedInitialData() {
  const userCount = await query.get('SELECT COUNT(*) as count FROM users');
  if (userCount.count > 0) {
    console.log('Database already populated with initial data.');
    return;
  }

  console.log('Seeding initial mock social media data...');
  const passwordHash = await bcrypt.hash('password123', 10);

  // Seed Users
  const seedUsers = [
    {
      username: 'alex_dev',
      email: 'alex@example.com',
      display_name: 'Alex Rivera ⚡',
      bio: 'Full-Stack Developer & UI Enthusiast. Building next-gen web applications with Node, React & CSS magic! 🚀',
      location: 'San Francisco, CA',
      website: 'https://github.com/alexrivera',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      banner_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80'
    },
    {
      username: 'sarah_design',
      email: 'sarah@example.com',
      display_name: 'Sarah Chen ✨',
      bio: 'Product Designer @ Studio. Visual perfectionist, UX researcher & coffee lover 🎨☕',
      location: 'New York, NY',
      website: 'https://sarahchen.design',
      avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
      banner_url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=1200&q=80'
    },
    {
      username: 'tech_pulse',
      email: 'pulse@example.com',
      display_name: 'TechPulse Today 🌐',
      bio: 'Your daily dose of tech news, open-source discoveries, AI breakthroughs, and web trends.',
      location: 'Global',
      website: 'https://techpulse.io',
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      banner_url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80'
    },
    {
      username: 'elena_code',
      email: 'elena@example.com',
      display_name: 'Elena Rostova 💻',
      bio: 'Software Architect | Open source contributor | Speaker | Tech Writer',
      location: 'Berlin, Germany',
      website: 'https://elena.dev',
      avatar_url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80',
      banner_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80'
    }
  ];

  const userIds = {};
  for (const u of seedUsers) {
    const res = await query.run(
      `INSERT INTO users (username, email, password_hash, display_name, bio, location, website, avatar_url, banner_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [u.username, u.email, passwordHash, u.display_name, u.bio, u.location, u.website, u.avatar_url, u.banner_url]
    );
    userIds[u.username] = res.lastID;
  }

  // Seed Follows
  const followPairs = [
    [userIds.alex_dev, userIds.sarah_design],
    [userIds.alex_dev, userIds.tech_pulse],
    [userIds.sarah_design, userIds.alex_dev],
    [userIds.sarah_design, userIds.elena_code],
    [userIds.tech_pulse, userIds.alex_dev],
    [userIds.tech_pulse, userIds.sarah_design],
    [userIds.tech_pulse, userIds.elena_code],
    [userIds.elena_code, userIds.alex_dev]
  ];

  for (const [follower, following] of followPairs) {
    await query.run('INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)', [follower, following]);
  }

  // Seed Posts
  const seedPosts = [
    {
      username: 'alex_dev',
      content: 'Just launched our new interactive UI design system! Pure CSS glassmorphic components with super clean CSS variable themes. What do you think about glassmorphism in 2026? 💎✨ #webdev #ui #css',
      image_url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1000&q=80',
      tags: 'webdev,ui,css'
    },
    {
      username: 'sarah_design',
      content: 'Color theory in modern product interfaces: 3 rules I follow every day:\n1. Limit main brand colors to 2-3 hues.\n2. Use HSL for precise contrast & dark mode variations.\n3. Make micro-interactions feel tactile and soft. 🎨🖌️ #design #ux #productdesign',
      image_url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1000&q=80',
      tags: 'design,ux,productdesign'
    },
    {
      username: 'tech_pulse',
      content: '🚀 BREAKING: Web standards update makes native CSS scope and container queries supported across all modern engines! The era of ultra-modular components is officially here. #tech #javascript #frontend',
      image_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80',
      tags: 'tech,javascript,frontend'
    },
    {
      username: 'elena_code',
      content: 'Morning coding session with coffee! Working on optimizing SQLite queries for high-throughput node applications. Indexed lookups can boost read performance by over 400%! ⚡☕ #coding #backend #sqlite',
      image_url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1000&q=80',
      tags: 'coding,backend,sqlite'
    }
  ];

  const postIds = {};
  for (let i = 0; i < seedPosts.length; i++) {
    const p = seedPosts[i];
    const uid = userIds[p.username];
    const res = await query.run(
      'INSERT INTO posts (user_id, content, image_url, tags) VALUES (?, ?, ?, ?)',
      [uid, p.content, p.image_url, p.tags]
    );
    postIds[i] = res.lastID;
  }

  // Seed Likes
  const seedLikes = [
    [userIds.sarah_design, postIds[0]],
    [userIds.tech_pulse, postIds[0]],
    [userIds.elena_code, postIds[0]],
    [userIds.alex_dev, postIds[1]],
    [userIds.tech_pulse, postIds[1]],
    [userIds.alex_dev, postIds[2]],
    [userIds.sarah_design, postIds[2]],
    [userIds.alex_dev, postIds[3]]
  ];

  for (const [uid, pid] of seedLikes) {
    await query.run('INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)', [uid, pid]);
  }

  // Seed Comments
  const seedComments = [
    {
      post_id: postIds[0],
      user_id: userIds.sarah_design,
      content: 'The glassmorphic blur effect looks stunning! Are you using backdrop-filter blur?'
    },
    {
      post_id: postIds[0],
      user_id: userIds.alex_dev,
      content: 'Thanks Sarah! Yes, backdrop-filter: blur(12px) with a subtle semi-transparent border!'
    },
    {
      post_id: postIds[1],
      user_id: userIds.elena_code,
      content: 'Rule #2 is a lifesaver for dark themes! HSL calculated shades make dynamic styling so easy.'
    },
    {
      post_id: postIds[2],
      user_id: userIds.alex_dev,
      content: 'Container queries completely change how we design responsive cards! 🔥'
    }
  ];

  for (const c of seedComments) {
    await query.run(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
      [c.post_id, c.user_id, c.content]
    );
  }

  console.log('Seed data successfully inserted!');
}

module.exports = {
  db,
  query,
  initDatabase
};
