const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/database');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/comics';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  res.redirect('/login');
};

// Admin dashboard
router.get('/dashboard', isAdmin, (req, res) => {
  // Get statistics
  db.get('SELECT COUNT(*) as total FROM comics', (err, comicCount) => {
    db.get('SELECT COUNT(*) as total FROM chapters', (err, chapterCount) => {
      db.get('SELECT COUNT(*) as total FROM users', (err, userCount) => {
        // Get recent comics
        db.all('SELECT * FROM comics ORDER BY created_at DESC LIMIT 5', (err, recentComics) => {
          // Get recent chapters
          db.all(`
            SELECT c.*, co.title as comic_title
            FROM chapters c
            JOIN comics co ON c.comic_id = co.id
            ORDER BY c.created_at DESC LIMIT 5
          `, (err, recentChapters) => {
            res.render('admin/dashboard', {
              title: 'Admin Dashboard',
              stats: {
                comics: comicCount?.total || 0,
                chapters: chapterCount?.total || 0,
                users: userCount?.total || 0
              },
              recentComics: recentComics || [],
              recentChapters: recentChapters || []
            });
          });
        });
      });
    });
  });
});

// Comics management
router.get('/comics', isAdmin, (req, res) => {
  db.all('SELECT * FROM comics ORDER BY created_at DESC', (err, comics) => {
    res.render('admin/comics/index', {
      title: 'Manage Comics',
      comics: comics || []
    });
  });
});

// Add comic form
router.get('/comics/add', isAdmin, (req, res) => {
  res.render('admin/comics/add', { title: 'Add Comic', error: null });
});

// Create comic
router.post('/comics/add', isAdmin, upload.single('cover'), (req, res) => {
  const { title, description, type, status, author, artist, genres, rating } = req.body;

  // Validation
  if (!title || title.trim() === '') {
    return res.render('admin/comics/add', {
      title: 'Add Comic',
      error: 'Title is required'
    });
  }

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const coverImage = req.file ? `/uploads/comics/${req.file.filename}` : null;

  db.run(
    `INSERT INTO comics (title, slug, description, type, status, author, artist, cover_image, genres, rating)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [title, slug, description, type, status, author, artist, coverImage, genres, rating || 0],
    (err) => {
      if (err) {
        console.error('Database error:', err);
        return res.render('admin/comics/add', {
          title: 'Add Comic',
          error: `Error creating comic: ${err.message}`
        });
      }
      res.redirect('/admin/comics');
    }
  );
});

// Edit comic form
router.get('/comics/edit/:id', isAdmin, (req, res) => {
  db.get('SELECT * FROM comics WHERE id = ?', [req.params.id], (err, comic) => {
    if (!comic) {
      return res.redirect('/admin/comics');
    }
    res.render('admin/comics/edit', {
      title: 'Edit Comic',
      comic: comic
    });
  });
});

// Update comic
router.post('/comics/edit/:id', isAdmin, upload.single('cover'), (req, res) => {
  const { title, description, type, status, author, artist, genres } = req.body;
  const comicId = req.params.id;

  let query = 'UPDATE comics SET title = ?, description = ?, type = ?, status = ?, author = ?, artist = ?, genres = ?';
  let params = [title, description, type, status, author, artist, genres];

  if (req.file) {
    query += ', cover_image = ?';
    params.push(`/uploads/comics/${req.file.filename}`);
  }

  query += ' WHERE id = ?';
  params.push(comicId);

  db.run(query, params, (err) => {
    if (err) {
      console.error(err);
      return res.redirect('/admin/comics');
    }
    res.redirect('/admin/comics');
  });
});

// Delete comic
router.post('/comics/delete/:id', isAdmin, (req, res) => {
  db.run('DELETE FROM comics WHERE id = ?', [req.params.id], (err) => {
    res.redirect('/admin/comics');
  });
});

// Chapters management
router.get('/comics/:id/chapters', isAdmin, (req, res) => {
  db.get('SELECT * FROM comics WHERE id = ?', [req.params.id], (err, comic) => {
    if (!comic) {
      return res.redirect('/admin/comics');
    }

    db.all('SELECT * FROM chapters WHERE comic_id = ? ORDER BY chapter_number DESC', [req.params.id], (err, chapters) => {
      res.render('admin/chapters/index', {
        title: `Manage Chapters - ${comic.title}`,
        comic: comic,
        chapters: chapters || []
      });
    });
  });
});

// Add chapter form
router.get('/comics/:id/chapters/add', isAdmin, (req, res) => {
  db.get('SELECT * FROM comics WHERE id = ?', [req.params.id], (err, comic) => {
    if (!comic) {
      return res.redirect('/admin/comics');
    }
    res.render('admin/chapters/add', {
      title: 'Add Chapter',
      comicId: req.params.id,
      comic: comic,
      error: null
    });
  });
});

// Create chapter (multipage upload)
const chapterStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/chapters';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const chapterUpload = multer({ storage: chapterStorage });

router.post('/comics/:id/chapters/add', isAdmin, chapterUpload.array('images', 100), (req, res) => {
  const { chapter_number, title } = req.body;
  const comicId = req.params.id;

  // Validation
  if (!chapter_number || !req.files || req.files.length === 0) {
    return res.render('admin/chapters/add', {
      title: 'Add Chapter',
      comicId: comicId,
      error: 'Chapter number and images are required'
    });
  }

  // Get comic info for slug
  db.get('SELECT slug FROM comics WHERE id = ?', [comicId], (err, comic) => {
    if (err || !comic) {
      console.error('Error finding comic:', err);
      return res.redirect('/admin/comics');
    }

    const slug = `${comic.slug}-chapter-${chapter_number}`;
    const images = JSON.stringify(req.files.map(file => `/uploads/chapters/${file.filename}`));

    db.run(
      'INSERT INTO chapters (comic_id, chapter_number, title, slug, images) VALUES (?, ?, ?, ?, ?)',
      [comicId, chapter_number, title || `Chapter ${chapter_number}`, slug, images],
      (err) => {
        if (err) {
          console.error('Error creating chapter:', err);
          return res.render('admin/chapters/add', {
            title: 'Add Chapter',
            comicId: comicId,
            error: `Error creating chapter: ${err.message}`
          });
        }
        res.redirect(`/admin/comics/${comicId}/chapters`);
      }
    );
  });
});

// Delete chapter
router.post('/chapters/delete/:id', isAdmin, (req, res) => {
  db.get('SELECT comic_id FROM chapters WHERE id = ?', [req.params.id], (err, chapter) => {
    db.run('DELETE FROM chapters WHERE id = ?', [req.params.id], (err) => {
      res.redirect(`/admin/comics/${chapter.comic_id}/chapters`);
    });
  });
});

// Users management
router.get('/users', isAdmin, (req, res) => {
  db.all('SELECT * FROM users ORDER BY created_at DESC', (err, users) => {
    res.render('admin/users/index', {
      title: 'Manage Users',
      users: users || []
    });
  });
});

module.exports = router;
