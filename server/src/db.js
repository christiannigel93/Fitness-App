const { Pool, types } = require('pg');

// return date columns as plain 'year-month-day' strings
// (otherwise pg turns them into JS Dates and timezones can shift the day)
types.setTypeParser(1082, (value) => value);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  console.error('Unexpected database error', err);
});

module.exports = pool;
