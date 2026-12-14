// The user's own account: name and profile photo
const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// the photo is resized in the browser before upload, so it's small.
// this limit is just a safety net (350kb)
const MAX_AVATAR_LENGTH = 350000;

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, email, name, role, avatar, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'user not found' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/', async (req, res, next) => {
  const { name, avatar } = req.body;

  if (name !== undefined && !String(name).trim()) {
    return res.status(400).json({ error: 'name cannot be empty' });
  }
  if (avatar) {
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(avatar)) {
      return res.status(400).json({ error: 'The photo must be a png, jpg and webp image' });
    }
    if (avatar.length > MAX_AVATAR_LENGTH) {
      return res.status(400).json({ error: 'The photo is too big' });
    }
  }

  try {
    // COALESCE keeps the old value when a field is not sent.
    // avatar: null in the body means "remove the photo"
    const result = await pool.query(
      `UPDATE users SET
         name = COALESCE($1, name),
         avatar = CASE WHEN $2::boolean THEN $3 ELSE avatar END
       WHERE id = $4
       RETURNING id, email, name, role, avatar, created_at`,
      [name !== undefined ? String(name).trim().slice(0, 80) : null, 'avatar' in req.body, avatar || null, req.user.id]
    );
    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
