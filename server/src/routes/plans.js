const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { createPlan, latestPlan } = require('../planService');

const router = express.Router();
router.use(requireAuth);

const MAX_VARIANTS = 5;

// the plan for this week. If there is none yet (new user, or a new week
// started) it is created automatically from the profile.
router.get('/current', async (req, res, next) => {
  try {
    let plan = await latestPlan(req.user.id);
    let autoCreated = false;

    if (!plan || !plan.isThisWeek) {
      const fresh = await createPlan(req.user.id);
      if (fresh) {
        plan = fresh;
        autoCreated = true;
      }
    }

    res.json({ plan, autoCreated });
  } catch (err) {
    next(err);
  }
});

// "show me another version": same rules, different exercise choices
router.post('/generate', async (req, res, next) => {
  try {
    const current = await latestPlan(req.user.id);
    const variant = current ? (current.variant + 1) % MAX_VARIANTS : 0;

    const plan = await createPlan(req.user.id, variant);
    if (!plan) {
      return res.status(400).json({ error: 'Fill in your profile first' });
    }
    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
