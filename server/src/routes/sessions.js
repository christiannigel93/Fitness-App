const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const RATINGS = ['too_easy', 'ok', 'too_hard'];

// save a finished (or skipped) workout with what the user actually did
router.post('/', async (req, res, next) => {
  const { planId, dayIndex, completed, rating } = req.body;
  const logs = req.body.logs || [];

  if (rating && !RATINGS.includes(rating)) {
    return res.status(400).json({ error: 'Rating must be too_easy, ok or too_hard' });
  }

  const client = await pool.connect();
  try {
    // make sure the plan belongs to this user
    if (planId) {
      const owner = await client.query('SELECT user_id FROM workout_plans WHERE id = $1', [planId]);
      if (!owner.rows[0] || owner.rows[0].user_id !== req.user.id) {
        return res.status(404).json({ error: 'Plan not found' });
      }
    }

    await client.query('BEGIN');
    const session = await client.query(
      `INSERT INTO workout_sessions (user_id, plan_id, day_index, completed, rating)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.id, planId || null, dayIndex ?? null, completed !== false, rating || null]
    );
    const sessionId = session.rows[0].id;

    for (const log of logs) {
      if (!log.exerciseId) continue;
      await client.query(
        `INSERT INTO exercise_logs (session_id, exercise_id, sets, reps, weight)
         VALUES ($1, $2, $3, $4, $5)`,
        [sessionId, log.exerciseId, log.sets || null, log.reps || null, log.weight || null]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ session: session.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// workout history, newest first
router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT s.id, s.date, s.completed, s.rating, s.day_index,
              (SELECT day_label FROM plan_items WHERE plan_id = s.plan_id AND day_index = s.day_index LIMIT 1) AS day_label,
              COALESCE(
                json_agg(json_build_object('name', e.name, 'sets', l.sets, 'reps', l.reps, 'weight', l.weight)
                         ORDER BY l.id) FILTER (WHERE l.id IS NOT NULL),
                '[]'
              ) AS exercises
       FROM workout_sessions s
       LEFT JOIN exercise_logs l ON l.session_id = s.id
       LEFT JOIN exercises e ON e.id = l.exercise_id
       WHERE s.user_id = $1
       GROUP BY s.id
       ORDER BY s.date DESC, s.id DESC
       LIMIT 50`,
      [req.user.id]
    );
    res.json({ sessions: result.rows });
  } catch (err) {
    next(err);
  }
});

// simple numbers for the statistics on the history page
router.get('/stats', async (req, res, next) => {
  try {
    const totals = await pool.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE completed)::int AS completed,
              COUNT(*) FILTER (WHERE completed AND date >= date_trunc('week', CURRENT_DATE))::int AS this_week
       FROM workout_sessions WHERE user_id = $1`,
      [req.user.id]
    );

    // completed workouts per week for the last 6 weeks
    const weekly = await pool.query(
      `SELECT to_char(w.week, 'YYYY-MM-DD') AS week, COUNT(s.id)::int AS workouts
       FROM generate_series(date_trunc('week', CURRENT_DATE) - interval '5 weeks',
                            date_trunc('week', CURRENT_DATE), interval '1 week') AS w(week)
       LEFT JOIN workout_sessions s
         ON s.user_id = $1 AND s.completed AND date_trunc('week', s.date) = w.week
       GROUP BY w.week
       ORDER BY w.week`,
      [req.user.id]
    );

    res.json({ ...totals.rows[0], weekly: weekly.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
