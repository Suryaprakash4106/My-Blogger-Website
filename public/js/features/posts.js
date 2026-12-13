import { api, assetURL } from '../core/api.js';
import { state } from '../core/state.js';
import { escapeHTML as esc, dateLabel, readMinutes, markdownToHTML, toast } from '../core/utils.js';

const categories = ['Technology', 'Design', 'Science', 'Culture', 'AI', 'Life', 'Startup', 'Philosophy', 'General'];
const categorySymbol = { Technology: '⌘', Design: '✳', Science: '∿', Culture: '◌', AI: '✧', Life: '❋', Startup: '↗', Philosophy: '∞', General: '✦' };
const safeImage = value => /^\/(uploads\/)|^https:\/\//i.test(value || '') ? esc(assetURL(value)) : '';

export function storyCard(post) {
  const cover = safeImage(post.coverImage);
  const words = `${esc(post.title || '')}`;
  return `<article class="story-card"><a href="#/story/${esc(post._id)}" aria-label="Read ${words}">
    <div class="story-art">${cover ? `<img loading="lazy" src="${cover}" alt="Cover for ${words}">` : `<span aria-hidden="true">${categorySymbol[post.category] || '✦'}</span>`}</div>
    <div class="story-meta"><span>${esc(post.category || 'General')}</span><span>·</span><span>${readMinutes(post.content || post.excerpt)} min read</span></div>
    <h3>${words}</h3><p>${esc(post.excerpt || '')}</p></a>
    <div class="story-meta"><span>${esc(post.author || 'NEXUS writer')}</span><span>·</span><time>${dateLabel(post.createdAt)}</time></div></article>`;
}

function collection(posts) { return posts.length ? `<div class="story-grid">${posts.map(storyCard).join('')}</div>` : '<div class="empty-state">No stories here yet. Try another search or category.</div>'; }

export async function homePage() {
  let stories = [], stats = { posts: '—', views: '—', likes: '—' };
  try { const [data, counts] = await Promise.all([api('/posts?limit=6'), api('/stats')]); stories = data.posts; stats = counts; } catch {}
  return `<section class="home-hero"><div class="hero-copy"><span class="eyebrow">Independent ideas · Since 2025</span>
    <h1>Read slowly.<br><em>Think freely.</em></h1><p>NEXUS is an independent journal for curious minds. Long reads, bright ideas and a little more room to think.</p>
    <div class="hero-actions"><a class="button" href="#/stories">Explore the stories <span aria-hidden="true">↗</span></a><button class="button secondary" data-action="start-writing">Write with us</button></div>
    <div class="story-meta" style="margin-top:2rem"><span>${stats.posts} stories</span><span>·</span><span>${stats.views} reads</span><span>·</span><span>${stats.likes} appreciations</span></div></div>
    <div class="hero-art" aria-label="NEXUS journal illustration"><span>Ideas<br>in<br>orbit.</span><small>Vol. 01 — Curiosity</small></div></section>
    <section class="section"><div class="section-heading"><div><span class="eyebrow">Fresh from the journal</span><h2>Worth your <em>time.</em></h2></div><a class="text-button" href="#/stories">All stories →</a></div>${collection(stories)}</section>
    <section class="section" style="padding-top:0"><div class="section-heading"><div><span class="eyebrow">Follow your curiosity</span><h2>Browse by subject.</h2></div></div><div class="category-band">${categories.map(category => `<a class="pill" href="#/stories?category=${encodeURIComponent(category)}">${esc(category)}</a>`).join('')}</div></section>`;
}

export async function storiesPage({ category = 'All', search = '', page = 1 } = {}) {
  state.category = category; state.search = search; state.page = page;
  const params = new URLSearchParams({ category, search, page: String(page), limit: '9' });
  let data;
  try { data = await api(`/posts?${params}`); }
  catch (error) { return `<section class="page-shell"><h1 class="page-heading">The journal</h1><p class="empty-state">${esc(error.message)}</p></section>`; }
  return `<section class="page-shell"><div class="page-intro"><span class="eyebrow">Read something unexpected</span><h1 class="page-heading">The journal.</h1><p>Field notes and considered ideas from across our little corner of the internet.</p></div>
    <form class="stories-toolbar" id="stories-search"><input class="search-input" name="search" type="search" placeholder="Search stories…" value="${esc(search)}" aria-label="Search stories"><button class="button secondary">Search</button></form>
    <div class="toolbar" aria-label="Filter stories by category">${['All', ...categories].map(item => `<button class="filter-button" data-action="filter-category" data-category="${esc(item)}" aria-pressed="${item === category}">${esc(item)}</button>`).join('')}</div>
    <div style="margin-top:1.5rem">${collection(data.posts)}</div><div class="pagination">${data.page > 1 ? `<button class="button quiet" data-action="page" data-page="${data.page - 1}">← Newer</button>` : ''}${data.page < data.pages ? `<button class="button quiet" data-action="page" data-page="${data.page + 1}">Older →</button>` : ''}</div></section>`;
}

export async function postPage(id) {
  try {
    const post = await api(`/posts/${encodeURIComponent(id)}`);
    state.currentPost = post;
    const [comments, related] = await Promise.all([api(`/posts/${post._id}/comments`), api(`/posts?category=${encodeURIComponent(post.category)}&limit=3`)]);
    const cover = safeImage(post.coverImage);
    const bookmarked = state.favorites.includes(post._id);
    const relatedPosts = related.posts.filter(item => item._id !== post._id).slice(0, 2);
    return `<article class="post-layout"><div class="post-head"><a class="text-button" href="#/stories">← All stories</a><p class="eyebrow">${esc(post.category)} · ${readMinutes(post.content)} minute read</p><h1>${esc(post.title)}</h1><div class="story-meta"><span>By ${esc(post.author)}</span><span>·</span><time>${dateLabel(post.createdAt)}</time><span>·</span><span>${post.views} reads</span></div></div>
      ${cover ? `<img class="post-cover" src="${cover}" alt="Cover for ${esc(post.title)}">` : ''}<div class="prose">${markdownToHTML(post.content)}</div>
      <div class="toolbar" style="margin:2rem 0">${(post.tags || []).map(tag => `<a class="pill" href="#/stories?search=${encodeURIComponent(tag)}">#${esc(tag)}</a>`).join('')}</div>
      <div class="post-actions"><button class="button accent" data-action="like" data-id="${esc(post._id)}">♡ Appreciate <span>${post.likes?.length || 0}</span></button><button class="button secondary" data-action="bookmark" data-id="${esc(post._id)}">${bookmarked ? 'Saved ✓' : '＋ Save for later'}</button><button class="button quiet" data-action="share">Share story</button></div>
      <section class="comments"><span class="eyebrow">The conversation</span><h2 class="page-heading">Thoughts welcome.</h2><form id="comment-form"><div class="field"><label for="comment-name">Your name</label><input id="comment-name" name="name" required maxlength="80" value="${esc(state.user?.firstName || '')}"></div><div class="field"><label for="comment-email">Email (optional)</label><input id="comment-email" name="email" type="email" maxlength="160"></div><div class="field"><label for="comment-text">Your comment</label><textarea id="comment-text" name="text" required maxlength="2000"></textarea></div><button class="button" type="submit">Add to the conversation</button></form>
      <div id="comment-list">${comments.map(comment => `<div class="comment"><strong>${esc(comment.name)}</strong><time class="story-meta"> · ${dateLabel(comment.createdAt)}</time><p>${esc(comment.text)}</p></div>`).join('') || '<p class="empty-state">Be the first to share a thought.</p>'}</div></section>
      ${relatedPosts.length ? `<section class="section" style="padding:4rem 0 0"><div class="section-heading"><h2>Keep wandering.</h2></div><div class="story-grid">${relatedPosts.map(storyCard).join('')}</div></section>` : ''}</article>`;
  } catch (error) { return `<section class="page-shell"><a class="text-button" href="#/stories">← Back to stories</a><h1 class="page-heading">We couldn't find that story.</h1><p>${esc(error.message)}</p></section>`; }
}

export async function addComment(form) {
  if (!state.currentPost) return;
  const body = Object.fromEntries(new FormData(form));
  try { await api(`/posts/${state.currentPost._id}/comments`, { method: 'POST', body }); toast('Your thought has been added.'); location.reload(); }
  catch (error) { toast(error.message); }
}

export async function appreciate(id) {
  if (!state.user) return toast('Sign in to appreciate a story.');
  try { await api(`/posts/${id}/like`, { method: 'POST' }); location.reload(); }
  catch (error) { toast(error.message); }
}

export function toggleBookmark(id) {
  state.favorites = state.favorites.includes(id) ? state.favorites.filter(item => item !== id) : [...state.favorites, id];
  localStorage.setItem('nexus_bookmarks', JSON.stringify(state.favorites));
  toast(state.favorites.includes(id) ? 'Saved to your reading list.' : 'Removed from your reading list.');
}

export async function savedPage() {
  if (!state.favorites.length) return '<section class="page-shell"><span class="eyebrow">Your reading list</span><h1 class="page-heading">A story for later.</h1><p class="empty-state">Save stories as you browse and they will collect here.</p></section>';
  try {
    const stories = (await Promise.all(state.favorites.map(id => api(`/posts/${encodeURIComponent(id)}`).catch(() => null)))).filter(Boolean);
    return `<section class="page-shell"><span class="eyebrow">Your reading list</span><h1 class="page-heading">Saved for later.</h1><div class="story-grid">${stories.map(storyCard).join('')}</div></section>`;
  } catch (error) { return `<section class="page-shell"><p>${esc(error.message)}</p></section>`; }
}
