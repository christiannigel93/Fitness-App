// How the week is split depending on how many days the user trains.
// dayIndex: 0 = Monday ... 6 = Sunday
//
// The training days are spread out so big muscle groups get about 48 hours
// of rest before they are trained again (ACSM recommendation).
// Each list is in priority order - if the session is short, only the
// first few groups are used.

const FULL_A = ['quads', 'chest', 'back', 'hamstrings', 'shoulders', 'core'];
const FULL_B = ['hamstrings', 'back', 'chest', 'quads', 'glutes', 'core'];
const FULL_C = ['quads', 'back', 'shoulders', 'chest', 'glutes', 'core'];

const UPPER_A = ['chest', 'back', 'shoulders', 'triceps', 'biceps', 'core'];
const UPPER_B = ['back', 'chest', 'shoulders', 'biceps', 'triceps', 'core'];
const LOWER_A = ['quads', 'hamstrings', 'glutes', 'quads', 'core', 'hamstrings'];
const LOWER_B = ['hamstrings', 'quads', 'glutes', 'hamstrings', 'core', 'quads'];

const PUSH = ['chest', 'shoulders', 'triceps', 'chest', 'shoulders', 'core'];
const PULL = ['back', 'biceps', 'back', 'biceps', 'back', 'core'];
const LEGS = ['quads', 'hamstrings', 'glutes', 'quads', 'hamstrings', 'core'];

const SPLITS = {
  2: {
    name: 'Full body (2 days)',
    days: [
      { dayIndex: 0, label: 'Monday - Full body A', groups: FULL_A },
      { dayIndex: 3, label: 'Thursday - Full body B', groups: FULL_B },
    ],
  },
  3: {
    name: 'Full body (3 days)',
    days: [
      { dayIndex: 0, label: 'Monday - Full body A', groups: FULL_A },
      { dayIndex: 2, label: 'Wednesday - Full body B', groups: FULL_B },
      { dayIndex: 4, label: 'Friday - Full body C', groups: FULL_C },
    ],
  },
  4: {
    name: 'Upper / Lower',
    days: [
      { dayIndex: 0, label: 'Monday - Upper A', groups: UPPER_A },
      { dayIndex: 1, label: 'Tuesday - Lower A', groups: LOWER_A },
      { dayIndex: 3, label: 'Thursday - Upper B', groups: UPPER_B },
      { dayIndex: 4, label: 'Friday - Lower B', groups: LOWER_B },
    ],
  },
  5: {
    name: 'Push / Pull / Legs + Upper / Lower',
    days: [
      { dayIndex: 0, label: 'Monday - Push', groups: PUSH },
      { dayIndex: 1, label: 'Tuesday - Pull', groups: PULL },
      { dayIndex: 2, label: 'Wednesday - Legs', groups: LEGS },
      { dayIndex: 3, label: 'Thursday - Upper', groups: UPPER_A },
      { dayIndex: 4, label: 'Friday - Lower', groups: LOWER_B },
    ],
  },
  6: {
    name: 'Push / Pull / Legs (x2)',
    days: [
      { dayIndex: 0, label: 'Monday - Push', groups: PUSH },
      { dayIndex: 1, label: 'Tuesday - Pull', groups: PULL },
      { dayIndex: 2, label: 'Wednesday - Legs', groups: LEGS },
      { dayIndex: 3, label: 'Thursday - Push', groups: PUSH },
      { dayIndex: 4, label: 'Friday - Pull', groups: PULL },
      { dayIndex: 5, label: 'Saturday - Legs', groups: LEGS },
    ],
  },
};

module.exports = { SPLITS };
