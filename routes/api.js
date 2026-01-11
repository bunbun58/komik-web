const express = require('express');
const router = express.Router();
const db = require('../config/database');

// API: Get all comics
router.get('/comics', (req, res) => {
  db.all('SELECT * FROM comics ORDER BY created_at DESC', (err, comics) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(comics);
  });
});

// API: Get single comic
router.get('/comics/:id', (req, res) => {
  db.get('SELECT * FROM comics WHERE id = ?', [req.params.id], (err, comic) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!comic) {
      return res.status(404).json({ error: 'Comic not found' });
    }
    res.json(comic);
  });
});

// API: Get comic chapters
router.get('/comics/:id/chapters', (req, res) => {
  db.all('SELECT * FROM chapters WHERE comic_id = ? ORDER BY chapter_number DESC', [req.params.id], (err, chapters) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(chapters);
  });
});

// API: Get latest chapters
router.get('/latest', (req, res) => {
  db.all(`
    SELECT c.*, co.title as comic_title, co.slug as comic_slug
    FROM chapters c
    JOIN comics co ON c.comic_id = co.id
    ORDER BY c.created_at DESC LIMIT 20
  `, (err, chapters) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(chapters);
  });
});

// API: Search comics
router.get('/search', (req, res) => {
  const query = req.query.q;
  if (!query) {
    return res.status(400).json({ error: 'Query parameter required' });
  }

  db.all('SELECT * FROM comics WHERE title LIKE ? OR description LIKE ?', [`%${query}%`, `%${query}%`], (err, comics) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(comics);
  });
});

module.exports = router;
