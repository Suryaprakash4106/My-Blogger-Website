import { api, assetURL } from '../core/api.js';
import { state } from '../core/state.js';
import { escapeHTML as esc, markdownToHTML, toast } from '../core/utils.js';

const options = ['Technology', 'Design', 'Science', 'Culture', 'AI', 'Life', 'Startup', 'Philosophy', 'General'];

export async function editorPage(id = '') {
  let post = { title: '', excerpt: '', content: '', category: 'Technology', tags: [], status: 'draft', coverImage: '' };
  if (id) {
    try { post = await api(`/posts/${encodeURIComponent(id)}`); }
    catch (error) { return `<section class="page-shell"><h1 class="page-heading">Can't open this draft.</h1><p>${esc(error.message)}</p></section>`; }
  }
  const cover = /^\/(uploads\/)|^https:\/\//i.test(post.coverImage || '') ? esc(assetURL(post.coverImage)) : '';
  return `<section class="page-shell"><span class="eyebrow">Your writing desk</span><h1 class="page-heading">${id ? 'Shape this story.' : 'Make a little noise.'}</h1><form id="editor-form" data-id="${esc(id)}"><div class="editor-layout"><div>
    <div class="field"><label for="post-title">Title</label><input id="post-title" name="title" required maxlength="160" value="${esc(post.title)}" placeholder="A title worth opening"></div>
    <div class="field"><label for="post-excerpt">Short introduction</label><input id="post-excerpt" name="excerpt" maxlength="300" value="${esc(post.excerpt)}" placeholder="Give readers a reason to stay"></div>
    <div class="field"><label for="post-content">Your story · Markdown is welcome</label><textarea id="post-content" name="content" required maxlength="100000" placeholder="Start with the thought you can't stop thinking about…">${esc(post.content)}</textarea></div>
    <div class="editor-preview"><span class="eyebrow">A safe preview</span><div id="editor-preview" class="prose">${markdownToHTML(post.content || 'Your story preview will appear here.')}</div></div>
    </div><aside><div class="field"><label for="post-category">Subject</label><select id="post-category" name="category">${options.map(category => `<option ${category === post.category ? 'selected' : ''}>${category}</option>`).join('')}</select></div>
    <div class="field"><label for="post-tags">Tags · comma separated</label><input id="post-tags" name="tags" value="${esc((post.tags || []).join(', '))}" placeholder="culture, design"></div>
    <div class="field"><label for="post-cover">Cover image</label><input id="post-cover" name="coverImage" value="${cover}" placeholder="https://… or upload below"></div>
    <div class="field"><label for="cover-file">Upload image · 5 MB max</label><input id="cover-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></div>
    ${cover ? `<img class="post-cover" src="${cover}" alt="Current cover image">` : ''}
    <div class="field"><label for="post-status">Publishing</label><select id="post-status" name="status"><option value="draft" ${post.status === 'draft' ? 'selected' : ''}>Keep as draft</option><option value="published" ${post.status === 'published' ? 'selected' : ''}>Publish now</option></select></div>
    <button class="button accent" type="submit">${post.status === 'published' ? 'Save story' : 'Save story'}</button>
    </aside></div></form></section>`;
}

export function updatePreview(content) {
  const preview = document.querySelector('#editor-preview');
  if (preview) preview.innerHTML = markdownToHTML(content || 'Your story preview will appear here.');
}

export async function uploadCover(input) {
  const file = input.files?.[0];
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 5 * 1024 * 1024) return toast('Choose a JPG, PNG, WebP or GIF under 5 MB.');
  const form = new FormData(); form.append('cover', file);
  try { const result = await api('/upload', { method: 'POST', form }); document.querySelector('#post-cover').value = result.url; toast('Cover uploaded.'); }
  catch (error) { toast(error.message); }
}

export async function saveStory(form) {
  if (!state.user) return toast('Sign in before publishing a story.');
  const values = Object.fromEntries(new FormData(form));
  const id = form.dataset.id;
  const body = { ...values, tags: values.tags.split(',').map(tag => tag.trim()).filter(Boolean) };
  try {
    await api(id ? `/posts/${encodeURIComponent(id)}` : '/posts', { method: id ? 'PUT' : 'POST', body });
    toast(body.status === 'published' ? 'Your story is published.' : 'Draft saved.');
    location.hash = '#/dashboard';
  } catch (error) { toast(error.message); }
}
