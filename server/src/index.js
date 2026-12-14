require('dotenv').config();

const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const exerciseRoutes = require('./routes/exercises');
const planRoutes = require('./routes/plans');
const sessionRoutes = require('./routes/sessions');
const meRoutes = require('./routes/me');

if (!process.env.JWT_SECRET || !process.env.DATABASE_URL) {
  console.error('Missing JWT_SECRET or DATABASE_URL. Did you create the .env file?');
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' })); // a bit bigger than default for profile photos

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/exercises', exerciseRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/me', meRoutes);

// anything that wasn't caught in the routes ends up here
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`FitPlan API running on http://localhost:${port}`);
});
