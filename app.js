(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  root.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Header scroll state ---------- */
  const header = doc.querySelector('[data-header]');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = Array.from(doc.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Videos: play in view, pause off screen, manual toggle ---------- */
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

  /* ---------- Dish lightbox ---------- */
  const dialog = doc.getElementById('lightbox');
  const lbImg = doc.getElementById('lb-img');
  const lbTitle = doc.getElementById('lb-title');
  const lbDesc = doc.getElementById('lb-desc');
  const lbClose = dialog ? dialog.querySelector('[data-lb-close]') : null;
  let lastOpener = null;

  function openLightbox(btn) {
    if (!dialog) return;
    lastOpener = btn;
    lbImg.src = btn.dataset.full || '';
    lbImg.alt = btn.dataset.title || '';
    lbTitle.textContent = btn.dataset.title || '';
    lbDesc.textContent = btn.dataset.desc || '';
    root.style.overflow = 'hidden';
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  if (dialog) {
    doc.querySelectorAll('.dish-btn').forEach((btn) => {
      btn.addEventListener('click', () => openLightbox(btn));
    });

    if (lbClose) lbClose.addEventListener('click', closeLightbox);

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
