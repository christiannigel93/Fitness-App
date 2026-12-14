// Gives an existing user the admin role.
// Usage: npm run make-admin -- someone@example.com

require('dotenv').config();
const pool = require('../src/db');

const email = process.argv[2];
if (!email) {
  console.log('Usage: npm run make-admin -- someone@example.com');
  process.exit(1);
}

pool
  .query("UPDATE users SET role = 'admin' WHERE email = $1 RETURNING id", [email.toLowerCase()])
  .then((result) => {
    if (result.rowCount === 0) console.log('No user with that email. Register first.');
    else console.log(`${email} is now an admin.`);
  })
  .catch((err) => console.error(err.message))
  .finally(() => pool.end());
