/* ═══════════════════════════════════════════
   NEXUS BLOG — app.js (Frontend SPA)
   All API calls → /api/*  (same origin)
═══════════════════════════════════════════ */

const API = '';   // same-origin; change to 'http://localhost:3000' for dev cross-origin

// ── State ──
let currentUser = null;
let currentToken = null;
let currentPage = 'intro';
let currentPost = null;
let allPosts = [];
let filterCategory = 'All';
let searchQuery = '';
let currentPageNum = 1;
const PAGE_SIZE = 9;
let previousPage = 'blog';

// ══════════════════════════════════════════
// INIT
// ══════════════════════════════════════════
window.addEventListener('DOMContentLoaded', () => {
  initCursor();
  initTheme();
  restoreSession();
  initReveal();
  showPage('intro');
});

// ══════════════════════════════════════════
// SESSION
// ══════════════════════════════════════════
function restoreSession() {
  const token = localStorage.getItem('nexus_token');
  const user  = localStorage.getItem('nexus_user');
  if (token && user) {
    currentToken = token;
    currentUser  = JSON.parse(user);
    applyUserUI();
  }
}

function applyUserUI() {
  const navbar = document.getElementById('navbar');
  const footer = document.getElementById('main-footer');
  navbar.style.display = 'flex';
  footer.style.display = 'block';

  const av = document.getElementById('nav-avatar');
  const nm = document.getElementById('nav-username');
  av.textContent = (currentUser.firstName || 'U')[0].toUpperCase();
  nm.textContent = currentUser.firstName || currentUser.username;

  // Show dashboard link
  document.getElementById('nav-dashboard').style.display = 'inline';

  // Admin link
  const adminLink = document.getElementById('nav-admin');
  adminLink.style.display = currentUser.role === 'admin' ? 'inline' : 'none';

  // Pre-fill editor author
  const eAuthor = document.getElementById('e-author');
  if (eAuthor) eAuthor.value = `${currentUser.firstName} ${currentUser.lastName}`;
}

// ══════════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════════
function showPage(name) {
  if (name === 'login' || name === 'register' || name === 'intro') {
    // These pages are accessible without login
  } else {
    if (!currentUser) { showPage('login'); return; }
  }

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + name);
  if (!target) return;
  target.classList.add('active');
  previousPage = currentPage;
  currentPage = name;
  window.scrollTo(0, 0);

  // Update nav active state
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  const navEl = document.getElementById('nav-' + name);
  if (navEl) navEl.classList.add('active');

  // Load page data
  if (name === 'home')      loadHome();
  if (name === 'blog')      loadBlog();
  if (name === 'dashboard') loadDashboard();
  if (name === 'admin')     loadAdmin();
}

function goBack() {
  showPage(previousPage === 'post' ? 'blog' : previousPage);
}

function openEditor(postId) {
  if (!currentUser) { showPage('login'); return; }
  resetEditor();
  if (postId) loadPostIntoEditor(postId);
  else document.getElementById('editor-heading').textContent = '// New Story';
  showPage('editor');
}

// ══════════════════════════════════════════
// AUTH
// ══════════════════════════════════════════
async function doLogin() {
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!email || !password) return toast('Please fill all fields', 'error');

  try {
    const res  = await apiFetch('/api/auth/login', 'POST', { email, password });
    currentToken = res.token;
    currentUser  = res.user;
    localStorage.setItem('nexus_token', currentToken);
    localStorage.setItem('nexus_user', JSON.stringify(currentUser));
    applyUserUI();
    toast(`Welcome back, ${currentUser.firstName}! 👋`, 'success');
    showPage('home');
  } catch(e) {
    toast(e.message || 'Login failed', 'error');
  }
}

async function doRegister() {
  const firstName = document.getElementById('reg-fname').value.trim();
  const lastName  = document.getElementById('reg-lname').value.trim();
  const email     = document.getElementById('reg-email').value.trim();
  const username  = document.getElementById('reg-username').value.trim();
  const password  = document.getElementById('reg-password').value;
  if (!firstName || !lastName || !email || !username || !password)
    return toast('All fields are required', 'error');

  try {
    const res  = await apiFetch('/api/auth/register', 'POST', { firstName, lastName, email, username, password });
    currentToken = res.token;
    currentUser  = res.user;
    localStorage.setItem('nexus_token', currentToken);
    localStorage.setItem('nexus_user', JSON.stringify(currentUser));
    applyUserUI();
    toast(`Account created! Welcome, ${currentUser.firstName} 🎉`, 'success');
    showPage('home');
  } catch(e) {
    toast(e.message || 'Registration failed', 'error');
  }
}

function logout() {
  currentUser = currentToken = null;
  localStorage.removeItem('nexus_token');
  localStorage.removeItem('nexus_user');
  document.getElementById('navbar').style.display = 'none';
  document.getElementById('main-footer').style.display = 'none';
  toast('Logged out successfully', 'info');
  showPage('intro');
}

// ══════════════════════════════════════════
// HOME PAGE
// ══════════════════════════════════════════
async function loadHome() {
  // Stats
  try {
    const stats = await apiFetch('/api/stats');
    document.getElementById('hs-posts').textContent    = fmt(stats.posts);
    document.getElementById('hs-views').textContent    = fmt(stats.views);
    document.getElementById('hs-likes').textContent    = fmt(stats.likes);
    document.getElementById('hs-comments').textContent = fmt(stats.comments);
  } catch {}

  // Featured posts grid
  try {
    const data = await apiFetch('/api/posts?limit=6');
    const grid = document.getElementById('home-grid');
    grid.innerHTML = data.posts.length ? data.posts.map((p, i) => cardHTML(p, i === 0)).join('') : '<p style="color:var(--text-dim);font-family:var(--f-mono);font-size:13px;">No stories yet. Be the first to publish!</p>';
  } catch {}

  // Category showcase
  const cats = ['Technology','Design','AI','Science','Culture','Life'];
  const colors = ['cat-tech','cat-design','cat-ai','cat-science','cat-culture','cat-life'];
  const emojis = ['💻','🎨','🤖','🔬','🌍','🌿'];
  const el = document.getElementById('cat-showcase');
  el.innerHTML = cats.map((c, i) => `
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);padding:24px;cursor:pointer;transition:var(--transition);"
      onmouseenter="this.style.transform='translateY(-4px)';this.style.borderColor='var(--neon-cyan)'"
      onmouseleave="this.style.transform='';this.style.borderColor=''"
      onclick="filterAndGo('${c}')">
      <div style="font-size:32px;margin-bottom:10px;">${emojis[i]}</div>
      <div style="font-family:var(--f-display);font-size:16px;font-weight:700;color:var(--text);">${c}</div>
      <span class="cat-${c.toLowerCase()} card-cat" style="position:static;display:inline-block;margin-top:8px;">${c}</span>
    </div>
  `).join('');
}

function filterAndGo(cat) {
  filterCategory = cat;
  showPage('blog');
}

// ══════════════════════════════════════════
// BLOG PAGE
// ══════════════════════════════════════════
async function loadBlog() {
  await buildFilterBar();
  await fetchAndRenderPosts();
}

async function buildFilterBar() {
  // Set active chip
  document.querySelectorAll('.filter-chip').forEach(c => {
    c.classList.toggle('active', c.textContent.trim() === filterCategory);
  });
}

async function fetchAndRenderPosts() {
  const grid = document.getElementById('blog-grid');
  grid.innerHTML = '<div class="skeleton" style="height:300px;border-radius:12px;"></div>'.repeat(6);

  try {
    let url = `/api/posts?page=${currentPageNum}&limit=${PAGE_SIZE}`;
    if (filterCategory !== 'All') url += `&category=${encodeURIComponent(filterCategory)}`;
    if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;

    const data = await apiFetch(url);
    allPosts = data.posts;

    grid.innerHTML = allPosts.length
      ? allPosts.map((p, i) => cardHTML(p, false)).join('')
      : '<p style="color:var(--text-dim);font-family:var(--f-mono);font-size:13px;padding:40px 0;grid-column:1/-1;">No stories found.</p>';

    renderPagination(data.pages);
  } catch(e) {
    grid.innerHTML = `<p style="color:var(--neon-pink);font-family:var(--f-mono);font-size:13px;">Error loading posts: ${e.message}</p>`;
  }
}

function filterCat(cat, el) {
  filterCategory = cat;
  currentPageNum = 1;
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  fetchAndRenderPosts();
}

function doSearch(val) {
  searchQuery = val;
  currentPageNum = 1;
  clearTimeout(window._searchTimer);
  window._searchTimer = setTimeout(fetchAndRenderPosts, 350);
}

function renderPagination(totalPages) {
  const pg = document.getElementById('pagination');
  if (totalPages <= 1) { pg.innerHTML = ''; return; }
  let html = '';
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="pg-btn ${i === currentPageNum ? 'active' : ''}" onclick="gotoPage(${i})">${i}</button>`;
  }
  pg.innerHTML = html;
}

function gotoPage(n) {
  currentPageNum = n;
  fetchAndRenderPosts();
  window.scrollTo(0, 0);
}

// ══════════════════════════════════════════
// SINGLE POST
// ══════════════════════════════════════════
async function openPost(id) {
  previousPage = currentPage;
  showPage('post');
  try {
    const post = await apiFetch(`/api/posts/${id}`);
    currentPost = post;

    document.getElementById('single-title').textContent  = post.title;
    document.getElementById('single-author').textContent = post.author;
    document.getElementById('single-date').textContent   = fmtDate(post.createdAt);
    document.getElementById('single-views').textContent  = fmt(post.views);
    document.getElementById('single-likes').textContent  = post.likes.length;
    document.getElementById('like-num').textContent      = post.likes.length;
    document.getElementById('bc-cat').textContent        = post.category;
    document.getElementById('single-avatar').textContent = (post.author || 'A')[0].toUpperCase();

    // Read time
    const words = post.content.split(/\s+/).length;
    document.getElementById('single-rt').textContent = Math.max(1, Math.ceil(words / 200));

    // Category pill
    const catEl = document.getElementById('post-cat-pill');
    catEl.textContent = post.category;
    catEl.className = `post-cat-pill cat-${post.category.toLowerCase()}`;

    // Cover
    const coverEl = document.getElementById('single-cover');
    if (post.coverImage) {
      coverEl.innerHTML = `<img src="${post.coverImage}" alt="cover" style="width:100%;height:100%;object-fit:cover;"/>`;
    } else {
      const icons = { Technology:'💻', Design:'🎨', AI:'🤖', Science:'🔬', Culture:'🌍', Life:'🌿', General:'🌌', Startup:'🚀', Philosophy:'🧠' };
      coverEl.textContent = icons[post.category] || '🌌';
    }

    // Content — simple markdown parse
    document.getElementById('single-content').innerHTML = parseMarkdown(post.content);

    // Tags
    const tagsEl = document.getElementById('single-tags');
    tagsEl.innerHTML = (post.tags || []).map(t => `<span class="tag-pill">#${t}</span>`).join('');

    // Like state
    const likeBtn = document.getElementById('like-btn');
    if (currentUser && post.likes.includes(currentUser.id)) likeBtn.classList.add('liked');
    else likeBtn.classList.remove('liked');

    // Load comments
    loadComments(id);
  } catch(e) {
    toast('Error loading post: ' + e.message, 'error');
  }
}

async function likePost() {
  if (!currentUser) return toast('Please login to like posts', 'info');
  if (!currentPost) return;
  try {
    const res = await apiFetch(`/api/posts/${currentPost._id}/like`, 'POST');
    document.getElementById('single-likes').textContent = res.likes;
    document.getElementById('like-num').textContent = res.likes;
    const btn = document.getElementById('like-btn');
    btn.classList.toggle('liked', res.liked);
    toast(res.liked ? '❤ Liked!' : 'Unliked', 'success');
  } catch(e) {
    toast(e.message, 'error');
  }
}

function copyLink() {
  navigator.clipboard.writeText(window.location.href).then(() => toast('Link copied! 🔗', 'success'));
}

// ══════════════════════════════════════════
// COMMENTS
// ══════════════════════════════════════════
async function loadComments(postId) {
  try {
    const comments = await apiFetch(`/api/posts/${postId}/comments`);
    const badge = document.getElementById('comment-count-badge');
    badge.textContent = `(${comments.length})`;
    const list = document.getElementById('comments-list');
    if (!comments.length) { list.innerHTML = '<p style="color:var(--text-dim);font-family:var(--f-mono);font-size:12px;padding:20px 0;">No comments yet. Start the conversation!</p>'; return; }
    list.innerHTML = comments.map(c => `
      <div class="comment-item">
        <div class="comment-header">
          <div class="comment-av">${c.name[0].toUpperCase()}</div>
          <div>
            <div class="comment-author">${escHtml(c.name)}</div>
          </div>
          <div class="comment-date">${fmtDate(c.createdAt)}</div>
        </div>
        <div class="comment-text">${escHtml(c.text)}</div>
      </div>
    `).join('');
  } catch {}
}

async function postComment() {
  const name  = document.getElementById('c-name').value.trim();
  const email = document.getElementById('c-email').value.trim();
  const text  = document.getElementById('c-text').value.trim();
  if (!name || !text) return toast('Name and comment are required', 'error');

  try {
    await apiFetch(`/api/posts/${currentPost._id}/comments`, 'POST', { name, email, text });
    document.getElementById('c-name').value  = '';
    document.getElementById('c-email').value = '';
    document.getElementById('c-text').value  = '';
    toast('Comment posted! 💬', 'success');
    loadComments(currentPost._id);
  } catch(e) {
    toast(e.message, 'error');
  }
}

// ══════════════════════════════════════════
// EDITOR
// ══════════════════════════════════════════
let editorStatus = 'draft';

function resetEditor() {
  document.getElementById('edit-id').value    = '';
  document.getElementById('e-title').value    = '';
  document.getElementById('e-excerpt').value  = '';
  document.getElementById('e-content').value  = '';
  document.getElementById('e-tags').value     = '';
  document.getElementById('e-cover').value    = '';
  document.getElementById('e-category').value = 'Technology';
  document.getElementById('cover-preview').style.display = 'none';
  if (currentUser) document.getElementById('e-author').value = `${currentUser.firstName} ${currentUser.lastName}`;
  setStatus('draft');
}

function setStatus(s) {
  editorStatus = s;
  document.getElementById('s-draft').classList.toggle('active', s === 'draft');
  document.getElementById('s-publish').classList.toggle('active', s === 'published');
  document.getElementById('s-draft').classList.toggle('draft', true);
  document.getElementById('s-publish').classList.toggle('publish', true);
}

async function loadPostIntoEditor(id) {
  try {
    const post = await apiFetch(`/api/posts/${id}`);
    document.getElementById('edit-id').value    = post._id;
    document.getElementById('e-title').value    = post.title;
    document.getElementById('e-excerpt').value  = post.excerpt;
    document.getElementById('e-content').value  = post.content;
    document.getElementById('e-tags').value     = (post.tags || []).join(', ');
    document.getElementById('e-category').value = post.category;
    document.getElementById('e-cover').value    = post.coverImage || '';
    document.getElementById('editor-heading').textContent = '// Edit Story';
    if (post.coverImage) {
      const prev = document.getElementById('cover-preview');
      prev.src = post.coverImage; prev.style.display = 'block';
    }
    setStatus(post.status);
  } catch(e) {
    toast('Error loading post: ' + e.message, 'error');
  }
}

async function saveDraft() {
  setStatus('draft');
  await submitPost();
}

async function publishPost() {
  setStatus('published');
  await submitPost();
}

async function submitPost() {
  const title   = document.getElementById('e-title').value.trim();
  const content = document.getElementById('e-content').value.trim();
  if (!title) return toast('Title is required', 'error');
  if (!content) return toast('Content is required', 'error');

  const payload = {
    title,
    excerpt:    document.getElementById('e-excerpt').value.trim(),
    content,
    category:   document.getElementById('e-category').value,
    tags:       document.getElementById('e-tags').value,
    status:     editorStatus,
    coverImage: document.getElementById('e-cover').value
  };

  try {
    const editId = document.getElementById('edit-id').value;
    if (editId) {
      await apiFetch(`/api/posts/${editId}`, 'PUT', payload);
      toast('Post updated! ✅', 'success');
    } else {
      await apiFetch('/api/posts', 'POST', payload);
      toast(editorStatus === 'published' ? 'Published! 🚀' : 'Draft saved 📝', 'success');
    }
    showPage('dashboard');
  } catch(e) {
    toast(e.message, 'error');
  }
}

async function uploadCover(input) {
  const file = input.files[0];
  if (!file) return;
  const fd = new FormData();
  fd.append('cover', file);
  try {
    const res = await fetch(`${API}/api/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${currentToken}` },
      body: fd
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    document.getElementById('e-cover').value = data.url;
    const prev = document.getElementById('cover-preview');
    prev.src = data.url; prev.style.display = 'block';
    toast('Cover uploaded! 🖼️', 'success');
  } catch(e) {
    toast('Upload failed: ' + e.message, 'error');
  }
}

// ══════════════════════════════════════════
// DASHBOARD
// ══════════════════════════════════════════
async function loadDashboard() {
  try {
    const data = await apiFetch('/api/my/posts');
    const posts = data.posts;
    const published = posts.filter(p => p.status === 'published');
    const drafts    = posts.filter(p => p.status === 'draft');
    const totalViews = posts.reduce((s, p) => s + p.views, 0);
    const totalLikes = posts.reduce((s, p) => s + p.likes.length, 0);

    document.getElementById('d-posts').textContent    = published.length;
    document.getElementById('d-drafts').textContent   = drafts.length;
    document.getElementById('d-views').textContent    = fmt(totalViews);
    document.getElementById('d-likes').textContent    = fmt(totalLikes);
    document.getElementById('d-comments').textContent = fmt(data.comments);

    const tbody = document.getElementById('dash-tbody');
    if (!posts.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:40px;color:var(--text-dim);font-family:var(--f-mono);font-size:12px;">No posts yet. <a onclick="openEditor()" style="color:var(--neon-cyan);cursor:pointer;">Write your first story →</a></td></tr>';
      return;
    }
    tbody.innerHTML = posts.map(p => `
      <tr>
        <td style="font-weight:500;color:var(--text);">${escHtml(p.title)}</td>
        <td><span class="card-cat cat-${p.category.toLowerCase()}" style="position:static;">${p.category}</span></td>
        <td><span class="status-badge ${p.status}">${p.status}</span></td>
        <td style="font-family:var(--f-mono);font-size:12px;">${fmt(p.views)}</td>
        <td style="font-family:var(--f-mono);font-size:12px;">${p.likes.length}</td>
        <td style="font-family:var(--f-mono);font-size:11px;color:var(--text-dim);">${fmtDate(p.createdAt)}</td>
        <td>
          <div class="row-actions">
            ${p.status === 'published' ? `<button class="row-btn" onclick="openPost('${p._id}')">View</button>` : ''}
            <button class="row-btn" onclick="openEditor('${p._id}')">Edit</button>
            <button class="row-btn del" onclick="deletePost('${p._id}')">Delete</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch(e) {
    toast('Dashboard error: ' + e.message, 'error');
  }
}

async function deletePost(id) {
  if (!confirm('Delete this post permanently?')) return;
  try {
    await apiFetch(`/api/posts/${id}`, 'DELETE');
    toast('Post deleted', 'success');
    loadDashboard();
  } catch(e) {
    toast(e.message, 'error');
  }
}

// ══════════════════════════════════════════
// ADMIN
// ══════════════════════════════════════════
async function loadAdmin() {
  if (!currentUser || currentUser.role !== 'admin') { showPage('home'); toast('Admin access only', 'error'); return; }

  try {
    const stats = await apiFetch('/api/admin/stats');
    document.getElementById('ad-posts').textContent    = stats.published;
    document.getElementById('ad-drafts').textContent   = stats.drafts;
    document.getElementById('ad-views').textContent    = fmt(stats.views);
    document.getElementById('ad-users').textContent    = stats.users;
    document.getElementById('ad-comments').textContent = stats.comments;
  } catch {}

  // Users
  try {
    const users = await apiFetch('/api/admin/users');
    const tbody = document.getElementById('admin-users-tbody');
    tbody.innerHTML = users.map((u, i) => `
      <tr>
        <td style="font-family:var(--f-mono);font-size:11px;color:var(--text-dim);">${i+1}</td>
        <td style="font-weight:500;">${escHtml(u.firstName)} ${escHtml(u.lastName)}</td>
        <td style="font-family:var(--f-mono);font-size:12px;color:var(--text-muted);">${escHtml(u.email)}</td>
        <td style="font-family:var(--f-mono);font-size:12px;">@${escHtml(u.username)}</td>
        <td><span class="status-badge ${u.role === 'admin' ? 'published' : 'draft'}">${u.role}</span></td>
        <td style="font-family:var(--f-mono);font-size:11px;color:var(--text-dim);">${fmtDate(u.createdAt)}</td>
        <td>
          <div class="row-actions">
            ${u._id !== currentUser.id ? `
              <button class="row-btn" onclick="toggleRole('${u._id}','${u.role === 'admin' ? 'user' : 'admin'}')">${u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}</button>
              <button class="row-btn del" onclick="deleteUser('${u._id}')">Delete</button>
            ` : '<span style="font-family:var(--f-mono);font-size:10px;color:var(--text-dim);">You</span>'}
          </div>
        </td>
      </tr>
    `).join('');
  } catch {}

  // All posts
  try {
    const posts = await apiFetch('/api/admin/posts');
    const tbody = document.getElementById('admin-posts-tbody');
    tbody.innerHTML = posts.map(p => `
      <tr>
        <td style="font-weight:500;color:var(--text);">${escHtml(p.title)}</td>
        <td style="font-family:var(--f-mono);font-size:12px;">${escHtml(p.author)}</td>
        <td><span class="card-cat cat-${p.category.toLowerCase()}" style="position:static;">${p.category}</span></td>
        <td><span class="status-badge ${p.status}">${p.status}</span></td>
        <td style="font-family:var(--f-mono);font-size:12px;">${fmt(p.views)}</td>
        <td style="font-family:var(--f-mono);font-size:11px;color:var(--text-dim);">${fmtDate(p.createdAt)}</td>
        <td>
          <div class="row-actions">
            ${p.status === 'published' ? `<button class="row-btn" onclick="openPost('${p._id}')">View</button>` : ''}
            <button class="row-btn del" onclick="adminDeletePost('${p._id}')">Delete</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch {}
}

async function toggleRole(id, newRole) {
  try {
    await apiFetch(`/api/admin/users/${id}/role`, 'PATCH', { role: newRole });
    toast(`Role updated to ${newRole}`, 'success');
    loadAdmin();
  } catch(e) { toast(e.message, 'error'); }
}

async function deleteUser(id) {
  if (!confirm('Delete this user and all their posts?')) return;
  try {
    await apiFetch(`/api/admin/users/${id}`, 'DELETE');
    toast('User deleted', 'success');
    loadAdmin();
  } catch(e) { toast(e.message, 'error'); }
}

async function adminDeletePost(id) {
  if (!confirm('Delete this post permanently?')) return;
  try {
    await apiFetch(`/api/posts/${id}`, 'DELETE');
    toast('Post deleted', 'success');
    loadAdmin();
  } catch(e) { toast(e.message, 'error'); }
}

// ══════════════════════════════════════════
// CARD HTML
// ══════════════════════════════════════════
const catIcons = { Technology:'💻', Design:'🎨', AI:'🤖', Science:'🔬', Culture:'🌍', Life:'🌿', General:'🌌', Startup:'🚀', Philosophy:'🧠' };
const catClass = { Technology:'cat-tech', Design:'cat-design', AI:'cat-ai', Science:'cat-science', Culture:'cat-culture', Life:'cat-life', General:'cat-tech', Startup:'cat-tech', Philosophy:'cat-design' };

function cardHTML(p, featured = false) {
  const cc = catClass[p.category] || 'cat-tech';
  const icon = catIcons[p.category] || '📝';
  const bgColor = { 'cat-tech':'linear-gradient(135deg,#0a1628,#0d2040)', 'cat-design':'linear-gradient(135deg,#1a0a28,#2d1040)', 'cat-ai':'linear-gradient(135deg,#0a1040,#0d1860)', 'cat-science':'linear-gradient(135deg,#0a2818,#0d4028)', 'cat-culture':'linear-gradient(135deg,#2a1a0a,#402808)', 'cat-life':'linear-gradient(135deg,#1a2818,#284020)' };
  const bg = bgColor[cc] || 'linear-gradient(135deg,#0a1628,#0d2040)';
  const words = (p.excerpt || '').split(/\s+/).length;
  const rt = Math.max(1, Math.ceil(words / 200));
  return `
    <div class="post-card${featured ? ' featured' : ''}" onclick="openPost('${p._id}')">
      <div class="card-img">
        <div class="card-img-bg" style="background:${bg};">${icon}</div>
        <div class="card-img-overlay"></div>
        <span class="card-cat ${cc}">${p.category}</span>
      </div>
      <div class="card-body">
        <div class="card-meta">
          <div class="card-author-av">${(p.author||'A')[0].toUpperCase()}</div>
          <span class="card-author-name">${escHtml(p.author)}</span>
          <span class="card-date">${fmtDate(p.createdAt)}</span>
        </div>
        <h3 class="card-title">${escHtml(p.title)}</h3>
        <p class="card-excerpt">${escHtml(p.excerpt || p.title)}</p>
      </div>
      <div class="card-footer">
        <div class="card-stats">
          <span class="card-stat">👁 ${fmt(p.views)}</span>
          <span class="card-stat">❤ ${p.likes?.length || 0}</span>
        </div>
        <span class="card-read-time">${rt} min read</span>
      </div>
    </div>`;
}

// ══════════════════════════════════════════
// THEME
// ══════════════════════════════════════════
function initTheme() {
  const saved = localStorage.getItem('nexus_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcons(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('nexus_theme', next);
  updateThemeIcons(next);
}

function updateThemeIcons(theme) {
  const icon = theme === 'dark' ? '☀️' : '🌙';
  document.querySelectorAll('#theme-icon, .theme-icon-ref').forEach(el => el.textContent = icon);
  const introIcon = document.getElementById('intro-theme-icon');
  if (introIcon) introIcon.textContent = icon;
}

// ══════════════════════════════════════════
// CUSTOM CURSOR
// ══════════════════════════════════════════
function initCursor() {
  const cursor = document.getElementById('cursor');
  const ring   = document.getElementById('cursorRing');
  if (!cursor || !ring) return;

  let mx = 0, my = 0, rx = 0, ry = 0;
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; cursor.style.left = mx - 6 + 'px'; cursor.style.top = my - 6 + 'px'; });
  (function animRing() {
    rx += (mx - rx - 18) * 0.15;
    ry += (my - ry - 18) * 0.15;
    ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
    requestAnimationFrame(animRing);
  })();

  document.querySelectorAll('a,button,.post-card,.filter-chip,.pg-btn').forEach(el => {
    el.addEventListener('mouseenter', () => { cursor.classList.add('hover'); ring.classList.add('hover'); });
    el.addEventListener('mouseleave', () => { cursor.classList.remove('hover'); ring.classList.remove('hover'); });
  });
}

// ══════════════════════════════════════════
// SCROLL REVEAL
// ══════════════════════════════════════════
function initReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

// ══════════════════════════════════════════
// TOAST
// ══════════════════════════════════════════
let toastTimer;
function toast(msg, type = 'info') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

// ══════════════════════════════════════════
// API HELPER
// ══════════════════════════════════════════
async function apiFetch(endpoint, method = 'GET', body = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (currentToken) opts.headers['Authorization'] = `Bearer ${currentToken}`;
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${API}${endpoint}`, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ══════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════
function fmt(n) {
  if (n >= 1000000) return (n/1000000).toFixed(1) + 'M';
  if (n >= 1000)    return (n/1000).toFixed(1) + 'K';
  return n?.toString() || '0';
}

function fmtDate(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escHtml(s) {
  return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function parseMarkdown(md) {
  return md
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/_(.+?)_/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^/, '<p>')
    .replace(/$/, '</p>');
}
