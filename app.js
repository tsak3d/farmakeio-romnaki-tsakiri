/* ==========================================================================
   Φαρμακείο Ελένη Ρωμνάκη-Τσακίρη — Interactive Scripts
   - Live open/closed calculation in Europe/Athens timezone
   - Dynamic highlighting of today's schedule row
   - Mobile navigation toggle
   - Informational inquiry form handling
   - Smooth scroll reveal
   ========================================================================== */

(function () {
  'use strict';

  // Pharmacy hours (Europe/Athens):
  // 0 = Sunday, 1..5 = Mon..Fri (08:00-21:00), 6 = Saturday (08:00-14:00)
  const SCHEDULE = {
    0: null,
    1: { open: 8 * 60, close: 21 * 60, label: '08:00 – 21:00' },
    2: { open: 8 * 60, close: 21 * 60, label: '08:00 – 21:00' },
    3: { open: 8 * 60, close: 21 * 60, label: '08:00 – 21:00' },
    4: { open: 8 * 60, close: 21 * 60, label: '08:00 – 21:00' },
    5: { open: 8 * 60, close: 21 * 60, label: '08:00 – 21:00' },
    6: { open: 8 * 60, close: 14 * 60, label: '08:00 – 14:00' }
  };

  function getAthensNow() {
    try {
      const now = new Date();
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Athens',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(now);

      const map = {};
      parts.forEach((p) => { map[p.type] = p.value; });
      const dayLookup = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      const day = dayLookup[map.weekday] ?? now.getDay();
      const hour = parseInt(map.hour, 10) || 0;
      const minute = parseInt(map.minute, 10) || 0;
      return { day, minutes: hour * 60 + minute };
    } catch {
      const now = new Date();
      return { day: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() };
    }
  }

  function formatMinutes(total) {
    const h = String(Math.floor(total / 60)).padStart(2, '0');
    const m = String(total % 60).padStart(2, '0');
    return `${h}:${m}`;
  }

  function updateLiveStatus() {
    const { day, minutes } = getAthensNow();
    const today = SCHEDULE[day];
    const isOpen = Boolean(today && minutes >= today.open && minutes < today.close);

    let shortText = '';
    let detailText = '';

    if (isOpen) {
      shortText = `Ανοιχτό έως ${formatMinutes(today.close)}`;
      detailText = `Ανοιχτό τώρα • Συνεχές ωράριο έως ${formatMinutes(today.close)}`;
    } else if (today && minutes < today.open) {
      shortText = `Ανοίγει στις ${formatMinutes(today.open)}`;
      detailText = `Κλειστά τώρα • Ανοίγει σήμερα στις ${formatMinutes(today.open)}`;
    } else {
      const nextDayLabel = day === 6 ? 'Δευτέρα 08:00' : 'αύριο 08:00';
      shortText = `Κλειστά • Ανοίγει ${nextDayLabel}`;
      detailText = `Κλειστά τώρα • Επόμενο ωράριο: ${nextDayLabel}`;
    }

    document.querySelectorAll('[data-status-pill]').forEach((pill) => {
      pill.classList.toggle('is-open', isOpen);
      pill.classList.toggle('is-closed', !isOpen);
      const label = pill.querySelector('[data-status-text]');
      if (label) label.textContent = shortText;
    });

    const heroMeta = document.getElementById('hero-status-detail');
    if (heroMeta) heroMeta.textContent = detailText;

    // Highlight today's row in schedule list
    document.querySelectorAll('[data-day]').forEach((row) => {
      const rowDay = Number(row.getAttribute('data-day'));
      if (rowDay === day) {
        row.classList.add('is-today');
        const dayEl = row.querySelector('.hours-day');
        if (dayEl && !dayEl.querySelector('.today-tag')) {
          const badge = document.createElement('span');
          badge.className = 'today-tag';
          badge.textContent = 'Σήμερα';
          dayEl.appendChild(badge);
        }
      }
    });
  }

  function initMobileMenu() {
    const toggle = document.getElementById('menu-toggle');
    const drawer = document.getElementById('mobile-nav');
    if (!toggle || !drawer) return;

    toggle.addEventListener('click', () => {
      const open = drawer.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function initInquiryForm() {
    const form = document.getElementById('inquiry-form');
    const feedback = document.getElementById('form-feedback');
    const submitBtn = document.getElementById('contact-submit');
    if (!form || !feedback) return;

    const ENDPOINT = 'https://formsubmit.co/ajax/elromnak@gmail.com';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = form.querySelector('#contact-name')?.value.trim() || '';
      const topic = form.querySelector('#contact-topic')?.value || 'Γενική ερώτηση';
      const emailField = form.querySelector('#contact-email');
      const formData = new FormData(form);

      // Dynamic Greek email subject line
      formData.set('_subject', `Φαρμακείο Site — ${topic}${name ? ' (' + name + ')' : ''}`);
      // Remove empty optional email so FormSubmit doesn't complain about blank reply-to
      if (emailField && !emailField.value.trim()) {
        formData.delete('email');
      }

      const defaultLabel = submitBtn ? submitBtn.textContent : 'Αποστολή Ερώτησης';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Αποστολή...';
      }
      feedback.classList.remove('is-visible', 'is-error');

      try {
        const res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: formData
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok && (data.success === true || data.success === 'true')) {
          feedback.textContent = `Ευχαριστούμε${name ? ', ' + name : ''}! Το μήνυμά σας στάλθηκε στο φαρμακείο και θα επικοινωνήσουμε μαζί σας το συντομότερο.`;
          feedback.classList.add('is-visible');
          form.reset();
        } else {
          const serverMsg = typeof data.message === 'string' && data.message.toLowerCase().includes('activat')
            ? 'Η φόρμα χρειάζεται μία εφάπαξ επιβεβαίωση από το email elromnak@gmail.com (ελέγξτε τα εισερχόμενα ή τα ανεπιθύμητα για το email ενεργοποίησης του FormSubmit).'
            : 'Δεν ήταν δυνατή η αποστολή αυτή τη στιγμή. Παρακαλούμε δοκιμάστε ξανά ή καλέστε μας στο 2392 063090.';
          feedback.textContent = serverMsg;
          feedback.classList.add('is-visible', 'is-error');
        }
      } catch {
        feedback.textContent = 'Παρουσιάστηκε πρόβλημα σύνδεσης κατά την αποστολή. Παρακαλούμε δοκιμάστε ξανά ή καλέστε μας απευθείας στο 2392 063090.';
        feedback.classList.add('is-visible', 'is-error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultLabel;
        }
      }
    });
  }

  function initReveal() {
    const elements = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((el) => observer.observe(el));
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateLiveStatus();
    initMobileMenu();
    initInquiryForm();
    initReveal();
    setInterval(updateLiveStatus, 60000);
  });
})();
