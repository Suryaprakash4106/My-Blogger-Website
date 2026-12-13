import { state } from './state.js';

const localHosts = new Set(['localhost', '127.0.0.1']);
export const API_ORIGIN = localHosts.has(location.hostname) && location.port && location.port !== '3000'
  ? `http://${location.hostname}:3000`
  : '';
const API_BASE = `${API_ORIGIN}/api`;

export function assetURL(value) {
  if (typeof value !== 'string' || !value) return '';
  if (value.startsWith('/uploads/')) return `${API_ORIGIN}${value}`;
  return value;
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: form || (body === undefined ? undefined : JSON.stringify(body))
    });
    const type = response.headers.get('content-type') || '';
    const result = type.includes('application/json') ? await response.json() : {};
    if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
    if (!type.includes('application/json')) throw new Error('The server returned a page instead of API data. Start the NEXUS Node server on port 3000.');
    return result;
  } catch (error) {
    if (error instanceof TypeError) throw new Error(`Cannot reach the NEXUS API at ${API_ORIGIN || location.origin}. Start the backend with npm start and make sure MongoDB is available.`);
    throw error;
  }
}
