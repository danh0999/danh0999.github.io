// Progressive enhancement: sticky header fallback, mobile nav, accessible tablists & screen showcases, native dialog lightbox, scroll spy

(() => {
  // 1. Sticky Header State Fallback (for browsers without CSS scroll-state container queries)
  const siteHeader = document.querySelector('.site-header');
  if (siteHeader && 'IntersectionObserver' in window) {
    const sentinel = document.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:1px;pointer-events:none;';
    document.body.prepend(sentinel);

    const headerObserver = new IntersectionObserver(
      ([entry]) => {
        siteHeader.classList.toggle('is-stuck', !entry.isIntersecting);
      },
      { threshold: [1] }
    );
    headerObserver.observe(sentinel);
  }

  // 2. Mobile Navigation Toggle
  const navToggle = document.querySelector('.nav-toggle');
  const primaryNav = document.getElementById('primary-nav');

  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        primaryNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && primaryNav.classList.contains('is-open')) {
        primaryNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.focus();
      }
    });
  }

  // 3. Scroll-edge fade fallback for horizontal tab scrollers (when CSS scroll-driven animations are unsupported)
  if ('IntersectionObserver' in window && typeof CSS !== 'undefined' && !CSS.supports('animation-timeline', 'scroll()')) {
    document.querySelectorAll('.tab-scroller').forEach((scroller) => {
      const first = scroller.firstElementChild;
      const last = scroller.lastElementChild;
      if (!first || !last || first === last) return;

      const edgeObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach(({ target, intersectionRatio }) => {
            if (target === first) scroller.classList.toggle('more-start', intersectionRatio < 1);
            if (target === last) scroller.classList.toggle('more-end', intersectionRatio < 1);
          });
        },
        { root: scroller, threshold: 1, rootMargin: '1px' }
      );
      edgeObserver.observe(first);
      edgeObserver.observe(last);
    });
  }

  // 4. Accessible Scoped Tablists + Compact Screen Showcases (with hidden="until-found" & beforematch sync)
  const supportsUntilFound = 'onbeforematch' in HTMLElement.prototype;

  document.querySelectorAll('[data-tabs]').forEach((container) => {
    const tablist = container.querySelector('[role="tablist"]');
    if (!tablist) return;
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const panels = tabs
      .map((tab) => container.querySelector(`[role="tabpanel"][aria-labelledby="${tab.id}"]`))
      .filter(Boolean);

    if (!tabs.length || panels.length !== tabs.length) return;

    const counterEl = container.querySelector('[data-showcase-counter]');
    const prevBtn = container.querySelector('[data-showcase-prev]');
    const nextBtn = container.querySelector('[data-showcase-next]');

    // Normalize initial hidden state if browser lacks hidden="until-found"
    if (!supportsUntilFound) {
      panels.forEach((panel, idx) => {
        if (idx !== 0) panel.hidden = true;
      });
    }

    const selectIndex = (nextIndex, { focusTab = false, scrollTab = true } = {}) => {
      const total = tabs.length;
      const safeIndex = ((nextIndex % total) + total) % total;

      tabs.forEach((tab, idx) => {
        const isSelected = idx === safeIndex;
        tab.setAttribute('aria-selected', String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
        tab.toggleAttribute('focusgroupstart', isSelected);
      });

      panels.forEach((panel, idx) => {
        const isSelected = idx === safeIndex;
        if (isSelected) {
          panel.removeAttribute('hidden');
          panel.tabIndex = 0;
        } else {
          panel.removeAttribute('tabindex');
          if (supportsUntilFound) {
            panel.setAttribute('hidden', 'until-found');
          } else {
            panel.hidden = true;
          }
        }
      });

      if (counterEl) {
        counterEl.textContent = `${safeIndex + 1} / ${total}`;
      }

      const activeTab = tabs[safeIndex];
      if (focusTab) {
        activeTab.focus({ preventScroll: true });
      }
      if (scrollTab) {
        try {
          activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
        } catch {
          const left = activeTab.offsetLeft - tablist.clientWidth / 2 + activeTab.offsetWidth / 2;
          tablist.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        }
      }
    };

    const getSelectedIndex = () =>
      Math.max(
        0,
        tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')
      );

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectIndex(idx, { focusTab: false, scrollTab: true }));

      // Roving keyboard navigation (selection follows focus) across all browsers
      tab.addEventListener('keydown', (e) => {
        let targetIdx = null;
        if (e.key === 'ArrowRight') targetIdx = idx + 1;
        else if (e.key === 'ArrowLeft') targetIdx = idx - 1;
        else if (e.key === 'Home') targetIdx = 0;
        else if (e.key === 'End') targetIdx = tabs.length - 1;

        if (targetIdx !== null) {
          e.preventDefault();
          selectIndex(targetIdx, { focusTab: true, scrollTab: true });
        }
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        selectIndex(getSelectedIndex() - 1, { focusTab: false, scrollTab: true });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        selectIndex(getSelectedIndex() + 1, { focusTab: false, scrollTab: true });
      });
    }

    // Sync tab selection when browser Find-in-Page matches text inside a hidden="until-found" panel
    panels.forEach((panel, idx) => {
      panel.addEventListener('beforematch', () => {
        selectIndex(idx, { focusTab: false, scrollTab: true });
      });
    });
  });

  // 5. Native <dialog closedby="any"> Lightbox + Fallback for browsers without closedBy
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');

  if (lightbox && lightboxImg && lightboxCaption) {
    document.querySelectorAll('.artifact-trigger, .artifact-trigger-inline').forEach((btn) => {
      btn.addEventListener('click', () => {
        const src = btn.getAttribute('data-lightbox');
        const caption = btn.getAttribute('data-caption') || '';
        lightboxImg.src = src;
        lightboxImg.alt = caption;
        lightboxCaption.textContent = caption;
        lightbox.showModal();
      });
    });

    if (lightboxClose) {
      lightboxClose.addEventListener('click', () => lightbox.close());
    }

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      lightbox.addEventListener('click', (event) => {
        if (event.target !== lightbox) return;
        const rect = lightbox.getBoundingClientRect();
        const isDialogContent =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isDialogContent) {
          lightbox.close();
        }
      });
    }
  }

  // 6. Active Section Scroll Spy
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  if ('IntersectionObserver' in window && sections.length && navLinks.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navLinks.forEach((link) => {
              const active = link.getAttribute('href') === `#${id}`;
              link.classList.toggle('is-active', active);
              if (active) {
                link.setAttribute('aria-current', 'true');
              } else {
                link.removeAttribute('aria-current');
              }
            });
          }
        });
      },
      { rootMargin: '-25% 0px -60% 0px' }
    );

    sections.forEach((sec) => observer.observe(sec));
  }
})();
