/* ==========================================================================
   particles.js — canvas particle hero
   Forms a standing silhouette from scattered points, reacts to the cursor,
   then periodically morphs into the headline text and back.
   Degrades to a static fallback below MOBILE_BREAKPOINT for performance.
   ========================================================================== */

(function () {
  const MOBILE_BREAKPOINT = 560;
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;

  const fallback = document.querySelector('.hero-static-fallback');

  if (window.innerWidth <= MOBILE_BREAKPOINT || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.style.display = 'none';
    if (fallback) fallback.style.display = 'flex';
    return;
  }

  const ctx = canvas.getContext('2d');
  let width, height, dpr;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', () => {
    resize();
    buildTargets();
  });

  // ---------- target point generation ----------

  function silhouettePoints(count) {
    // Build a simple standing-figure silhouette out of stacked primitives
    // (head circle, torso trapezoid, legs) sampled into a dense point cloud.
    const cx = width / 2;
    const scale = Math.min(height * 0.62, width * 0.5);
    const top = height * 0.18;
    const baseY = top + scale;

    const shapes = [
      // [x0,y0,x1,y1 bounding box ratio relative to figure, weight]
      { type: 'circle', cx: 0, cy: 0.07, r: 0.07, weight: 0.09 },     // head
      { type: 'trap', y0: 0.14, y1: 0.42, w0: 0.16, w1: 0.24, weight: 0.32 }, // torso
      { type: 'trap', y0: 0.42, y1: 0.52, w0: 0.24, w1: 0.18, weight: 0.12 }, // hips
      { type: 'leg', y0: 0.52, y1: 1.0, side: -1, w: 0.07, weight: 0.235 },   // left leg
      { type: 'leg', y0: 0.52, y1: 1.0, side: 1, w: 0.07, weight: 0.235 },    // right leg
    ];

    const pts = [];
    shapes.forEach((s) => {
      const n = Math.round(count * s.weight);
      for (let i = 0; i < n; i++) {
        let x, y;
        if (s.type === 'circle') {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * s.r;
          x = s.cx + Math.cos(a) * r;
          y = s.cy + Math.sin(a) * r * 1.1;
        } else if (s.type === 'trap') {
          const t = Math.random();
          const y0 = s.y0, y1 = s.y1;
          y = y0 + t * (y1 - y0);
          const wAt = s.w0 + (s.w1 - s.w0) * t;
          x = (Math.random() * 2 - 1) * wAt;
        } else if (s.type === 'leg') {
          const t = Math.random();
          y = s.y0 + t * (s.y1 - s.y0);
          const taper = 1 - t * 0.25;
          x = s.side * (0.07 + s.w * taper * (Math.random() * 0.6 + 0.4));
        }
        pts.push({
          x: cx + x * scale,
          y: top + y * scale,
        });
      }
    });
    return pts;
  }

  function textPoints(count, text) {
    // Rasterize text to an offscreen canvas, sample opaque pixels as targets
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, width, height);
    octx.fillStyle = '#fff';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';

    let fontSize = Math.min(width / (text.length * 0.62), height * 0.32);
    octx.font = `400 ${fontSize}px Anton, sans-serif`;
    // shrink to fit width with margin
    while (octx.measureText(text).width > width * 0.86 && fontSize > 10) {
      fontSize -= 2;
      octx.font = `400 ${fontSize}px Anton, sans-serif`;
    }
    octx.fillText(text, width / 2, height / 2);

    const data = octx.getImageData(0, 0, width, height).data;
    const candidates = [];
    const step = 3;
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const idx = (y * width + x) * 4 + 3;
        if (data[idx] > 128) candidates.push({ x, y });
      }
    }
    // shuffle & sample count points (or all if fewer)
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const pts = [];
    for (let i = 0; i < count; i++) {
      pts.push(candidates[i % candidates.length] || { x: width / 2, y: height / 2 });
    }
    return pts;
  }

  // ---------- particle system ----------

  const PARTICLE_COUNT = window.innerWidth < 900 ? 420 : 760;
  let particles = [];
  let silhouetteTargets = [];
  let textTargets = [];

  function buildTargets() {
    silhouetteTargets = silhouettePoints(PARTICLE_COUNT);
    textTargets = textPoints(PARTICLE_COUNT, 'FORGE');
  }

  function initParticles() {
    particles = silhouetteTargets.map((target) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      tx: target.x,
      ty: target.y,
      vx: 0,
      vy: 0,
      size: Math.random() * 1.6 + 1,
    }));
  }

  resize();
  buildTargets();
  initParticles();

  // ---------- morph state machine ----------
  // phases: 'forming' -> 'idle-silhouette' -> 'morph-to-text' -> 'idle-text' -> 'morph-to-silhouette' -> loop
  let phase = 'forming';
  let phaseStart = performance.now();
  const TIMINGS = {
    forming: 2000,
    'idle-silhouette': 4500,
    'morph-to-text': 1400,
    'idle-text': 2600,
    'morph-to-silhouette': 1400,
  };

  function setTargets(arr) {
    particles.forEach((p, i) => {
      const t = arr[i % arr.length];
      p.tx = t.x;
      p.ty = t.y;
    });
  }

  function advancePhase(now) {
    const elapsed = now - phaseStart;
    if (elapsed < TIMINGS[phase]) return;
    phaseStart = now;
    switch (phase) {
      case 'forming':
        phase = 'idle-silhouette';
        break;
      case 'idle-silhouette':
        phase = 'morph-to-text';
        setTargets(textTargets);
        break;
      case 'morph-to-text':
        phase = 'idle-text';
        break;
      case 'idle-text':
        phase = 'morph-to-silhouette';
        setTargets(silhouetteTargets);
        break;
      case 'morph-to-silhouette':
        phase = 'idle-silhouette';
        break;
    }
  }

  // ---------- mouse interaction ----------
  const mouse = { x: -9999, y: -9999, active: false };
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.active = false;
  });
  canvas.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches[0]) {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.touches[0].clientX - rect.left;
      mouse.y = e.touches[0].clientY - rect.top;
      mouse.active = true;
    }
  }, { passive: true });
  canvas.addEventListener('touchend', () => { mouse.active = false; });

  const REPEL_RADIUS = 90;
  const REPEL_STRENGTH = 1800;

  function step() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#d7ff3f';

    const now = performance.now();
    advancePhase(now);

    const easing = phase.startsWith('morph') || phase === 'forming' ? 0.06 : 0.08;

    particles.forEach((p) => {
      // ease toward target
      p.x += (p.tx - p.x) * easing;
      p.y += (p.ty - p.y) * easing;

      // mouse repulsion, only meaningful once mostly settled
      if (mouse.active) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < REPEL_RADIUS) {
          const force = (REPEL_RADIUS - dist) / REPEL_RADIUS;
          p.vx += (dx / dist) * force * (REPEL_STRENGTH / 1000);
          p.vy += (dy / dist) * force * (REPEL_STRENGTH / 1000);
        }
      }

      p.vx *= 0.86;
      p.vy *= 0.86;
      p.x += p.vx * 0.16;
      p.y += p.vy * 0.16;

      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
})();
