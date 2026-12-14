// Creating and reading plans. Used by the plans routes and by the profile
// route (a new plan is made automatically when the profile changes).

const pool = require('./db');
const { getProfile, loadExercises } = require('./queries');
const { recommendRuleBased } = require('./recommender/ruleBased');

async function createPlan(userId, variant = 0) {
  const profile = await getProfile(userId);
  if (!profile) return null;

  const exercises = await loadExercises();
  const plan = recommendRuleBased(profile, exercises, { variant });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // date_trunc('week') gives the Monday of the current week
    const saved = await client.query(
      `INSERT INTO workout_plans (user_id, method, variant, split_name, week_start)
       VALUES ($1, $2, $3, $4, date_trunc('week', CURRENT_DATE)::date)
       RETURNING id`,
      [userId, plan.method, variant, plan.splitName]
    );
    const planId = saved.rows[0].id;

    for (const day of plan.days) {
      for (let i = 0; i < day.items.length; i++) {
        const item = day.items[i];
        await client.query(
          `INSERT INTO plan_items (plan_id, day_index, day_label, position, exercise_id, sets, reps, rest_seconds)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [planId, day.dayIndex, day.label, i, item.exerciseId, item.sets, item.reps, item.restSeconds]
        );
      }
    }
    await client.query('COMMIT');

    const savedPlan = await readPlan(planId);
    return { ...savedPlan, notes: plan.notes };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// reads a saved plan back in the same shape the recommender returns,
// plus which days were already done
async function readPlan(planId) {
  const planResult = await pool.query(
    `SELECT *, week_start = date_trunc('week', CURRENT_DATE)::date AS is_this_week
     FROM workout_plans WHERE id = $1`,
    [planId]
  );
  const plan = planResult.rows[0];
  if (!plan) return null;

  const items = await pool.query(
    `SELECT pi.*, e.name, e.muscle_group, e.type, e.difficulty, e.is_compound,
            COALESCE(array_agg(q.label) FILTER (WHERE q.label IS NOT NULL), '{}') AS equipment
     FROM plan_items pi
     JOIN exercises e ON e.id = pi.exercise_id
     LEFT JOIN exercise_equipment x ON x.exercise_id = e.id
     LEFT JOIN equipment q ON q.id = x.equipment_id
     WHERE pi.plan_id = $1
     GROUP BY pi.id, e.id
     ORDER BY pi.day_index, pi.position`,
    [planId]
  );

  const done = await pool.query(
    'SELECT DISTINCT day_index, completed FROM workout_sessions WHERE plan_id = $1',
    [planId]
  );

  const days = [];
  for (const row of items.rows) {
    let day = days.find((d) => d.dayIndex === row.day_index);
    if (!day) {
      const session = done.rows.find((s) => s.day_index === row.day_index);
      day = {
        dayIndex: row.day_index,
        label: row.day_label,
        status: session ? (session.completed ? 'done' : 'skipped') : 'todo',
        items: [],
      };
      days.push(day);
    }
    day.items.push({
      id: row.id,
      exerciseId: row.exercise_id,
      name: row.name,
      muscleGroup: row.muscle_group,
      type: row.type,
      difficulty: row.difficulty,
      equipment: row.equipment,
      sets: row.sets,
      reps: row.reps,
      restSeconds: row.rest_seconds,
    });
  }

  return {
    id: plan.id,
    method: plan.method,
    variant: plan.variant,
    splitName: plan.split_name,
    weekStart: plan.week_start,
    isThisWeek: plan.is_this_week,
    createdAt: plan.created_at,
    days,
  };
}

async function latestPlan(userId) {
  const result = await pool.query(
    'SELECT id FROM workout_plans WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 1',
    [userId]
  );
  return result.rows[0] ? readPlan(result.rows[0].id) : null;
}

module.exports = { createPlan, readPlan, latestPlan };
