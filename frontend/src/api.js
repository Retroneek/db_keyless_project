// fetch() wrapper: parses JSON and turns API error bodies ({ error: "..." }) into thrown
// Errors. The HTTP status is attached as `error.status` (undefined for network errors).
export async function api(path, options) {
  const response = await fetch(path, options);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(body?.error || `Request failed (HTTP ${response.status})`);
    error.status = response.status;
    throw error;
  }
  return body;
}

export const postJson = (path, data, method = 'POST') =>
  api(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

// Remembers which customer is signed in on this browser (demo sign-in, no password).
// localStorage can be unavailable (private mode, blocked storage), so failures are ignored.
const SESSION_KEY = 'carrental.customerId';

export function getSavedCustomerId() {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveCustomerId(customerId) {
  try {
    if (customerId) localStorage.setItem(SESSION_KEY, customerId);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore: the user just won't stay signed in after a refresh
  }
}
