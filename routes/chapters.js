const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Chapter reader (multipage)
router.get('/read/:slug', (req, res) => {
  const slug = req.params.slug;

  db.get(`
    SELECT c.*, co.title as comic_title, co.slug as comic_slug, co.cover_image
    FROM chapters c
    JOIN comics co ON c.comic_id = co.id
    WHERE c.slug = ?
  `, [slug], (err, chapter) => {
    if (!chapter) {
      return res.status(404).render('404', { title: '404' });
    }

    // Increment views
    db.run('UPDATE chapters SET views = views + 1 WHERE id = ?', [chapter.id]);

    // Get previous and next chapters
    db.all(`
      SELECT id, chapter_number, slug
      FROM chapters
      WHERE comic_id = ?
      ORDER BY chapter_number DESC
    `, [chapter.comic_id], (err, allChapters) => {
      const currentIndex = allChapters.findIndex(ch => ch.id === chapter.id);
      const prevChapter = currentIndex > 0 ? allChapters[currentIndex + 1] : null;
      const nextChapter = currentIndex < allChapters.length - 1 ? allChapters[currentIndex - 1] : null;

      // Parse images
      const images = JSON.parse(chapter.images);

      res.render('chapters/reader', {
        title: `${chapter.comic_title} - ${chapter.title}`,
        comic: {
          title: chapter.comic_title,
          slug: chapter.comic_slug,
          cover_image: chapter.cover_image
        },
        chapter: {
          id: chapter.id,
          chapter_number: chapter.chapter_number,
          title: chapter.title,
          slug: chapter.slug
        },
        images: images,
        prevChapter: prevChapter,
        nextChapter: nextChapter,
        allChapters: allChapters
      });
    });
  });
});

module.exports = router;
