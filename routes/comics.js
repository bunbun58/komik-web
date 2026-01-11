const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Homepage
router.get('/', (req, res) => {
  // Get featured comics
  db.all('SELECT * FROM comics ORDER BY views DESC LIMIT 6', (err, featuredComics) => {
    // Get latest updates
    db.all(`
      SELECT c.*, co.title as comic_title, co.slug as comic_slug, co.cover_image
      FROM chapters c
      JOIN comics co ON c.comic_id = co.id
      ORDER BY c.created_at DESC LIMIT 20
    `, (err, latestChapters) => {
      // Get popular comics
      db.all('SELECT * FROM comics ORDER BY rating DESC LIMIT 10', (err, popularComics) => {
        res.render('index', {
          title: 'Home',
          featured: featuredComics || [],
          latest: latestChapters || [],
          popular: popularComics || []
        });
      });
    });
  });
});

// All comics / projects
router.get('/projects', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 20;
  const offset = (page - 1) * limit;

  db.all('SELECT * FROM comics ORDER BY title ASC LIMIT ? OFFSET ?', [limit, offset], (err, comics) => {
    db.get('SELECT COUNT(*) as total FROM comics', (err, count) => {
      const totalPages = Math.ceil(count.total / limit);
      res.render('comics/projects', {
        title: 'All Projects',
        comics: comics || [],
        currentPage: page,
        totalPages: totalPages
      });
    });
  });
});

// Comic detail page
router.get('/comic/:slug', (req, res) => {
  const slug = req.params.slug;

  db.get('SELECT * FROM comics WHERE slug = ?', [slug], (err, comic) => {
    if (!comic) {
      return res.status(404).render('404', { title: '404' });
    }

    // Increment views
    db.run('UPDATE comics SET views = views + 1 WHERE id = ?', [comic.id]);

    // Get chapters
    db.all('SELECT * FROM chapters WHERE comic_id = ? ORDER BY chapter_number DESC', [comic.id], (err, chapters) => {
      res.render('comics/detail', {
        title: comic.title,
        comic: comic,
        chapters: chapters || []
      });
    });
  });
});

// Search
router.get('/search', (req, res) => {
  const query = req.query.q || '';

  if (!query) {
    return res.redirect('/');
  }

  db.all('SELECT * FROM comics WHERE title LIKE ? OR description LIKE ?', [`%${query}%`, `%${query}%`], (err, comics) => {
    res.render('comics/search', {
      title: `Search: ${query}`,
      query: query,
      comics: comics || []
    });
  });
});

// Genre filter
router.get('/genre/:genre', (req, res) => {
  const genre = req.params.genre;

  db.all("SELECT * FROM comics WHERE genres LIKE ?", [`%${genre}%`], (err, comics) => {
    res.render('comics/genre', {
      title: `Genre: ${genre}`,
      genre: genre,
      comics: comics || []
    });
  });
});

module.exports = router;
