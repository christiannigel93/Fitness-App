// Sets, reps and rest for an exercise, based on the user's goal and level.
// Numbers are taken from the ACSM resistance training guidelines (2009):
//   muscle growth  -> moderate reps (8-12), 1-2 min rest
//   endurance      -> high reps (15-20+), short rest
//   novices        -> fewer sets to start with

const BY_GOAL = {
  build_muscle: { sets: 3, reps: '8-12', rest: 90 },
  lose_weight: { sets: 3, reps: '12-15', rest: 45 },
  endurance: { sets: 3, reps: '15-20', rest: 30 },
  general: { sets: 3, reps: '10-12', rest: 60 },
};

// exercises you hold instead of repeating
const HOLDS = /plank|hold|wall sit/i;

function prescription(exercise, profile) {
  if (exercise.type === 'mobility') {
    return { sets: 1, reps: '60 sec', restSeconds: 0 };
  }
  if (exercise.type === 'cardio') {
    const minutes = profile.session_minutes >= 45 ? 15 : 10;
    return { sets: 1, reps: `${minutes} min`, restSeconds: 0 };
  }
  if (exercise.type === 'hiit') {
    return { sets: profile.level === 'beginner' ? 4 : 6, reps: '30 sec on / 30 sec off', restSeconds: 0 };
  }

  const base = BY_GOAL[profile.goal] || BY_GOAL.general;
  let sets = base.sets;
  if (profile.level === 'beginner') sets = 2;
  if (profile.level === 'advanced' && profile.goal === 'build_muscle') sets = 4;

  let reps = base.reps;
  if (HOLDS.test(exercise.name)) {
    reps = profile.level === 'beginner' ? '20 sec' : '40 sec';
  }

  return { sets, reps, restSeconds: base.rest };
}

module.exports = { prescription };
