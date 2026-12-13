import { state } from './core/state.js';
import { toast, escapeHTML } from './core/utils.js';
import { openAuth, submitAuth, signOut } from './features/auth.js';
import { homePage, storiesPage, postPage, savedPage, addComment, appreciate, toggleBookmark } from './features/posts.js';
import { editorPage, updatePreview, uploadCover, saveStory } from './features/editor.js';
import { dashboardPage, adminPage, deletePost, moderate } from './features/dashboard.js';

const root = document.querySelector('#main-content');
const headerActions = document.querySelector('#header-actions');
const dialog = document.querySelector('#auth-dialog');

function renderHeader() {
  headerActions.innerHTML = state.user
    ? `<a class="text-button optional-action" href="#/saved">Reading list</a><span class="story-meta user-name">${escapeHTML(state.user.firstName || state.user.username)}</span><a class="button secondary optional-action" href="#/dashboard">My desk</a>${state.user.role === 'admin' ? '<a class="text-button optional-action" href="#/admin">Editor</a>' : ''}<button class="button" data-action="write">Write a story</button><button class="text-button" data-action="sign-out">Sign out</button>`
    : `<button class="text-button" data-action="login">Sign in</button><button class="button" data-action="register">Join NEXUS</button>`;
}

function routeInfo() {
  const raw = location.hash.replace(/^#\/?/, '') || '';
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  return { page: parts[0] || 'home', id: parts[1] || '', params: new URLSearchParams(query) };
}

async function render() {
  renderHeader();
  const { page, id, params } = routeInfo();
  document.querySelectorAll('[data-nav]').forEach(link => {
    const selected = (page === 'home' && link.dataset.nav === 'home') || (['stories', 'story'].includes(page) && link.dataset.nav === 'stories') || link.dataset.nav === page;
    if (selected) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
  root.innerHTML = '<div class="loading-state">Opening the journal…</div>';
  if (['dashboard', 'write', 'admin', 'saved'].includes(page) && !state.user && ['dashboard', 'write', 'admin'].includes(page)) {
    openAuth('login', render);
    root.innerHTML = '<section class="page-shell"><p class="empty-state">Sign in to continue to your writing desk.</p></section>';
    return;
  }
  try {
    if (page === 'home') root.innerHTML = await homePage();
    else if (page === 'stories') root.innerHTML = await storiesPage({ category: params.get('category') || 'All', search: params.get('search') || '', page: Number(params.get('page')) || 1 });
    else if (page === 'story' && id) root.innerHTML = await postPage(id);
    else if (page === 'write') root.innerHTML = await editorPage(id);
    else if (page === 'dashboard') root.innerHTML = await dashboardPage();
    else if (page === 'admin') root.innerHTML = await adminPage();
    else if (page === 'saved') root.innerHTML = await savedPage();
    else if (page === 'about') root.innerHTML = `<section class="page-shell"><span class="eyebrow">A note from the editors</span><h1 class="page-heading">The internet could use<br><em>more thoughtful corners.</em></h1><p class="about-copy">NEXUS is a home for people who like to follow an idea until it becomes something worth sharing. We believe the best writing makes space for curiosity, craft and <em>conversation.</em></p><p><a class="button" href="#/stories">Read a story</a></p></section>`;
    else root.innerHTML = '<section class="page-shell"><h1 class="page-heading">This page wandered off.</h1><a href="#/">Back home</a></section>';
  } catch (error) {
    root.innerHTML = `<section class="page-shell"><h1 class="page-heading">Something interrupted the reading.</h1><p>${escapeHTML(error.message)}</p><button class="button" data-action="retry">Try again</button></section>`;
  }
}

function goToStories({ category = 'All', search = '', page = 1 } = {}) {
  const query = new URLSearchParams();
  if (category !== 'All') query.set('category', category);
  if (search) query.set('search', search);
  if (page > 1) query.set('page', String(page));
  location.hash = `#/stories${query.size ? `?${query}` : ''}`;
}

window.addEventListener('hashchange', render);
document.addEventListener('click', async event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  const button = event.target.closest('[data-action]');
  const id = button.dataset.id;
  if (action === 'login' || action === 'register') openAuth(action, render);
  if (action === 'auth-switch') openAuth(dialog.dataset.mode === 'register' ? 'login' : 'register', render);
  if (action === 'close-auth') dialog.close();
  if (action === 'toggle-password') {
    const input = dialog.querySelector('#password');
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
    button.setAttribute('aria-pressed', String(visible));
    button.innerHTML = visible
      ? '<svg class="eye-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.9M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10 10 0 0 0 3-.4"/></svg>'
      : '<svg class="eye-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    input.focus();
  }
  if (action === 'write' || action === 'start-writing') {
    location.hash = '#/write';
    if (!state.user) openAuth('register', render);
  }
  if (action === 'sign-out') signOut(render);
  if (action === 'filter-category') goToStories({ category: button.dataset.category, search: state.search });
  if (action === 'page') goToStories({ category: state.category, search: state.search, page: Number(button.dataset.page) });
  if (action === 'like') await appreciate(id);
  if (action === 'bookmark') { toggleBookmark(id); await render(); }
  if (action === 'share') {
    try { await navigator.clipboard.writeText(location.href); toast('Story link copied.'); }
    catch { toast('Copy the story link from your browser address bar.'); }
  }
  if (action === 'delete-post') await deletePost(id);
  if (action === 'toggle-role' || action === 'delete-user' || action === 'delete-comment') await moderate(action, id, button.dataset.role);
  if (action === 'retry') await render();
});

document.addEventListener('submit', async event => {
  if (event.target.id === 'auth-form') { event.preventDefault(); await submitAuth(event.target); }
  if (event.target.id === 'stories-search') { event.preventDefault(); goToStories({ category: state.category, search: new FormData(event.target).get('search') || '' }); }
  if (event.target.id === 'comment-form') { event.preventDefault(); await addComment(event.target); }
  if (event.target.id === 'editor-form') { event.preventDefault(); await saveStory(event.target); }
});

document.addEventListener('input', event => {
  if (event.target.id === 'post-content') updatePreview(event.target.value);
});
document.addEventListener('change', event => {
  if (event.target.id === 'cover-file') uploadCover(event.target);
});

document.querySelector('#theme-toggle').addEventListener('click', event => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('nexus_theme', next);
  event.currentTarget.textContent = `Switch to ${next === 'dark' ? 'light' : 'dark'} mode`;
});
document.querySelector('#menu-toggle').addEventListener('click', event => {
  const nav = document.querySelector('.primary-nav');
  const open = nav.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(open));
});

const savedTheme = localStorage.getItem('nexus_theme') || 'light';
document.documentElement.dataset.theme = savedTheme;
document.querySelector('#theme-toggle').textContent = `Switch to ${savedTheme === 'dark' ? 'light' : 'dark'} mode`;
if (location.hash) render(); else render();
