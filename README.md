# FitPlan – Personalized Workout Recommendation System

**Thesis Project:** *Design and Development of a Personalized Workout Recommendation System for a Web-Based Fitness Application*

FitPlan is a web-based fitness application that generates personalized weekly workout plans based on a user's fitness goal, experience level, available equipment, preferred workout types, training days, and session duration.

Users can also record completed workouts, track their training history, and monitor their progress.

**Current Status:** The rule-based recommendation system (Method A) is implemented and working, including its safety rules. Method B (weighted scoring using workout history and user ratings) is the next development stage.

## Features

- User registration and login using JWT authentication.
- Password hashing with bcrypt.
- User profile management, including name, profile photo, and training preferences.
- Automatic weekly workout plan generation when the profile is saved and at the beginning of a new week.
- Alternative workout plan generation through the "Show another version" feature.
- Workout logging, including sets, repetitions, weight, and perceived difficulty.
- Ability to mark workouts as skipped.
- Workout history and basic progress statistics.
- Responsive interface for desktop, tablets, and mobile devices.
- Mobile bottom navigation and responsive forms.

> **Disclaimer:** FitPlan provides general fitness recommendations. It is not intended for medical, rehabilitation, or injury-related decisions.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 18 |
| Build Tool | Vite |
| Routing | React Router |
| Icons | Lucide |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Authentication | JWT |
| Password Security | bcrypt |

## Project Structure

```text
fitplan/
├── client/
│   └── src/
│       ├── pages/
│       │   ├── Login
│       │   ├── Register
│       │   ├── Profile
│       │   ├── Plan
│       │   ├── LogWorkout
│       │   └── History
│       ├── components/
│       │   ├── Navbar
│       │   └── Avatar
│       ├── api.js
│       ├── AuthContext.jsx
│       └── styles.css
│
└── server/
    ├── db/
    │   ├── schema.sql
    │   └── seed.sql
    ├── scripts/
    ├── src/
    │   ├── routes/
    │   │   ├── auth
    │   │   ├── me
    │   │   ├── profile
    │   │   ├── exercises
    │   │   ├── plans
    │   │   └── sessions
    │   ├── planService.js
    │   ├── middleware/
    │   └── recommender/
    └── test/
```

## Installation and Setup (Windows 10/11)

Follow these instructions to install and run FitPlan on a Windows computer.

### 1. Install the Required Software

Download and install the following:

**Node.js (LTS)**

Download: https://nodejs.org/

Node.js includes npm, which is required to install project dependencies.

**PostgreSQL**

Download: https://www.postgresql.org/download/windows/

During installation:
- Select the PostgreSQL Server and Command Line Tools.
- Keep the default port `5432`.
- Set a password for the `postgres` database user.
- Remember the password because it will be needed when configuring the backend.

**Git (Optional)**

Download: https://git-scm.com/downloads

Git is useful for cloning and managing the project.

After installation, open PowerShell or Command Prompt and verify Node.js and npm:

```powershell
node -v
npm -v
```

### 2. Create the PostgreSQL Database

Open SQL Shell (psql) from the Windows Start Menu or open PowerShell and run:

```powershell
psql -U postgres
```

Enter the PostgreSQL password you created during installation.

Create the FitPlan database:

```sql
CREATE DATABASE fitplan;
```

Exit PostgreSQL:

```sql
\q
```

Alternatively, you can use pgAdmin to create a database named `fitplan`.

### 3. Configure the Backend

Open PowerShell or Command Prompt and navigate to the project directory:

```powershell
cd fitplan\server
```

Install the backend dependencies:

```powershell
npm install
```

Locate the `.env.example` file in the server directory.

Create a copy named `.env` and configure it as follows:

```env
PORT=4000
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/fitplan
JWT_SECRET=your-long-random-secret-key
```

Replace `YOUR_PASSWORD` with your PostgreSQL password.

**Important:** Do not share your `.env` file or commit it to a public repository.

Initialize the database and load the exercise records:

```powershell
npm run db:setup
```

Start the backend:

```powershell
npm run dev
```

The server should display:

```text
FitPlan API running on http://localhost:4000
```

Keep this terminal open while using the application.

### 4. Configure the Frontend

Open a second PowerShell or Command Prompt window.

Navigate to the frontend directory:

```powershell
cd fitplan\client
```

Install the frontend dependencies:

```powershell
npm install
```

Start the frontend development server:

```powershell
npm run dev
```

Open your browser and visit:

http://localhost:5173

You can now register an account, log in, and configure your fitness profile.

### 5. Create an Administrator Account (Optional)

FitPlan supports two user roles:

- **User:** Can manage their profile, receive workout recommendations, and record workouts.
- **Admin:** Can manage exercises through the API.

First, register a normal account through the application.

Then open another terminal and navigate to the backend directory:

```powershell
cd fitplan\server
```

Run:

```powershell
npm run make-admin -- your@email.com
```

Replace the email with the email address used during registration.

Log out and log back in to refresh your authentication token and activate the administrator role.

## Running the Tests

Navigate to the server directory:

```powershell
cd fitplan\server
```

Run:

```powershell
npm test
```

The tests evaluate the recommendation system using 720 different user profiles, with three additional plan versions generated for each profile.

The tests verify that:

- No exercise requires equipment the user does not have.
- No exercise exceeds the user's experience level.
- The same muscle group is not trained on consecutive days.
- A maximum of two exercises at the user's highest permitted difficulty are included in one session.
- Each plan contains the correct number of training days.
- Exercises are not repeated within the same session.
- Identical profiles consistently generate identical plans.

## How the Recommendation System Works (Method A)

The recommendation logic is located in:

`server/src/recommender/`

Method A uses a rule-based approach to generate personalized workout plans.

### 1. Safety Filters (`filters.js`)

Exercises are filtered according to:
- Equipment available to the user.
- User's experience level.

Exercises requiring unavailable equipment or exceeding the user's level are excluded.

### 2. Weekly Workout Split (`splits.js`)

The training schedule is selected according to the number of available training days.

| Training Days | Workout Split |
|---|---|
| 2–3 days | Full Body |
| 4 days | Upper / Lower |
| 5 days | Push / Pull / Legs + Upper / Lower |
| 6 days | Push / Pull / Legs (twice) |

### 3. Exercises Per Session

The number of exercises depends on the selected session duration.

| Session Duration | Number of Exercises |
|---|---|
| 20 minutes | 3 |
| 30 minutes | 4 |
| 45 minutes | 5 |
| 60 minutes | 6 |

Each training day has prioritized muscle groups. The recommender selects the required number of groups according to the session duration.

### 4. Fitness Goal

For weight loss and endurance goals, or when the user prefers cardio or HIIT, the final exercise slot is assigned to cardio.

### 5. Muscle Recovery Rule

The system prevents the same muscle group from being trained on consecutive days by replacing conflicting muscle groups with alternatives.

### 6. Intensity Rule

A maximum of two exercises at the user's highest permitted difficulty level are allowed per session.

### 7. Exercise Selection

Exercises are selected using the following priorities:

1. Compound exercises are prioritized.
2. The hardest exercise permitted by the user's experience level is preferred.
3. Exercises not already used during the current week are prioritized to improve workout variety.
4. If a muscle group has no suitable exercises, a related muscle group is selected as an alternative.

### 8. Alternative Plan Versions

The system supports multiple versions of a workout plan.

- Version 1 selects the highest-ranked exercise for each slot.
- Other versions rotate among the top three available exercise choices.

All generated versions continue to respect the safety and recovery rules.

### 9. Sets, Repetitions, and Rest (`prescription.js`)

Sets, repetitions, and rest periods are determined by the user's fitness goal and experience level.

The prescription logic follows the project's implementation of ACSM resistance training guidelines.

## API Documentation

All API endpoints use the `/api` prefix.

Endpoints marked **Login Required** require the following HTTP header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new account and receive a token. |
| POST | `/api/auth/login` | Public | Authenticate and receive a token. |
| GET | `/api/me` | Login Required | Retrieve account information. |
| PUT | `/api/me` | Login Required | Update name or profile photo. |
| GET | `/api/profile` | Login Required | Retrieve the training profile. |
| PUT | `/api/profile` | Login Required | Save the training profile and generate a new plan. |
| GET | `/api/exercises/equipment` | Public | Retrieve available equipment. |
| GET | `/api/exercises` | Login Required | Retrieve exercises. |
| POST | `/api/exercises` | Admin | Add a new exercise. |
| DELETE | `/api/exercises/:id` | Admin | Delete an exercise. |
| GET | `/api/plans/current` | Login Required | Retrieve the current week's workout plan. |
| POST | `/api/plans/generate` | Login Required | Generate another version of the plan. |
| POST | `/api/sessions` | Login Required | Record a completed or skipped workout. |
| GET | `/api/sessions` | Login Required | Retrieve workout history. |
| GET | `/api/sessions/stats` | Login Required | Retrieve progress statistics. |

## Future Development

### Method B: Weighted Scoring Recommendation System

The next development stage involves implementing a weighted scoring recommendation algorithm.

Unlike Method A, which primarily uses predefined rules, Method B will consider additional user-specific information, including:

- Previous workout history.
- Exercise completion frequency.
- User ratings and feedback.
- Exercise preferences.
- Historical workout performance.

The system will calculate scores for suitable exercises and rank them according to their relevance to the user's profile and training history.

### Evaluation

Method A and Method B will be evaluated using the same test profiles to compare their recommendation performance.

The evaluation will consider:
- Recommendation relevance.
- Personalization.
- Workout variety.
- Safety-rule compliance.
- User preference satisfaction.

### Additional Improvements

- More detailed progress statistics.
- Improved workout performance tracking.
- Enhanced recommendation personalization.
- Additional exercise and workout categories.

---

**Project:** FitPlan  
**Type:** Web-Based Fitness Application  
**Purpose:** Academic Thesis Project  
**Recommendation Approaches:** Rule-Based Recommendation (Method A) and Weighted Scoring Recommendation (Method B)
