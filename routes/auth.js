const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session.user) {
    return next();
  }
  res.redirect('/login');
};

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  res.redirect('/login');
};

// Login page
router.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Login', error: null });
});

// Login handler
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!user) {
      return res.render('auth/login', {
        title: 'Login',
        error: 'Invalid username or password'
      });
    }

    bcrypt.compare(password, user.password, (err, isValid) => {
      if (err) {
        return res.status(500).json({ error: 'Error comparing passwords' });
      }

      if (!isValid) {
        return res.render('auth/login', {
          title: 'Login',
          error: 'Invalid username or password'
        });
      }

      req.session.user = {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      };

      if (user.role === 'admin') {
        res.redirect('/admin/dashboard');
      } else {
        res.redirect('/');
      }
    });
  });
});

// Register page
router.get('/register', (req, res) => {
  res.render('auth/register', { title: 'Register', error: null });
});

// Register handler
router.post('/register', (req, res) => {
  const { username, email, password, confirm_password } = req.body;

  // Validation
  if (!username || !email || !password || !confirm_password) {
    return res.render('auth/register', {
      title: 'Register',
      error: 'All fields are required'
    });
  }

  if (password !== confirm_password) {
    return res.render('auth/register', {
      title: 'Register',
      error: 'Passwords do not match'
    });
  }

  if (password.length < 6) {
    return res.render('auth/register', {
      title: 'Register',
      error: 'Password must be at least 6 characters'
    });
  }

  // Check if user exists
  db.get('SELECT * FROM users WHERE username = ? OR email = ?', [username, email], (err, existingUser) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (existingUser) {
      return res.render('auth/register', {
        title: 'Register',
        error: 'Username or email already exists'
      });
    }

    // Create new user
    const hashedPassword = bcrypt.hashSync(password, 10);
    db.run(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hashedPassword],
      (err) => {
        if (err) {
          return res.status(500).json({ error: 'Error creating user' });
        }

        // Log user in
        db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
          req.session.user = {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role
          };

          res.redirect('/');
        });
      }
    );
  });
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

// Profile page
router.get('/profile', isAuthenticated, (req, res) => {
  res.render('auth/profile', {
    title: 'My Profile',
    user: req.session.user
  });
});

module.exports = router;
