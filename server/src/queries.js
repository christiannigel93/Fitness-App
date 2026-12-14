// Queries used by more than one route

const pool = require('./db');

// returns the profile + equipment codes, or null if the user hasn't filled it in yet
async function getProfile(userId) {
  const result = await pool.query('SELECT * FROM profiles WHERE user_id = $1', [userId]);
  if (result.rows.length === 0) return null;

  const eq = await pool.query(
    `SELECT e.code FROM user_equipment ue
     JOIN equipment e ON e.id = ue.equipment_id
     WHERE ue.user_id = $1`,
    [userId]
  );
  return { ...result.rows[0], equipment: eq.rows.map((r) => r.code) };
}

// every exercise with the list of equipment it needs
async function loadExercises() {
  const result = await pool.query(
    `SELECT e.id, e.name, e.muscle_group, e.type, e.difficulty, e.is_compound, e.description,
            COALESCE(array_agg(q.code) FILTER (WHERE q.code IS NOT NULL), '{}') AS equipment
     FROM exercises e
     LEFT JOIN exercise_equipment x ON x.exercise_id = e.id
     LEFT JOIN equipment q ON q.id = x.equipment_id
     GROUP BY e.id
     ORDER BY e.muscle_group, e.name`
  );
  return result.rows;
}

module.exports = { getProfile, loadExercises };
