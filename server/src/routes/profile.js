const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');
const { getProfile } = require('../queries');
const { createPlan } = require('../planService');

const router = express.Router();
router.use(requireAuth);

const GOALS = ['lose_weight', 'build_muscle', 'endurance', 'general'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];
const MINUTES = [20, 30, 45, 60];
const TYPES = ['strength', 'cardio', 'hiit', 'mobility'];

router.get('/', async (req, res, next) => {
  try {
    const profile = await getProfile(req.user.id);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

router.put('/', async (req, res, next) => {
  const { goal, level, days_per_week, session_minutes } = req.body;
  const preferred = (req.body.preferred_types || []).filter((t) => TYPES.includes(t));
  const equipment = req.body.equipment || [];
  const days = Number(days_per_week);
  const minutes = Number(session_minutes);

  if (!GOALS.includes(goal) || !LEVELS.includes(level)) {
    return res.status(400).json({ error: 'please choose a goal and a level' });
  }
  if (!(days >= 2 && days <= 6) || !MINUTES.includes(minutes)) {
    return res.status(400).json({ error: 'days must be 2-6 and minutes 20, 30, 45 or 60' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO profiles (user_id, goal, level, days_per_week, session_minutes, preferred_types)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id) DO UPDATE SET
         goal = EXCLUDED.goal,
         level = EXCLUDED.level,
         days_per_week = EXCLUDED.days_per_week,
         session_minutes = EXCLUDED.session_minutes,
         preferred_types = EXCLUDED.preferred_types,
         updated_at = NOW()`,
      [req.user.id, goal, level, days, minutes, preferred]
    );

    // simplest way to update the equipment list: delete and insert again
    await client.query('DELETE FROM user_equipment WHERE user_id = $1', [req.user.id]);
    await client.query(
      `INSERT INTO user_equipment (user_id, equipment_id)
       SELECT $1, id FROM equipment WHERE code = ANY($2::text[])`,
      [req.user.id, equipment]
    );

    await client.query('COMMIT');

    // new answers = new plan, made right away
    const plan = await createPlan(req.user.id);
    res.json({ profile: await getProfile(req.user.id), plan });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

module.exports = router;
