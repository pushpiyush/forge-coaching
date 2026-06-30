/* ==========================================================================
   scrub.js — scroll-scrubbed transformation image sequences
   Each .case-study section is tall (400vh); while its .pin is stuck,
   scroll position within the section maps to which stage image shows.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const cases = Array.from(document.querySelectorAll('.case-study'));
  if (!cases.length) return;

  const isSmall = window.innerWidth <= 880;

  cases.forEach((section) => {
    const images = Array.from(section.querySelectorAll('.scrub-media img'));
    const fill = section.querySelector('.scrub-progress-fill');
    if (!images.length) return;

    // On small screens, skip scroll-scrubbing math: just reveal each image
    // as it scrolls naturally (the section collapses to static height via CSS).
    if (isSmall) {
      images[images.length - 1].classList.add('visible');
      return;
    }

    let ticking = false;

    function update() {
      ticking = false;
      const rect = section.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      if (total <= 0) return;

      // progress 0 → 1 across the pinned scroll distance
      let progress = (-rect.top) / total;
      progress = Math.max(0, Math.min(1, progress));

      const stageIndex = Math.min(
        images.length - 1,
        Math.floor(progress * images.length)
      );

      images.forEach((img, i) => img.classList.toggle('visible', i === stageIndex));
      if (fill) fill.style.width = `${progress * 100}%`;
    }

    function onScroll() {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  });
});
