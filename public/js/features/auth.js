import { api } from '../core/api.js';
import { setSession, clearSession } from '../core/state.js';
import { toast } from '../core/utils.js';

export function openAuth(mode = 'login', onChange = () => {}) {
  const dialog = document.querySelector('#auth-dialog');
  const register = mode === 'register';
  dialog.innerHTML = `<button class="text-button" data-action="close-auth" style="float:right">Close ×</button>
    <span class="eyebrow">${register ? 'A place for your words' : 'Good to have you back'}</span>
    <h2 id="auth-title" class="page-heading">${register ? 'Join the journal.' : 'Welcome back.'}</h2>
    <form id="auth-form" data-mode="${register ? 'register' : 'login'}" novalidate>
      ${register ? `<div class="field"><label for="firstName">First name</label><input id="firstName" name="firstName" autocomplete="given-name" required maxlength="60"></div><div class="field"><label for="lastName">Last name</label><input id="lastName" name="lastName" autocomplete="family-name" required maxlength="60"></div><div class="field"><label for="username">Username</label><input id="username" name="username" autocomplete="username" required maxlength="30"></div>` : ''}
      <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="password">Password</label><div class="password-field"><input id="password" name="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" required minlength="${register ? 10 : 1}"><button class="password-toggle" type="button" data-action="toggle-password" aria-label="Show password" aria-pressed="false" aria-controls="password"><svg class="eye-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div></div>
      <p class="form-error" id="auth-error" aria-live="polite"></p><button class="button accent" type="submit">${register ? 'Create your account' : 'Sign in'}</button>
    </form><p class="text-button">${register ? 'Already a member?' : 'New to NEXUS?'} <button class="text-button" data-action="auth-switch">${register ? 'Sign in' : 'Create an account'}</button></p>`;
  dialog.dataset.mode = register ? 'register' : 'login';
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('[name="email"]').focus();
  dialog.onclose = () => { dialog.innerHTML = ''; };
  dialog._onChange = onChange;
}

export async function submitAuth(form) {
  const data = Object.fromEntries(new FormData(form));
  const mode = form.dataset.mode;
  const error = form.querySelector('#auth-error');
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    const result = await api(`/auth/${mode}`, { method: 'POST', body: data });
    setSession(result.token, result.user);
    document.querySelector('#auth-dialog').close();
    form.closest('dialog')._onChange?.();
    toast(`Welcome${result.user.firstName ? `, ${result.user.firstName}` : ''}!`);
    return true;
  } catch (reason) {
    error.textContent = reason.message;
    button.disabled = false;
    return false;
  }
}

export function signOut(onChange = () => {}) {
  clearSession();
  toast('You have signed out.');
  onChange();
}
