-- FitPlan database schema
-- Running this file again drops everything and starts clean.

DROP TABLE IF EXISTS exercise_logs, workout_sessions, plan_items, workout_plans,
  exercise_equipment, exercises, user_equipment, equipment, profiles, users CASCADE;

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  name          VARCHAR(80),
  password_hash VARCHAR(255) NOT NULL,
  avatar        TEXT,         -- small profile picture stored as a data URL
  role          VARCHAR(10)  NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE profiles (
  user_id         INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  goal            VARCHAR(20) NOT NULL CHECK (goal IN ('lose_weight', 'build_muscle', 'endurance', 'general')),
  level           VARCHAR(20) NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  days_per_week   SMALLINT    NOT NULL CHECK (days_per_week BETWEEN 2 AND 6),
  session_minutes SMALLINT    NOT NULL CHECK (session_minutes IN (20, 30, 45, 60)),
  preferred_types TEXT[]      NOT NULL DEFAULT '{}',
  updated_at      TIMESTAMP   NOT NULL DEFAULT NOW()
);

CREATE TABLE equipment (
  id    SERIAL PRIMARY KEY,
  code  VARCHAR(30)  NOT NULL UNIQUE,
  label VARCHAR(60)  NOT NULL
);

-- which equipment each user has
CREATE TABLE user_equipment (
  user_id      INTEGER REFERENCES users(id) ON DELETE CASCADE,
  equipment_id INTEGER REFERENCES equipment(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, equipment_id)
);

CREATE TABLE exercises (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(100) NOT NULL UNIQUE,
  muscle_group VARCHAR(20)  NOT NULL,
  type         VARCHAR(20)  NOT NULL CHECK (type IN ('strength', 'cardio', 'hiit', 'mobility')),
  difficulty   SMALLINT     NOT NULL CHECK (difficulty BETWEEN 1 AND 3),
  is_compound  BOOLEAN      NOT NULL DEFAULT FALSE,
  description  TEXT
);

-- equipment needed for an exercise (an exercise can need more than one thing)
CREATE TABLE exercise_equipment (
  exercise_id  INTEGER REFERENCES exercises(id) ON DELETE CASCADE,
  equipment_id INTEGER REFERENCES equipment(id) ON DELETE CASCADE,
  PRIMARY KEY (exercise_id, equipment_id)
);

CREATE TABLE workout_plans (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method     VARCHAR(10) NOT NULL DEFAULT 'A',
  variant    SMALLINT    NOT NULL DEFAULT 0,  -- 0 = best match, 1+ = alternative versions
  split_name VARCHAR(40) NOT NULL,
  week_start DATE        NOT NULL,
  created_at TIMESTAMP   NOT NULL DEFAULT NOW()
);

CREATE TABLE plan_items (
  id           SERIAL PRIMARY KEY,
  plan_id      INTEGER     NOT NULL REFERENCES workout_plans(id) ON DELETE CASCADE,
  day_index    SMALLINT    NOT NULL,  -- 0 = Monday ... 6 = Sunday
  day_label    VARCHAR(30) NOT NULL,
  position     SMALLINT    NOT NULL,
  exercise_id  INTEGER     NOT NULL REFERENCES exercises(id),
  sets         SMALLINT    NOT NULL,
  reps         VARCHAR(20) NOT NULL,  -- text because of ranges like "8-12" or "30 sec"
  rest_seconds SMALLINT    NOT NULL,
  score        NUMERIC(6,3)           -- only used by method B later
);

CREATE TABLE workout_sessions (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id    INTEGER  REFERENCES workout_plans(id) ON DELETE SET NULL,
  day_index  SMALLINT,
  date       DATE     NOT NULL DEFAULT CURRENT_DATE,
  completed  BOOLEAN  NOT NULL DEFAULT TRUE,
  rating     VARCHAR(10) CHECK (rating IN ('too_easy', 'ok', 'too_hard'))
);

CREATE TABLE exercise_logs (
  id          SERIAL PRIMARY KEY,
  session_id  INTEGER NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  exercise_id INTEGER NOT NULL REFERENCES exercises(id),
  sets        SMALLINT,
  reps        SMALLINT,
  weight      NUMERIC(6,2)
);

CREATE INDEX idx_plans_user ON workout_plans(user_id);
CREATE INDEX idx_sessions_user ON workout_sessions(user_id, date);
