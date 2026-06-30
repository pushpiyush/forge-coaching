/* ==========================================================================
   program.js — one-question-at-a-time program builder
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const builder = document.querySelector('.builder');
  if (!builder) return;

  const screens = Array.from(document.querySelectorAll('.q-screen'));
  const resultsScreen = document.querySelector('.q-results');
  const progressBar = document.querySelector('.builder-progress');
  const backBtn = document.querySelector('.q-back');

  const answers = { goal: null, frequency: null, style: null };
  let current = 0;

  // Background mood per goal — applied as a CSS custom property gradient
  const MOODS = {
    Strength: 'radial-gradient(circle at 50% 30%, #2a1208, #0a0a0a 70%)',
    'Weight Loss': 'radial-gradient(circle at 50% 30%, #06211f, #0a0a0a 70%)',
    Endurance: 'radial-gradient(circle at 50% 30%, #081226, #0a0a0a 70%)',
    default: 'radial-gradient(circle at 50% 30%, #161616, #0a0a0a 70%)',
  };

  function applyMood() {
    builder.style.background = MOODS[answers.goal] || MOODS.default;
  }

  function updateProgress() {
    const total = screens.length;
    const pct = ((current) / total) * 100;
    if (progressBar) progressBar.style.width = `${Math.min(pct, 100)}%`;
  }

  function showScreen(index) {
    screens.forEach((s, i) => s.classList.toggle('active', i === index));
    if (resultsScreen) resultsScreen.classList.remove('active');
    updateProgress();
    if (backBtn) backBtn.style.display = index === 0 ? 'none' : 'inline-flex';
  }

  function showResults() {
    screens.forEach((s) => s.classList.remove('active'));
    if (resultsScreen) resultsScreen.classList.add('active');
    if (progressBar) progressBar.style.width = '100%';
    if (backBtn) backBtn.style.display = 'inline-flex';
    renderPlan();
  }

  // Click handling for every option button, scoped to its question
  screens.forEach((screen) => {
    const key = screen.dataset.key;
    screen.querySelectorAll('.q-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        screen.querySelectorAll('.q-option').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        answers[key] = btn.dataset.value;
        applyMood();

        // small delay so the selection state is visible before advancing
        setTimeout(() => {
          if (current < screens.length - 1) {
            current += 1;
            showScreen(current);
          } else {
            current = screens.length;
            showResults();
          }
        }, 380);
      });
    });
  });

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (resultsScreen && resultsScreen.classList.contains('active')) {
        current = screens.length - 1;
        showScreen(current);
        return;
      }
      if (current > 0) {
        current -= 1;
        showScreen(current);
      }
    });
  }

  // ---------- plan generation ----------

  const PLAN_LIBRARY = {
    'Strength|2-3': {
      summary: 'Two heavy full-body sessions a week built around the squat, press and hinge, with a short conditioning finisher.',
      split: 'Full body × 2–3',
      focus: 'Compound lifts, progressive overload',
    },
    'Strength|4-5': {
      summary: 'An upper/lower split alternating heavy and volume days, so you can push intensity without burning out mid-week.',
      split: 'Upper / Lower × 4–5',
      focus: 'Strength blocks + accessory volume',
    },
    'Strength|6+': {
      summary: 'A push/pull/legs rotation repeated twice, with one lighter technique day to keep joints fresh under high frequency.',
      split: 'Push / Pull / Legs × 6',
      focus: 'High-frequency strength + recovery day',
    },
    'Weight Loss|2-3': {
      summary: 'Two full-body strength sessions paired with daily step targets — the lifts protect muscle while the deficit does the rest.',
      split: 'Full body × 2–3 + steps',
      focus: 'Strength retention, simple nutrition target',
    },
    'Weight Loss|4-5': {
      summary: 'Strength training four days a week with two short metabolic finishers, plus a structured nutrition check-in.',
      split: 'Strength × 4 + conditioning',
      focus: 'Calorie deficit, muscle retention',
    },
    'Weight Loss|6+': {
      summary: 'Daily movement combining strength, conditioning and active recovery, with weekly check-ins to keep the deficit honest.',
      split: 'Strength + conditioning × 6',
      focus: 'High activity volume, tight tracking',
    },
    'Endurance|2-3': {
      summary: 'Two key runs or rides a week — one threshold session, one long steady effort — built around your current base.',
      split: 'Key sessions × 2–3',
      focus: 'Threshold + long steady distance',
    },
    'Endurance|4-5': {
      summary: 'A mix of intervals, tempo and easy aerobic days, periodized toward a target event or distance.',
      split: 'Intervals + tempo + easy × 4–5',
      focus: 'Periodized aerobic build',
    },
    'Endurance|6+': {
      summary: 'High-volume aerobic base with two quality sessions and a dedicated recovery day to absorb the load.',
      split: 'Volume + 2 quality days × 6',
      focus: 'Aerobic base, race-specific work',
    },
  };

  const PRICING = {
    'In-person': { base: 220, label: 'In-person coaching' },
    Online: { base: 120, label: 'Online coaching' },
    Hybrid: { base: 170, label: 'Hybrid coaching' },
  };

  const FREQUENCY_MULTIPLIER = { '2-3': 1, '4-5': 1.15, '6+': 1.3 };

  function renderPlan() {
    const key = `${answers.goal}|${answers.frequency}`;
    const plan = PLAN_LIBRARY[key] || {
      summary: 'A custom plan built around your goal and availability.',
      split: '—',
      focus: '—',
    };
    const pricing = PRICING[answers.style] || PRICING.Online;
    const mult = FREQUENCY_MULTIPLIER[answers.frequency] || 1;
    const monthly = Math.round((pricing.base * mult) / 5) * 5;

    document.querySelectorAll('[data-result="goal"]').forEach((el) => (el.textContent = answers.goal || '—'));
    document.querySelectorAll('[data-result="summary"]').forEach((el) => (el.textContent = plan.summary));
    document.querySelectorAll('[data-result="split"]').forEach((el) => (el.textContent = plan.split));
    document.querySelectorAll('[data-result="focus"]').forEach((el) => (el.textContent = plan.focus));
    document.querySelectorAll('[data-result="frequency"]').forEach((el) => (el.textContent = answers.frequency || '—'));
    document.querySelectorAll('[data-result="style"]').forEach((el) => (el.textContent = pricing.label));
    document.querySelectorAll('[data-result="price"]').forEach((el) => (el.textContent = `$${monthly}`));

    // Persist for the booking page
    try {
      sessionStorage.setItem('forgeProgram', JSON.stringify({
        goal: answers.goal,
        frequency: answers.frequency,
        style: answers.style,
        price: monthly,
        split: plan.split,
      }));
    } catch (e) {
      /* storage unavailable — booking page just won't prefill */
    }
  }

  showScreen(0);
});
