export const state = {
  token: sessionStorage.getItem('nexus_token') || '',
  user: JSON.parse(sessionStorage.getItem('nexus_user') || 'null'),
  category: 'All',
  search: '',
  page: 1,
  currentPost: null,
  favorites: JSON.parse(localStorage.getItem('nexus_bookmarks') || '[]')
};

export function setSession(token, user) {
  state.token = token;
  state.user = user;
  sessionStorage.setItem('nexus_token', token);
  sessionStorage.setItem('nexus_user', JSON.stringify(user));
}
export function clearSession() {
  state.token = '';
  state.user = null;
  sessionStorage.removeItem('nexus_token');
  sessionStorage.removeItem('nexus_user');
}
