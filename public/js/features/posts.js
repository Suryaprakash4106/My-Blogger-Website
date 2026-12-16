import { api, assetURL } from '../core/api.js';
import { state } from '../core/state.js';
import { escapeHTML as esc, dateLabel, readMinutes, markdownToHTML, toast, icon, formatCount } from '../core/utils.js';

const categories = ['Technology', 'Design', 'Science', 'Culture', 'AI', 'Life', 'Startup', 'Philosophy', 'General'];
const categorySymbol = { Technology: '⌘', Design: '✳', Science: '∿', Culture: '◌', AI: '✧', Life: '❋', Startup: '↗', Philosophy: '∞', General: '✦' };
const safeImage = value => /^\/(uploads\/)|^https:\/\//i.test(value || '') ? esc(assetURL(value)) : '';

function coverArt(post, { index = 1, tone = 'ink', featured = false, loading = 'lazy', className = '' } = {}) {
  const cover = safeImage(post.coverImage);
  const symbol = categorySymbol[post.category] || '✦';
  return `<div class="cover-art${featured ? ' cover-art--featured' : ''}${className ? ` ${className}` : ''}" data-tone="${tone}">
    <div class="cover-art__fallback" aria-hidden="true">
      <span class="cover-art__index">${String(index).padStart(2, '0')}</span>
      <span class="cover-art__glyph">${symbol}</span>
      <span class="cover-art__label">${esc(post.category || 'General')}</span>
    </div>
    ${cover ? `<img class="cover-art__img" src="${cover}" alt="" loading="${loading}" decoding="async"${featured ? ' fetchpriority="high"' : ''}>` : ''}
  </div>`;
}

function homeMasthead(stats) {
  const statItems = stats ? [
    ['Stories', stats.posts],
    ['Reads', stats.views],
    ['Appreciations', stats.likes]
  ] : [];
  const statsMarkup = statItems.length
    ? `<dl class="home-stats" aria-label="Journal at a glance" data-reveal style="--reveal-delay:140ms">
        ${statItems.map(([label, value]) => `<div class="home-stat"><dt class="home-stat__label">${label}</dt><dd class="home-stat__value">${esc(formatCount(value))}</dd></div>`).join('')}
      </dl>`
    : '';

  return `<section class="home-section home-masthead" aria-labelledby="home-title">
    <div class="home-masthead__copy" data-reveal>
      <p class="home-kicker"><span class="home-kicker__mark" aria-hidden="true"></span> Independent ideas · Since 2025</p>
      <h1 class="home-masthead__title" id="home-title">Read slowly.<br><span class="home-em">Think freely.</span></h1>
    </div>
    <div class="home-masthead__aside" data-reveal style="--reveal-delay:70ms">
      <p class="home-masthead__intro">NEXUS is an independent journal for curious minds. Long reads, bright ideas and a little more room to think.</p>
      <div class="home-masthead__actions">
        <a class="home-btn home-btn--solid" href="#/stories">Explore stories ${icon('arrow-up-right')}</a>
        <button class="home-btn home-btn--outline" type="button" data-action="start-writing">Write with us</button>
      </div>
    </div>
    ${statsMarkup}
  </section>`;
}

function homeError(message) {
  return `<section class="home-section home-state-section" aria-labelledby="home-state-title">
    <div class="home-state home-state--error" role="alert" data-reveal>
      <span class="home-label"><span class="home-label__mark" aria-hidden="true"></span> Off the shelf</span>
      <h2 id="home-state-title">The journal is out of reach.</h2>
      <p>${esc(message || 'The stories could not be loaded right now.')}</p>
      <button class="home-btn home-btn--solid" type="button" data-action="retry">Try again ${icon('arrow-right')}</button>
    </div>
  </section>`;
}

function homeEmpty() {
  return `<section class="home-section home-state-section" aria-labelledby="home-state-title">
    <div class="home-state" data-reveal>
      <span class="home-label"><span class="home-label__mark" aria-hidden="true"></span> Page one, blank</span>
      <h2 id="home-state-title">The first story is still <span class="home-em">unwritten.</span></h2>
      <p>Nothing has been published yet. If you have a thought worth sharing, this is a good place to start.</p>
      <div class="home-state__actions">
        <button class="home-btn home-btn--solid" type="button" data-action="start-writing">Write the first story ${icon('arrow-up-right')}</button>
        <a class="home-btn home-btn--outline" href="#/about">About NEXUS</a>
      </div>
    </div>
  </section>`;
}

function featuredStory(post) {
  const title = esc(post.title || 'Untitled story');
  const category = esc(post.category || 'General');
  const excerpt = esc(post.excerpt || '');
  const author = esc(post.author || 'NEXUS writer');
  const date = dateLabel(post.createdAt);
  const views = formatCount(post.views ?? 0);

  return `<section class="home-cover" aria-labelledby="cover-story-title">
    <div class="home-cover__bar" data-reveal>
      <span class="home-label"><span class="home-label__mark" aria-hidden="true"></span> Cover story</span>
      <span class="home-cover__count">No. 01</span>
    </div>
    <article class="cover-story" data-reveal style="--reveal-delay:80ms">
      <a class="cover-story__link" href="#/story/${esc(post._id)}" aria-label="Read ${title}">
        ${coverArt(post, { index: 1, tone: 'accent', featured: true, loading: 'eager', className: 'cover-story__art' })}
        <div class="cover-story__body">
          <div class="cover-story__meta">
            <span class="home-tag">${category}</span>
            ${date ? `<time>${date}</time>` : ''}
          </div>
          <h2 class="cover-story__title" id="cover-story-title">${title}</h2>
          ${excerpt ? `<p class="cover-story__excerpt">${excerpt}</p>` : ''}
          <div class="cover-story__footer">
            <div class="cover-story__byline">
              <span>By ${author}</span>
              <span class="home-dot" aria-hidden="true">·</span>
              <span>${views} reads</span>
            </div>
            <span class="cover-story__cta">Read story <span class="cover-story__arrow" aria-hidden="true">${icon('arrow-up-right')}</span></span>
          </div>
        </div>
      </a>
    </article>
  </section>`;
}

function bentoVariant(index, count) {
  if (count === 5) return ['lead', 'tall', 'tile-side', 'compact', 'text'][index] || '';
  if (count === 1) return 'side';
  if (count === 3 && index === 2) return 'side';
  return '';
}

function bentoCard(post, index, count) {
  const variant = bentoVariant(index, count);
  const number = String(index + 2).padStart(2, '0');
  const title = esc(post.title || 'Untitled story');
  const category = esc(post.category || 'General');
  const excerpt = esc(post.excerpt || '');
  const author = esc(post.author || 'NEXUS writer');
  const date = dateLabel(post.createdAt);
  const tone = ['ink', 'accent', 'surface', 'ink', 'surface'][index % 5];
  const art = variant === 'text' ? '' : coverArt(post, { index: index + 2, tone, className: 'bento-card__art' });

  return `<article class="bento-card${variant ? ` bento-card--${variant}` : ''}" data-reveal style="--reveal-delay:${Math.min(index, 4) * 70}ms">
    <a class="bento-card__link" href="#/story/${esc(post._id)}" aria-label="Read ${title}">
      ${art}
      ${variant === 'text' ? `<span class="bento-card__watermark" aria-hidden="true">${categorySymbol[post.category] || '✦'}</span>` : ''}
      <div class="bento-card__body">
        <div class="bento-card__meta">
          <span class="home-tag">${category}</span>
          <span class="bento-card__num" aria-hidden="true">${number}</span>
        </div>
        <h3 class="bento-card__title">${title}</h3>
        ${excerpt ? `<p class="bento-card__excerpt">${excerpt}</p>` : ''}
        <div class="bento-card__footer">
          <div class="bento-card__byline">
            <span>${author}</span>
            ${date ? `<span class="home-dot" aria-hidden="true">·</span><time>${date}</time>` : ''}
          </div>
          <span class="bento-card__arrow" aria-hidden="true">${icon('arrow-up-right')}</span>
        </div>
      </div>
    </a>
  </article>`;
}

function bentoGrid(posts) {
  const count = posts.length;
  return `<section class="home-section home-bento" aria-labelledby="bento-title">
    <div class="home-section-head" data-reveal>
      <div>
        <p class="home-kicker"><span class="home-kicker__mark" aria-hidden="true"></span> Fresh from the journal</p>
        <h2 id="bento-title">Worth your <span class="home-em">time.</span></h2>
      </div>
      <a class="home-text-link" href="#/stories">All stories ${icon('arrow-right')}</a>
    </div>
    <div class="bento-grid" data-count="${count}">
      ${posts.map((post, index) => bentoCard(post, index, count)).join('')}
    </div>
  </section>`;
}

function homeSubjects() {
  return `<section class="home-section home-subjects" aria-labelledby="subjects-title">
    <div class="home-section-head" data-reveal>
      <div>
        <p class="home-kicker"><span class="home-kicker__mark" aria-hidden="true"></span> Follow your curiosity</p>
        <h2 id="subjects-title">Browse by <span class="home-em">subject.</span></h2>
      </div>
    </div>
    <ol class="subject-list" data-reveal style="--reveal-delay:80ms">
      ${categories.map((category, index) => `<li>
        <a class="subject-link" href="#/stories?category=${encodeURIComponent(category)}">
          <span class="subject-num">${String(index + 1).padStart(2, '0')}</span>
          <span class="subject-name">${esc(category)}</span>
          <span class="subject-symbol" aria-hidden="true">${categorySymbol[category] || '✦'}</span>
          ${icon('arrow-up-right', 'subject-arrow')}
        </a>
      </li>`).join('')}
    </ol>
  </section>`;
}

function homeInvite() {
  return `<section class="home-section home-invite" aria-labelledby="invite-title">
    <div class="home-invite__inner" data-reveal>
      <div>
        <p class="home-kicker"><span class="home-kicker__mark" aria-hidden="true"></span> Your turn</p>
        <h2 id="invite-title">Have a thought worth <span class="home-em">keeping?</span></h2>
      </div>
      <div class="home-invite__actions">
        <button class="home-btn home-btn--invert" type="button" data-action="start-writing">Write with us ${icon('arrow-up-right')}</button>
        <a class="home-invite__link" href="#/about">About the journal</a>
      </div>
    </div>
  </section>`;
}

export function homeLoading() {
  return `<div class="home-page home-skeleton" role="status" aria-live="polite" aria-busy="true">
    <span class="sr-only">Opening the journal…</span>
    <div class="home-section home-skeleton__masthead" aria-hidden="true">
      <div class="home-skeleton__copy">
        <span class="sk sk--kicker"></span>
        <span class="sk sk--title"></span>
        <span class="sk sk--title sk--short"></span>
      </div>
      <div class="home-skeleton__aside">
        <span class="sk sk--line"></span>
        <span class="sk sk--line"></span>
        <span class="sk sk--line sk--short"></span>
        <span class="sk sk--button"></span>
      </div>
      <div class="home-skeleton__stats">
        <span class="sk sk--stat"></span>
        <span class="sk sk--stat"></span>
        <span class="sk sk--stat"></span>
      </div>
    </div>
    <div class="home-section home-skeleton__cover" aria-hidden="true">
      <span class="sk sk--bar"></span>
      <span class="sk sk--cover"></span>
    </div>
    <div class="home-section home-skeleton__bento" aria-hidden="true">
      <span class="sk sk--bento-a"></span>
      <span class="sk sk--bento-b"></span>
      <span class="sk sk--bento-c"></span>
      <span class="sk sk--bento-d"></span>
      <span class="sk sk--bento-e"></span>
    </div>
  </div>`;
}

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
  let stories = [];
  let stats = null;
  try {
    const [data, counts] = await Promise.all([api('/posts?limit=6'), api('/stats').catch(() => null)]);
    stories = data.posts || [];
    stats = counts;
  } catch (error) {
    return `<div class="home-page">${homeMasthead(stats)}${homeError(error.message)}</div>`;
  }

  if (!stories.length) {
    return `<div class="home-page">${homeMasthead(stats)}${homeEmpty()}${homeInvite()}</div>`;
  }

  const [featured, ...rest] = stories;
  return `<div class="home-page">
    ${homeMasthead(stats)}
    ${featuredStory(featured)}
    ${rest.length ? bentoGrid(rest.slice(0, 5)) : ''}
    ${homeSubjects()}
    ${homeInvite()}
  </div>`;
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
