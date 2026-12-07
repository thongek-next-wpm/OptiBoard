import { demoRequest, isDemoMode } from './demoApi.js';

const TOKEN_KEY = 'optiboard_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}, onUnauthorized = null) {
  if (isDemoMode()) {
    return demoRequest(path, options);
  }

  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && token && path !== '/api/auth/login') {
      setStoredToken(null);
      if (onUnauthorized) onUnauthorized();
    }
    throw new Error(data.error || 'ไม่สามารถเชื่อมต่อระบบได้');
  }

  return data;
}
