
const { filterExercises, LEVELS } = require('./filters');
const { SPLITS } = require('./splits');
const { prescription } = require('./prescription');
const EXERCISES_PER_SESSION = { 20: 3, 30: 4, 45: 5, 60: 6 };
const MAX_HARD_PER_SESSION = { beginner: 6, intermediate: 2, advanced: 2 };
const NOT_RECOVERY_LIMITED = ['cardio', 'mobility'];
const BACKUP_GROUP = {
  biceps: 'back',
  triceps: 'chest',
  hamstrings: 'glutes',
  glutes: 'hamstrings',
  shoulders: 'chest',
  back: 'core',
};
function recommendRuleBased(profile, allExercises, options = {}) {
  const variant = options.variant || 0;
  const available = filterExercises(allExercises, profile);
  const split = SPLITS[profile.days_per_week];
  if (!split) {
    throw new Error('days_per_week must be between 2 and 6');
  }
  const slots = EXERCISES_PER_SESSION[profile.session_minutes] || 4;
  const prefs = profile.preferred_types || [];
  const wantsCardio =
    profile.goal === 'lose_weight' ||
    profile.goal === 'endurance' ||
    prefs.includes('cardio') ||
    prefs.includes('hiit');

  const usedThisWeek = new Set();
  let slotNumber = 0;
  const groupsByDay = {}; // dayIndex 
  const notes = [];
  const days = [];
  for (const day of split.days) {
    let groups = day.groups.slice(0, slots);
    // fat loss , endurance: last slot becomes cardio (only if there is room)
    if (wantsCardio && slots >= 4) {
      groups[groups.length - 1] = 'cardio';
    }

    // recovery rule don't train a muscle group that was trained yesterday
    const yesterday = groupsByDay[day.dayIndex - 1] || [];
    const taken = new Set(groups);
    groups = groups.map((group) => {
      if (NOT_RECOVERY_LIMITED.includes(group) || !yesterday.includes(group)) {
        return group;
      }
      const swap = day.groups.find(
        (g) => !yesterday.includes(g) && !taken.has(g) && !NOT_RECOVERY_LIMITED.includes(g)
      );
      if (swap) taken.add(swap);
      notes.push(
        `${day.label}: ${group} was trained the day before, replaced with ${swap || 'mobility'}.`
      );
      return swap || 'mobility';
    });
    const items = [];
    const usedToday = new Set();
    let hardCount = 0;
    const topDifficulty = LEVELS[profile.level];
    for (const group of groups) {
      const opts = {
        usedToday,
        usedThisWeek,
        prefersHiit: prefs.includes('hiit'),
        allowHard: hardCount < MAX_HARD_PER_SESSION[profile.level],
        topDifficulty,
        variant,
        slotNumber: slotNumber++,
      };
      let exercise = pickExercise(available, group, opts);
  
      const backup = BACKUP_GROUP[group];
      if (!exercise && backup && !yesterday.includes(backup)) {
        exercise = pickExercise(available, backup, opts);
      }
      if (!exercise) {
        notes.push(`${day.label}: no suitable ${group} exercise found (equipment or intensity limit), slot skipped.`);
        continue;
      }
      if (exercise.difficulty === topDifficulty && topDifficulty > 1) hardCount++;
      usedToday.add(exercise.id);
      usedThisWeek.add(exercise.id);
      items.push({
        exerciseId: exercise.id,
        name: exercise.name,
        muscleGroup: exercise.muscle_group,
        ...prescription(exercise, profile),
      });
    }
    //short stretch 
    if (prefs.includes('mobility')) {
      const stretch = pickExercise(available, 'mobility', {
        usedToday,
        usedThisWeek,
        allowHard: true,
        topDifficulty,
      });
      if (stretch) {
        usedThisWeek.add(stretch.id);
        items.push({
          exerciseId: stretch.id,
          name: stretch.name,
          muscleGroup: 'mobility',
          ...prescription(stretch, profile),
        });
      }
    }
    groupsByDay[day.dayIndex] = items.map((i) => i.muscleGroup);
    days.push({ dayIndex: day.dayIndex, label: day.label, items });
  }

  return { method: 'A', splitName: split.name, days, notes };
}
function pickExercise(exercises, group, opts) {
  let candidates = exercises.filter(
    (e) => e.muscle_group === group && !opts.usedToday.has(e.id)
  );
  if (group === 'cardio') {
    const wanted = opts.prefersHiit ? 'hiit' : 'cardio';
    const byType = candidates.filter((e) => e.type === wanted);
    if (byType.length) candidates = byType;
  }
  if (!opts.allowHard) {
    candidates = candidates.filter((e) => e.difficulty < opts.topDifficulty);
  }
  const fresh = candidates.filter((e) => !opts.usedThisWeek.has(e.id));
  if (fresh.length) candidates = fresh;

  if (!candidates.length) return null;
  candidates.sort(
    (a, b) =>
      Number(b.is_compound) - Number(a.is_compound) ||
      b.difficulty - a.difficulty ||
      a.id - b.id
  );
  if (!opts.variant) return candidates[0];
  const top = Math.min(3, candidates.length);
  return candidates[(opts.variant + (opts.slotNumber || 0)) % top];
}

module.exports = { recommendRuleBased };
