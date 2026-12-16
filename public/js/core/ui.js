const THEME_COLORS = { light: '#f2f1ec', dark: '#0d0e12' };
const desktopQuery = window.matchMedia('(min-width: 901px)');
let initialized = false;

function readStoredTheme() {
  try {
    const value = localStorage.getItem('nexus_theme');
    return value === 'dark' || value === 'light' ? value : '';
  } catch {
    return '';
  }
}

function storeTheme(theme) {
  try {
    localStorage.setItem('nexus_theme', theme);
  } catch {
    // The theme still applies for this page view when storage is unavailable.
  }
}

function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncThemeUI() {
  const theme = currentTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  const button = document.querySelector('#theme-toggle');

  if (button) {
    const label = `Switch to ${next} mode`;
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[theme]);
}

function applyTheme(theme, { persist = true } = {}) {
  if (theme !== 'dark' && theme !== 'light') return;
  document.documentElement.dataset.theme = theme;
  if (persist) storeTheme(theme);
  syncThemeUI();
}

function initTheme() {
  const button = document.querySelector('#theme-toggle');
  button?.addEventListener('click', () => {
    applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  });

  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  systemTheme.addEventListener?.('change', event => {
    if (readStoredTheme()) return;
    document.documentElement.dataset.theme = event.matches ? 'dark' : 'light';
    syncThemeUI();
  });

  syncThemeUI();
}

function getMenu() {
  return document.querySelector('#mobile-menu');
}

function getMenuToggle() {
  return document.querySelector('#menu-toggle');
}

function setPageInert(inert) {
  document.querySelectorAll('#main-content, .site-footer').forEach(element => {
    element.inert = inert;
  });
}

function setMenu(open, { restoreFocus = false } = {}) {
  const menu = getMenu();
  const toggle = getMenuToggle();
  if (!menu || !toggle) return;

  const isOpen = !menu.hidden;
  if (open && !isOpen) {
    closeAccountPanel();
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close menu');
    document.body.classList.add('menu-open');
    setPageInert(true);

    const firstItem = menu.querySelector('a[href], button:not([disabled])');
    if (firstItem) requestAnimationFrame(() => firstItem.focus({ preventScroll: true }));
    return;
  }

  if (isOpen) {
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('menu-open');
    setPageInert(false);
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }
}

function closeAccountPanel({ restoreFocus = false } = {}) {
  document.querySelectorAll('[data-account-toggle][aria-expanded="true"]').forEach(trigger => {
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    trigger.setAttribute('aria-expanded', 'false');
    if (panel) panel.hidden = true;
    if (restoreFocus) trigger.focus({ preventScroll: true });
  });
}

function toggleAccountPanel(trigger) {
  const panel = document.getElementById(trigger.getAttribute('aria-controls'));
  if (!panel) return;

  const willOpen = panel.hidden;
  closeAccountPanel();
  if (willOpen) {
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
  }
}

function updateHeaderState() {
  const header = document.querySelector('#site-header');
  if (header) header.classList.toggle('is-scrolled', window.scrollY > 4);
}

function initHeaderState() {
  let scheduled = false;
  const update = () => {
    updateHeaderState();
    scheduled = false;
  };

  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }, { passive: true });

  updateHeaderState();
}

function initMenuInteractions() {
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const accountTrigger = target.closest('[data-account-toggle]');
    if (accountTrigger) {
      toggleAccountPanel(accountTrigger);
      return;
    }

    const menuToggle = target.closest('#menu-toggle');
    if (menuToggle) {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
      return;
    }

    if (!target.closest('.account')) closeAccountPanel();

    const accountItem = target.closest('.account-panel a, .account-panel button');
    if (accountItem) closeAccountPanel();

    const menu = target.closest('#mobile-menu');
    if (menu) {
      const menuItem = target.closest('a[href], [data-action]');
      if (menuItem) setMenu(false);
      return;
    }

    if (!getMenu()?.hidden && target.closest('.site-header .wordmark')) {
      setMenu(false);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;

    if (getMenu() && !getMenu().hidden) {
      setMenu(false, { restoreFocus: true });
      return;
    }

    if (document.querySelector('[data-account-toggle][aria-expanded="true"]')) {
      closeAccountPanel({ restoreFocus: true });
    }
  });

  desktopQuery.addEventListener?.('change', event => {
    if (event.matches) setMenu(false);
    else closeAccountPanel();
  });
}

export function closeMenus() {
  setMenu(false);
  closeAccountPanel();
}

let revealObserver = null;

function getRevealObserver() {
  if (!('IntersectionObserver' in window)) return null;
  if (revealObserver) return revealObserver;

  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      revealObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });

  return revealObserver;
}

export function initReveal(scope = document) {
  const elements = [...scope.querySelectorAll('[data-reveal]:not([data-reveal-bound])')];
  if (!elements.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = getRevealObserver();
  if (!observer) return;

  elements.forEach(element => {
    element.dataset.revealBound = 'true';
    element.classList.add('reveal-pending');
    observer.observe(element);
  });
}

export function initUI() {
  if (initialized) return;
  initialized = true;

  initTheme();
  initHeaderState();
  initMenuInteractions();
}
