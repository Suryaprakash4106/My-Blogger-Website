export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const icon = (name, className = '') => `<svg class="icon${className ? ` ${className}` : ''}" aria-hidden="true" focusable="false"><use href="#icon-${name}"></use></svg>`;
export const dateLabel = value => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value));
export const readMinutes = text => Math.max(1, Math.ceil(String(text || '').trim().split(/\s+/).filter(Boolean).length / 220));
export const slug = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function formatCount(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return new Intl.NumberFormat(undefined, number >= 1000 ? { notation: 'compact', maximumFractionDigits: 1 } : undefined).format(number);
}

export function markdownToHTML(markdown = '') {
  const safe = escapeHTML(markdown);
  return safe.split(/\n{2,}/).map(block => {
    const text = block.trim();
    if (!text) return '';
    if (/^### /.test(text)) return `<h3>${text.slice(4)}</h3>`;
    if (/^## /.test(text)) return `<h2>${text.slice(3)}</h2>`;
    if (/^> /.test(text)) return `<blockquote>${text.slice(2)}</blockquote>`;
    if (/^```/.test(text)) return `<pre><code>${text.replace(/^```[^\n]*\n?|```$/g, '')}</code></pre>`;
    return `<p>${text.replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/_(.+?)_/g, '<em>$1</em>').replace(/`(.+?)`/g, '<code>$1</code>')}</p>`;
  }).join('');
}

export function toast(message) {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 3200);
}
