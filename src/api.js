const API_ROOT = '/api';

export async function api(path, options = {}) {
  const token = localStorage.getItem('assigntrackToken');
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API_ROOT}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed.');
  return data;
}

export async function login(credentials) {
  const data = await api('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
  localStorage.setItem('assigntrackToken', data.token);
  localStorage.setItem('assigntrackUser', JSON.stringify(data.user));
  return data.user;
}

export function dashboardPath(role) {
  return `/${role}/dashboard`;
}

export function logout() {
  localStorage.removeItem('assigntrackToken');
  localStorage.removeItem('assigntrackUser');
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('assigntrackUser'));
  } catch {
    return null;
  }
}
