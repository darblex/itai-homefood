(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  root.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Header, scroll progress, hero drift, section spy ---------- */
  const header = doc.querySelector('[data-header]');
  const progress = doc.querySelector('[data-progress]');
  const navLinks = Array.from(doc.querySelectorAll('[data-navlink]'));
  const spySections = navLinks
    .map((a) => doc.querySelector(a.getAttribute('href')))
    .filter(Boolean);
  const heroMedia = doc.querySelector('[data-hero-media]');
  const heroEl = heroMedia ? heroMedia.closest('.hero') : null;
  let ticking = false;

  function paintScroll() {
    ticking = false;
    const y = window.scrollY || 0;

    if (header) header.classList.toggle('is-scrolled', y > 8);

    if (progress) {
      const max = root.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      progress.style.opacity = ratio > 0.002 ? '1' : '0';
    }

    if (heroMedia && heroEl && !reduceMotion.matches) {
      const limit = heroEl.offsetHeight * 0.9;
      const shift = y < limit ? Math.min(42, y * 0.07) * -1 : -42;
      heroMedia.style.setProperty('--hero-shift', shift.toFixed(2));
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(paintScroll);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  paintScroll();

  if (spySections.length && 'IntersectionObserver' in window) {
    const visible = new Map();
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        let current = null;
        for (const section of spySections) {
          if (visible.get(section.id)) {
            current = section.id;
            break;
          }
        }
        for (const link of navLinks) {
          const on = current !== null && link.getAttribute('href') === '#' + current;
          link.classList.toggle('is-active', on);
          if (on) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        }
      },
      { rootMargin: '-42% 0px -52% 0px' }
    );
    spySections.forEach((section) => spy.observe(section));
  }

  /* ---------- Reveal on scroll with a short stagger ---------- */
  const revealEls = Array.from(doc.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, i) => {
          if (!entry.isIntersecting) return;
          entry.target.style.setProperty('--reveal-delay', Math.min(i, 3) * 70 + 'ms');
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Videos: loaded on demand, play in view, manual toggle ---------- */
  const videos = Array.from(doc.querySelectorAll('video[data-video]'));

  function setupVideo(video) {
    const card = video.closest('.hero-video, .pot-card');
    const btn = card ? card.querySelector('[data-video-toggle]') : null;
    let userPaused = false;

    const sync = () => {
      if (!btn) return;
      const paused = video.paused;
      btn.classList.toggle('is-paused', paused);
      btn.setAttribute('aria-label', paused ? 'הפעל סרטון' : 'עצור סרטון');
    };

    const tryPlay = () => {
      if (video.readyState === 0 && video.preload === 'none') video.load();
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') promise.catch(() => {});
    };

    if (btn) {
      btn.addEventListener('click', () => {
        if (video.paused) {
          userPaused = false;
          tryPlay();
        } else {
          userPaused = true;
          video.pause();
        }
      });
    }

    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    sync();

    if (reduceMotion.matches) {
      video.pause();
      sync();
      return;
    }

    if ('IntersectionObserver' in window) {
      const vo = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              if (!userPaused) tryPlay();
            } else {
              video.pause();
            }
          }
        },
        { threshold: 0.3 }
      );
      vo.observe(video);
    } else {
      tryPlay();
    }
  }

  videos.forEach(setupVideo);

  if (typeof reduceMotion.addEventListener === 'function') {
    reduceMotion.addEventListener('change', (event) => {
      if (event.matches) {
        videos.forEach((v) => v.pause());
      }
    });
  }

  /* ---------- Menu filter ---------- */
  const filterBtns = Array.from(doc.querySelectorAll('.filter-btn'));
  const dishItems = Array.from(doc.querySelectorAll('[data-dish]'));
  const extras = Array.from(doc.querySelectorAll('[data-extra]'));
  const statusEl = doc.querySelector('[data-filter-status]');

  function matchesTags(tags, key) {
    if (key === 'all') return true;
    return (tags || '').split(/\s+/).indexOf(key) !== -1;
  }

  function applyFilter(key) {
    filterBtns.forEach((btn) => {
      const on = btn.dataset.filter === key;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    let shown = 0;
    dishItems.forEach((item) => {
      const show = matchesTags(item.dataset.tags, key);
      item.hidden = !show;
      if (!show) return;
      shown += 1;
      item.classList.add('is-in');
      item.classList.remove('is-filter-in');
      void item.offsetWidth;
      item.classList.add('is-filter-in');
    });
    extras.forEach((el) => {
      el.hidden = key !== 'all';
    });

    if (statusEl) {
      if (key === 'all') statusEl.textContent = '';
      else if (shown === 1) statusEl.textContent = 'מנה אחת';
      else statusEl.textContent = shown + ' מנות';
    }
  }

  if (filterBtns.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
    });
  }

  /* ---------- Dish lightbox with previous / next ---------- */
  const dialog = doc.getElementById('lightbox');
  const lbImg = doc.getElementById('lb-img');
  const lbTitle = doc.getElementById('lb-title');
  const lbDesc = doc.getElementById('lb-desc');
  const lbCount = doc.querySelector('[data-lb-count]');
  const lbPrev = doc.querySelector('[data-lb-prev]');
  const lbNext = doc.querySelector('[data-lb-next]');
  const lbNav = doc.querySelector('[data-lb-nav]');
  const lbClose = dialog ? dialog.querySelector('[data-lb-close]') : null;
  let list = [];
  let index = 0;
  let lastOpener = null;

  function visibleDishButtons() {
    return Array.from(doc.querySelectorAll('.dish-btn')).filter((btn) => {
      const dish = btn.closest('.dish');
      return dish && !dish.hidden;
    });
  }

  function paintLightbox() {
    const btn = list[index];
    if (!btn) return;
    lbImg.src = btn.dataset.full || '';
    lbImg.alt = btn.dataset.title || '';
    lbTitle.textContent = btn.dataset.title || '';
    lbDesc.textContent = btn.dataset.desc || '';
    if (lbCount) lbCount.textContent = index + 1 + ' מתוך ' + list.length;
  }

  function openLightbox(btn) {
    if (!dialog) return;
    list = visibleDishButtons();
    index = Math.max(0, list.indexOf(btn));
    lastOpener = btn;
    paintLightbox();
    if (lbNav) lbNav.hidden = list.length < 2;
    root.style.overflow = 'hidden';
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    if (lbClose) lbClose.focus();
  }

  function stepLightbox(dir) {
    if (!list.length) return;
    index = (index + dir + list.length) % list.length;
    paintLightbox();
  }

  function closeLightbox() {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  }

  if (dialog) {
    doc.querySelectorAll('.dish-btn').forEach((btn) => {
      btn.addEventListener('click', () => openLightbox(btn));
    });

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', () => stepLightbox(-1));
    if (lbNext) lbNext.addEventListener('click', () => stepLightbox(1));

    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepLightbox(1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepLightbox(-1);
      }
    });

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeLightbox();
    });

    dialog.addEventListener('close', () => {
      root.style.overflow = '';
      if (lastOpener) lastOpener.focus();
    });
  }

  /* ---------- Footer year ---------- */
  const yearEl = doc.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
