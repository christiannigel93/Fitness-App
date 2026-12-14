// Creates all tables and fills in the exercise list.
// Usage: npm run db:setup
// Careful: it deletes existing data and starts fresh.

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../src/db');

async function run() {
  const schema = fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8');
  const seed = fs.readFileSync(path.join(__dirname, '../db/seed.sql'), 'utf8');

  console.log('Creating tables...');
  await pool.query(schema);
  console.log('Adding exercises...');
  await pool.query(seed);

  const count = await pool.query('SELECT COUNT(*) FROM exercises');
  console.log(`Done. ${count.rows[0].count} exercises in the database.`);
}

run()
  .catch((err) => {
    console.error('Database setup failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
