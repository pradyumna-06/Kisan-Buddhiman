/**
 * KisanBuddhiमान — Auth Routes
 * Session-based auth with bcrypt password hashing
 */
const fs   = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const express = require('express');
const router  = express.Router();

const dataPath = path.join(__dirname, '../data/cropPrices.json');

function loadDb() {
  try { return JSON.parse(fs.readFileSync(dataPath, 'utf8')); }
  catch { return { users: [], crops: [], historicalPrices: {}, mandis: [], cropSuggestions: [] }; }
}
function saveDb(db) {
  fs.writeFileSync(dataPath, JSON.stringify(db, null, 2));
}

// POST /api/signup
router.post('/signup', async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name)
    return res.status(400).json({ success: false, message: 'All fields are required.' });

  const db = loadDb();
  if (!db.users) db.users = [];

  if (db.users.find(u => u.email === email))
    return res.status(400).json({ success: false, message: 'User already exists.' });

  const hashed = await bcrypt.hash(password, 10);
  db.users.push({ email, password: hashed, name });
  saveDb(db);
  res.status(201).json({ success: true, message: 'Account created! Please login.' });
});

// POST /api/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Email and password are required.' });

  const db = loadDb();
  const user = (db.users || []).find(u => u.email === email);
  if (!user)
    return res.status(401).json({ success: false, message: 'Invalid credentials.' });

  // Support both hashed and legacy plain-text passwords
  let valid = false;
  if (user.password.startsWith('$2')) {
    valid = await bcrypt.compare(password, user.password);
  } else {
    valid = (password === user.password);
    // Upgrade to hashed on first login
    if (valid) {
      user.password = await bcrypt.hash(password, 10);
      saveDb(db);
    }
  }

  if (!valid)
    return res.status(401).json({ success: false, message: 'Invalid credentials.' });

  req.session.user = { name: user.name, email: user.email };
  res.json({ success: true, message: 'Login successful.', user: { name: user.name, email: user.email } });
});

// GET /api/me
router.get('/me', (req, res) => {
  if (req.session && req.session.user)
    return res.json({ loggedIn: true, user: req.session.user });
  res.json({ loggedIn: false });
});

// POST /api/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

module.exports = router;
