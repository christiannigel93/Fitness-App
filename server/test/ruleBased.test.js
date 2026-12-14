// Run with: npm test
// Uses Node's built-in test runner, no extra packages needed.

const test = require('node:test');
const assert = require('node:assert');
const exercises = require('./exercises.json');
const { recommendRuleBased } = require('../src/recommender/ruleBased');
const { LEVELS } = require('../src/recommender/filters');

const byId = new Map(exercises.map((e) => [e.id, e]));

const EQUIPMENT_SETS = {
  none: [],
  home: ['dumbbells', 'bands'],
  gym: ['dumbbells', 'barbell', 'bench', 'pullup_bar', 'bands', 'kettlebell', 'machines'],
};

// every combination of goal, level, days, minutes and equipment
function allProfiles() {
  const list = [];
  for (const goal of ['lose_weight', 'build_muscle', 'endurance', 'general'])
    for (const level of ['beginner', 'intermediate', 'advanced'])
      for (const days of [2, 3, 4, 5, 6])
        for (const minutes of [20, 30, 45, 60])
          for (const [eqName, equipment] of Object.entries(EQUIPMENT_SETS))
            list.push({
              goal,
              level,
              days_per_week: days,
              session_minutes: minutes,
              preferred_types: [],
              equipment,
              eqName,
            });
  return list;
}

test('never suggests an exercise the user has no equipment for', () => {
  for (const profile of allProfiles()) {
    const plan = recommendRuleBased(profile, exercises);
    for (const day of plan.days)
      for (const item of day.items) {
        const needed = byId.get(item.exerciseId).equipment;
        for (const thing of needed) assert.ok(profile.equipment.includes(thing), `${item.name} needs ${thing}`);
      }
  }
});

test('never suggests an exercise above the user level', () => {
  for (const profile of allProfiles()) {
    const plan = recommendRuleBased(profile, exercises);
    for (const day of plan.days)
      for (const item of day.items)
        assert.ok(byId.get(item.exerciseId).difficulty <= LEVELS[profile.level]);
  }
});

test('the same muscle group is not trained on two days in a row', () => {
  for (const profile of allProfiles()) {
    const plan = recommendRuleBased(profile, exercises);
    const groupsOnDay = {};
    for (const day of plan.days) groupsOnDay[day.dayIndex] = day.items.map((i) => i.muscleGroup);

    for (const day of plan.days) {
      const yesterday = groupsOnDay[day.dayIndex - 1] || [];
      for (const item of day.items) {
        if (['cardio', 'mobility'].includes(item.muscleGroup)) continue;
        assert.ok(!yesterday.includes(item.muscleGroup), `${day.label}: ${item.muscleGroup} two days in a row`);
      }
    }
  }
});

test('number of training days matches the profile', () => {
  for (const profile of allProfiles()) {
    const plan = recommendRuleBased(profile, exercises);
    assert.strictEqual(plan.days.length, profile.days_per_week);
  }
});

test('no exercise is repeated inside one session', () => {
  for (const profile of allProfiles()) {
    const plan = recommendRuleBased(profile, exercises);
    for (const day of plan.days) {
      const ids = day.items.map((i) => i.exerciseId);
      assert.strictEqual(new Set(ids).size, ids.length);
    }
  }
});

test('at most 2 exercises at the top difficulty per session (intermediate/advanced)', () => {
  for (const profile of allProfiles()) {
    if (profile.level === 'beginner') continue;
    const plan = recommendRuleBased(profile, exercises);
    for (const day of plan.days) {
      const hard = day.items.filter((i) => byId.get(i.exerciseId).difficulty === LEVELS[profile.level]);
      assert.ok(hard.length <= 2, `${day.label} has ${hard.length} hard exercises`);
    }
  }
});

test('a full gym 3-day plan has both chest and back work every session', () => {
  const plan = recommendRuleBased(
    { goal: 'build_muscle', level: 'intermediate', days_per_week: 3, session_minutes: 45, equipment: EQUIPMENT_SETS.gym },
    exercises
  );
  for (const day of plan.days) {
    const groups = day.items.map((i) => i.muscleGroup);
    assert.ok(groups.includes('chest') && groups.includes('back'));
  }
});

test('weight loss plans include cardio', () => {
  const plan = recommendRuleBased(
    { goal: 'lose_weight', level: 'beginner', days_per_week: 3, session_minutes: 30, equipment: [] },
    exercises
  );
  for (const day of plan.days) assert.ok(day.items.some((i) => i.muscleGroup === 'cardio'));
});

test('plan variations follow the same safety rules', () => {
  for (const profile of allProfiles()) {
    for (const variant of [1, 2, 3]) {
      const plan = recommendRuleBased(profile, exercises, { variant });
      const groupsOnDay = {};
      for (const day of plan.days) groupsOnDay[day.dayIndex] = day.items.map((i) => i.muscleGroup);

      for (const day of plan.days) {
        const ids = day.items.map((i) => i.exerciseId);
        assert.strictEqual(new Set(ids).size, ids.length);
        for (const item of day.items) {
          const ex = byId.get(item.exerciseId);
          assert.ok(ex.difficulty <= LEVELS[profile.level]);
          for (const thing of ex.equipment) assert.ok(profile.equipment.includes(thing));
          if (!['cardio', 'mobility'].includes(item.muscleGroup)) {
            assert.ok(!(groupsOnDay[day.dayIndex - 1] || []).includes(item.muscleGroup));
          }
        }
      }
    }
  }
});

test('a new variation actually changes the plan', () => {
  const profile = { goal: 'build_muscle', level: 'intermediate', days_per_week: 4, session_minutes: 45, equipment: EQUIPMENT_SETS.gym };
  const names = (p) => p.days.flatMap((d) => d.items.map((i) => i.name)).join();
  const base = recommendRuleBased(profile, exercises);
  const next = recommendRuleBased(profile, exercises, { variant: 1 });
  assert.notStrictEqual(names(base), names(next));
});

test('same profile gives the same plan (deterministic baseline)', () => {
  const profile = { goal: 'general', level: 'advanced', days_per_week: 5, session_minutes: 60, equipment: EQUIPMENT_SETS.gym };
  assert.deepStrictEqual(recommendRuleBased(profile, exercises), recommendRuleBased(profile, exercises));
});
