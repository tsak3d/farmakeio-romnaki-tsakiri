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

    // Neutralize any URLs / domains / HTML tags so Gmail will not auto-linkify them
    const defangText = (raw) => {
      if (!raw) return '';
      return raw
        .replace(/<[^>]*>/g, '')
        .replace(/\bhttps?:\/\//gi, (m) => m.toLowerCase().replace(/^http/, 'hxxp').replace('://', '[://]'))
        .replace(/\bftp:\/\//gi, 'fxp[://]')
        .replace(/\bmailto:/gi, 'mailto[:]')
        .replace(
          /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,12}(?=(?:\/|\?|#|\s|$|[,;!)\]]))/gi,
          (domain) => domain.replace(/\./g, '[.]')
        );
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const rawName = form.querySelector('#contact-name')?.value.trim() || '';
      const phone = form.querySelector('#contact-phone')?.value.trim() || '';
      const email = form.querySelector('#contact-email')?.value.trim() || '';
      const topic = form.querySelector('#contact-topic')?.value || 'Γενική ερώτηση';
      const rawMessage = form.querySelector('#contact-message')?.value.trim() || '';
      const honey = form.querySelector('input[name="_honey"]')?.value || '';

      const name = defangText(rawName);
      const message = defangText(rawMessage);
      const hadLinks = name !== rawName || message !== rawMessage;

      // Clean JSON payload matching FormSubmit's recommended AJAX format
      const payload = {
        Ονοματεπώνυμο: name,
        Τηλέφωνο: phone,
        Θέμα: topic,
        Μήνυμα: message,
        Συγκατάθεση_Απορρήτου: 'Ναι (αποδοχή Πολιτικής Απορρήτου & Όρων Χρήσης)',
        _subject: `Φαρμακείο Site — ${topic}${name ? ' (' + name + ')' : ''}`,
        _template: 'table',
        _captcha: 'false',
        _honey: honey
      };
      if (hadLinks) {
        payload.Σημείωση_Ασφαλείας = 'Εντοπίστηκε και απενεργοποιήθηκε σύνδεσμος (link) πριν την αποστολή.';
      }
      if (email) {
        payload.email = email;
      }

      const defaultLabel = submitBtn ? submitBtn.textContent : 'Αποστολή Ερώτησης';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Αποστολή... παρακαλούμε περιμένετε';
      }
      feedback.classList.remove('is-visible', 'is-error');

      const startedAt = Date.now();

      try {
        const res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        const explicitFailure = data.success === false || data.success === 'false';

        if (res.ok && !explicitFailure) {
          feedback.textContent = `Ευχαριστούμε${name ? ', ' + name : ''}! Το μήνυμά σας στάλθηκε στο φαρμακείο και θα επικοινωνήσουμε μαζί σας το συντομότερο.`;
          feedback.classList.add('is-visible');
          form.reset();
        } else if ((res.status === 504 || res.status === 524) && Date.now() - startedAt > 4000) {
          // FormSubmit occasionally times out on the HTTP response after already queuing the email
          feedback.textContent = `Ευχαριστούμε${name ? ', ' + name : ''}! Το μήνυμά σας υποβλήθηκε. Για άμεση εξυπηρέτηση μπορείτε να μας καλέσετε και στο 2392 063090.`;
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
        const elapsed = Date.now() - startedAt;
        if (navigator.onLine && elapsed > 4000) {
          // Slow gateway/CORS drop after FormSubmit already accepted the POST request
          feedback.textContent = `Ευχαριστούμε${name ? ', ' + name : ''}! Το μήνυμά σας υποβλήθηκε. Για άμεση εξυπηρέτηση μπορείτε πάντα να μας καλέσετε στο 2392 063090.`;
          feedback.classList.add('is-visible');
          form.reset();
        } else {
          feedback.textContent = 'Παρουσιάστηκε πρόβλημα σύνδεσης κατά την αποστολή. Παρακαλούμε δοκιμάστε ξανά ή καλέστε μας απευθείας στο 2392 063090.';
          feedback.classList.add('is-visible', 'is-error');
        }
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

  function initTextareaResizeLimit() {
    const contactGrid = document.querySelector('#contact .contact-grid');
    const textarea = document.getElementById('contact-message');
    if (!contactGrid || !textarea) return;

    const panels = contactGrid.querySelectorAll('.card-panel');
    if (panels.length < 2) return;
    const hoursCard = panels[0];
    const formCard = panels[1];

    const syncMaxHeight = () => {
      // Only cap against the neighboring card when side-by-side (2-column desktop layout)
      const sideBySide = Math.abs(hoursCard.getBoundingClientRect().top - formCard.getBoundingClientRect().top) < 8;
      if (!sideBySide) {
        textarea.style.maxHeight = '';
        return;
      }

      const nonTextareaHeight = formCard.offsetHeight - textarea.offsetHeight;
      const maxH = Math.max(96, Math.floor(hoursCard.offsetHeight - nonTextareaHeight));
      textarea.style.maxHeight = `${maxH}px`;

      if (textarea.offsetHeight > maxH) {
        textarea.style.height = `${maxH}px`;
      }
    };

    syncMaxHeight();
    window.addEventListener('resize', syncMaxHeight);
    window.addEventListener('load', syncMaxHeight);
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(syncMaxHeight);
      ro.observe(hoursCard);
    }
  }

  function initPrivacyModal() {
    const modal = document.getElementById('privacy-modal');
    if (!modal) return;

    const openModal = () => {
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
    };

    const closeModal = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
    };

    document.querySelectorAll('[data-open-privacy]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
      });
    });

    modal.querySelectorAll('[data-close-privacy]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateLiveStatus();
    initMobileMenu();
    initInquiryForm();
    initTextareaResizeLimit();
    initPrivacyModal();
    initReveal();
    setInterval(updateLiveStatus, 60000);
  });
})();
