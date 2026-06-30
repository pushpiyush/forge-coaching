/* ==========================================================================
   booking.js — session type, time slot picker, prefill from Program Builder
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const sessionButtons = document.querySelectorAll('.session-type');
  const dayColumns = document.getElementById('day-columns');
  const summaryEl = document.querySelector('.selected-slot-summary');
  const hiddenSession = document.getElementById('field-session-type');
  const hiddenSlot = document.getElementById('field-slot');
  const form = document.getElementById('booking-form');
  const statusEl = document.querySelector('.form-status');

  let selectedSession = null;
  let selectedSlot = null;

  // ---------- hardcoded availability for the next 7 days ----------
  const DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const TIME_SLOTS = ['6:00 AM', '8:00 AM', '12:00 PM', '4:00 PM', '6:30 PM'];

  // Deterministic "already booked" pattern so the page looks alive
  // without needing a backend — seeded by day index + slot index.
  function isBooked(dayIndex, slotIndex) {
    return (dayIndex * 3 + slotIndex * 2) % 5 === 0;
  }

  function buildAvailability() {
    if (!dayColumns) return;
    const today = new Date();
    dayColumns.innerHTML = '';

    for (let d = 0; d < 7; d++) {
      const date = new Date(today);
      date.setDate(today.getDate() + d);
      const dayName = DAY_NAMES[date.getDay()];

      const col = document.createElement('div');
      col.className = 'day-col';

      const label = document.createElement('div');
      label.className = 'day-label';
      label.textContent = dayName;
      col.appendChild(label);

      const num = document.createElement('span');
      num.className = 'day-num';
      num.textContent = date.getDate();
      col.appendChild(num);

      TIME_SLOTS.forEach((time, slotIndex) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slot-btn';
        btn.textContent = time;

        const booked = isBooked(d, slotIndex);
        if (booked) {
          btn.disabled = true;
        } else {
          btn.addEventListener('click', () => selectSlot(btn, date, time));
        }
        col.appendChild(btn);
      });

      dayColumns.appendChild(col);
    }
  }

  function selectSlot(btn, date, time) {
    document.querySelectorAll('.slot-btn.selected').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    const dateLabel = date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    selectedSlot = `${dateLabel}, ${time}`;
    if (hiddenSlot) hiddenSlot.value = selectedSlot;
    renderSummary();
  }

  function renderSummary() {
    if (!summaryEl) return;
    const sessionLabel = selectedSession ? selectedSession : 'a session type';
    const slotLabel = selectedSlot ? selectedSlot : 'a time';
    if (selectedSession || selectedSlot) {
      summaryEl.innerHTML = `Booking <strong>${sessionLabel}</strong> on <strong>${slotLabel}</strong>`;
    } else {
      summaryEl.textContent = '';
    }
  }

  sessionButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      sessionButtons.forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedSession = btn.dataset.value;
      if (hiddenSession) hiddenSession.value = selectedSession;
      renderSummary();
    });
  });

  buildAvailability();

  // ---------- prefill from Program Builder ----------
  const banner = document.querySelector('.saved-goal-banner');
  try {
    const saved = sessionStorage.getItem('forgeProgram');
    if (saved) {
      const data = JSON.parse(saved);
      if (banner && data.goal) {
        banner.classList.add('visible');
        const goalEl = banner.querySelector('[data-prefill="goal"]');
        const priceEl = banner.querySelector('[data-prefill="price"]');
        const splitEl = banner.querySelector('[data-prefill="split"]');
        if (goalEl) goalEl.textContent = data.goal;
        if (priceEl) priceEl.textContent = data.price ? `$${data.price}/mo` : '';
        if (splitEl) splitEl.textContent = data.split || '';
      }
      const packageField = document.getElementById('field-package');
      if (packageField && data.goal) {
        packageField.value = `${data.goal} — ${data.style || ''} (${data.price ? '$' + data.price + '/mo' : ''})`;
      }
      if (data.style) {
        const matchBtn = Array.from(sessionButtons).find((b) => b.dataset.value === data.style);
        if (matchBtn) matchBtn.click();
      }
    }
  } catch (e) {
    /* no saved program — booking form just starts blank */
  }

  // ---------- Formspree submission ----------
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (statusEl) {
        statusEl.textContent = 'Sending…';
        statusEl.classList.remove('success');
      }

      const data = new FormData(form);
      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: data,
          headers: { Accept: 'application/json' },
        });
        if (response.ok) {
          if (statusEl) {
            statusEl.textContent = 'Request sent — we will confirm your slot by email shortly.';
            statusEl.classList.add('success');
          }
          form.reset();
          document.querySelectorAll('.slot-btn.selected, .session-type.selected').forEach((b) => b.classList.remove('selected'));
          selectedSession = null;
          selectedSlot = null;
          renderSummary();
        } else {
          if (statusEl) statusEl.textContent = 'Something went wrong — please try again or email us directly.';
        }
      } catch (err) {
        if (statusEl) statusEl.textContent = 'Network error — please try again.';
      }
    });
  }
});
