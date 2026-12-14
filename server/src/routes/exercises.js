const express = require('express');
const pool = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { loadExercises } = require('../queries');

const router = express.Router();

// equipment list is public, the register/profile form needs it
router.get('/equipment', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT code, label FROM equipment ORDER BY id');
    res.json({ equipment: result.rows });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    res.json({ exercises: await loadExercises() });
  } catch (err) {
    next(err);
  }
});

// admin can add new exercises
router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  const { name, muscle_group, type, difficulty, is_compound, description } = req.body;
  const equipment = req.body.equipment || [];

  if (!name || !muscle_group || !type || !difficulty) {
    return res.status(400).json({ error: 'name, muscle_group, type and difficulty are required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `INSERT INTO exercises (name, muscle_group, type, difficulty, is_compound, description)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [name, muscle_group, type, difficulty, !!is_compound, description || null]
    );
    const id = result.rows[0].id;
    await client.query(
      `INSERT INTO exercise_equipment (exercise_id, equipment_id)
       SELECT $1, id FROM equipment WHERE code = ANY($2::text[])`,
      [id, equipment]
    );
    await client.query('COMMIT');
    res.status(201).json({ id });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An exercise with this name already exists' });
    }
    next(err);
  } finally {
    client.release();
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await pool.query('DELETE FROM exercises WHERE id = $1', [req.params.id]);
    res.status(204).end();
  } catch (err) {
    // exercise is used in someone's plan or log
    if (err.code === '23503') {
      return res.status(409).json({ error: 'This exercise is used in plans and cannot be deleted' });
    }
    next(err);
  }
});

module.exports = router;
