// Safety filters - these run before any recommendation method (A or B),
// so the user never gets an exercise they can't do or that is too hard.

const LEVELS = { beginner: 1, intermediate: 2, advanced: 3 };

function hasEquipmentFor(exercise, userEquipment) {
  // bodyweight exercises have an empty list, so they always pass
  return (exercise.equipment || []).every((item) => userEquipment.includes(item));
}

function filterExercises(exercises, profile) {
  const maxDifficulty = LEVELS[profile.level] || 1;
  const userEquipment = profile.equipment || [];

  return exercises.filter(
    (e) => e.difficulty <= maxDifficulty && hasEquipmentFor(e, userEquipment)
  );
}

module.exports = { filterExercises, hasEquipmentFor, LEVELS };
