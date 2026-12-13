import { api } from '../core/api.js';
import { state } from '../core/state.js';
import { escapeHTML as esc, dateLabel, toast } from '../core/utils.js';

export async function dashboardPage() {
  try {
    const data = await api('/my/posts');
    const posts = data.posts;
    const stats = [
      ['Stories', posts.filter(post => post.status === 'published').length],
      ['Drafts', posts.filter(post => post.status === 'draft').length],
      ['Reads', posts.reduce((sum, post) => sum + post.views, 0)],
      ['Responses', data.comments]
    ];
    return `<section class="page-shell"><span class="eyebrow">Your writing life</span><h1 class="page-heading">Good to see you, ${esc(state.user.firstName)}.</h1><div class="dashboard-stats">${stats.map(([label, value]) => `<div class="stat"><strong>${value}</strong><span>${label}</span></div>`).join('')}</div>
      <div class="section-heading"><div><span class="eyebrow">The work in progress</span><h2>Your stories.</h2></div><a class="button accent" href="#/write">＋ New story</a></div><div class="table-wrap"><table><thead><tr><th>Title</th><th>Subject</th><th>Status</th><th>Reads</th><th>Updated</th><th>Actions</th></tr></thead><tbody>${posts.map(post => `<tr><td>${esc(post.title)}</td><td>${esc(post.category)}</td><td>${esc(post.status)}</td><td>${post.views}</td><td>${dateLabel(post.updatedAt || post.createdAt)}</td><td><a class="text-button" href="#/write/${esc(post._id)}">Edit</a> · <button class="text-button" data-action="delete-post" data-id="${esc(post._id)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="6">Nothing here yet. Start with a first story.</td></tr>'}</tbody></table></div></section>`;
  } catch (error) { return `<section class="page-shell"><h1 class="page-heading">Dashboard</h1><p>${esc(error.message)}</p></section>`; }
}

export async function adminPage() {
  if (state.user?.role !== 'admin') return '<section class="page-shell"><h1 class="page-heading">This area is for editors.</h1><p>Sign in with an administrator account to manage the journal.</p></section>';
  try {
    const [stats, users, posts, comments] = await Promise.all([api('/admin/stats'), api('/admin/users'), api('/admin/posts'), api('/admin/comments')]);
    const cards = [['Published', stats.published], ['Drafts', stats.drafts], ['Readers', stats.users], ['Comments', stats.comments]];
    return `<section class="page-shell"><span class="eyebrow">Stewardship</span><h1 class="page-heading">Journal desk.</h1><div class="dashboard-stats">${cards.map(([label, value]) => `<div class="stat"><strong>${value}</strong><span>${label}</span></div>`).join('')}</div><div class="section-heading"><h2>Writers.</h2></div><div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Handle</th><th>Role</th><th>Actions</th></tr></thead><tbody>${users.map(user => `<tr><td>${esc(user.firstName)} ${esc(user.lastName)}</td><td>${esc(user.email)}</td><td>@${esc(user.username)}</td><td>${esc(user.role)}</td><td><button class="text-button" data-action="toggle-role" data-id="${esc(user._id)}" data-role="${user.role === 'admin' ? 'user' : 'admin'}">${user.role === 'admin' ? 'Remove admin' : 'Make admin'}</button> · <button class="text-button" data-action="delete-user" data-id="${esc(user._id)}">Remove</button></td></tr>`).join('')}</tbody></table></div><div class="section-heading" style="margin-top:3rem"><h2>All stories.</h2></div><div class="table-wrap"><table><thead><tr><th>Title</th><th>Author</th><th>Subject</th><th>Status</th><th>Updated</th></tr></thead><tbody>${posts.map(post => `<tr><td>${esc(post.title)}</td><td>${esc(post.author)}</td><td>${esc(post.category)}</td><td>${esc(post.status)}</td><td>${dateLabel(post.updatedAt || post.createdAt)}</td></tr>`).join('')}</tbody></table></div><div class="section-heading" style="margin-top:3rem"><h2>Conversation.</h2></div><div class="table-wrap"><table><thead><tr><th>Writer</th><th>Comment</th><th>Posted</th><th>Action</th></tr></thead><tbody>${comments.map(comment => `<tr><td>${esc(comment.name)}</td><td>${esc(comment.text)}</td><td>${dateLabel(comment.createdAt)}</td><td><button class="text-button" data-action="delete-comment" data-id="${esc(comment._id)}">Remove</button></td></tr>`).join('') || '<tr><td colspan="4">No comments to review.</td></tr>'}</tbody></table></div></section>`;
  } catch (error) { return `<section class="page-shell"><h1 class="page-heading">Journal desk.</h1><p>${esc(error.message)}</p></section>`; }
}

export async function deletePost(id) {
  if (!confirm('Delete this story permanently?')) return;
  try { await api(`/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }); toast('Story removed.'); location.hash = '#/dashboard'; }
  catch (error) { toast(error.message); }
}
export async function moderate(action, id, role) {
  try {
    if (action === 'delete-comment') await api(`/admin/comments/${encodeURIComponent(id)}`, { method: 'DELETE' });
    else if (action === 'toggle-role') await api(`/admin/users/${encodeURIComponent(id)}/role`, { method: 'PATCH', body: { role } });
    else if (confirm('Remove this writer and their stories?')) await api(`/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
    else return;
    location.hash = '#/admin';
  } catch (error) { toast(error.message); }
}
