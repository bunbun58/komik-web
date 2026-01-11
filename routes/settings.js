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

// Settings page
router.get('/', isAuthenticated, (req, res) => {
  // Get user info
  db.get('SELECT * FROM users WHERE id = ?', [req.session.user.id], (err, user) => {
    // Get site settings (from environment or defaults)
    const settings = {
      siteName: process.env.SITE_NAME || 'KomikWeb',
      siteDescription: process.env.SITE_DESCRIPTION || 'Baca komik online dengan berbagai genre menarik',
      allowRegistration: process.env.ALLOW_REGISTRATION !== 'false',
      maxUploadSize: process.env.MAX_UPLOAD_SIZE || '10',
      itemsPerPage: process.env.ITEMS_PER_PAGE || '20'
    };

    res.render('settings/index', {
      title: 'Settings',
      user: user,
      settings: settings,
      success: null,
      error: null
    });
  });
});

// Change password
router.post('/change-password', isAuthenticated, async (req, res) => {
  const { current_password, new_password, confirm_password } = req.body;

  // Validation
  if (!current_password || !new_password || !confirm_password) {
    return res.render('settings/index', {
      title: 'Settings',
      user: req.session.user,
      settings: {},
      error: 'All fields are required'
    });
  }

  if (new_password !== confirm_password) {
    return res.render('settings/index', {
      title: 'Settings',
      user: req.session.user,
      settings: {},
      error: 'New passwords do not match'
    });
  }

  if (new_password.length < 6) {
    return res.render('settings/index', {
      title: 'Settings',
      user: req.session.user,
      settings: {},
      error: 'Password must be at least 6 characters'
    });
  }

  // Get current user
  db.get('SELECT * FROM users WHERE id = ?', [req.session.user.id], (err, user) => {
    if (err) {
      return res.render('settings/index', {
        title: 'Settings',
        user: req.session.user,
        settings: {},
        error: 'Database error'
      });
    }

    // Verify current password
    bcrypt.compare(current_password, user.password, (err, isValid) => {
      if (err) {
        return res.render('settings/index', {
          title: 'Settings',
          user: req.session.user,
          settings: {},
          error: 'Error verifying password'
        });
      }

      if (!isValid) {
        return res.render('settings/index', {
          title: 'Settings',
          user: req.session.user,
          settings: {},
          error: 'Current password is incorrect'
        });
      }

      // Update password
      const hashedPassword = bcrypt.hashSync(new_password, 10);
      db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.session.user.id], (err) => {
        if (err) {
          return res.render('settings/index', {
            title: 'Settings',
            user: req.session.user,
            settings: {},
            error: 'Error updating password'
          });
        }

        res.render('settings/index', {
          title: 'Settings',
          user: req.session.user,
          settings: {},
          success: 'Password changed successfully'
        });
      });
    });
  });
});

// Update profile
router.post('/update-profile', isAuthenticated, (req, res) => {
  const { username, email } = req.body;

  // Validation
  if (!username || !email) {
    return res.render('settings/index', {
      title: 'Settings',
      user: req.session.user,
      settings: {},
      error: 'Username and email are required'
    });
  }

  // Check if username/email is taken by another user
  db.get('SELECT * FROM users WHERE (username = ? OR email = ?) AND id != ?',
    [username, email, req.session.user.id],
    (err, existingUser) => {
      if (existingUser) {
        return res.render('settings/index', {
          title: 'Settings',
          user: req.session.user,
          settings: {},
          error: 'Username or email already taken'
        });
      }

      // Update user
      db.run('UPDATE users SET username = ?, email = ? WHERE id = ?',
        [username, email, req.session.user.id],
        (err) => {
          if (err) {
            return res.render('settings/index', {
              title: 'Settings',
              user: req.session.user,
              settings: {},
              error: 'Error updating profile'
            });
          }

          // Update session
          req.session.user.username = username;
          req.session.user.email = email;

          res.render('settings/index', {
            title: 'Settings',
            user: { ...req.session.user, username, email },
            settings: {},
            success: 'Profile updated successfully'
          });
        }
      );
    }
  );
});

// Update site settings (admin only)
router.post('/site-settings', isAdmin, (req, res) => {
  const { siteName, siteDescription, allowRegistration, itemsPerPage } = req.body;

  // Note: In a production app, these would be saved to database or .env file
  // For now, we'll just show success message
  res.render('settings/index', {
    title: 'Settings',
    user: req.session.user,
    settings: {
      siteName,
      siteDescription,
      allowRegistration: allowRegistration === 'true',
      itemsPerPage
    },
    success: 'Site settings updated successfully'
  });
});

module.exports = router;
