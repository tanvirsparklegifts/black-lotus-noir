const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || '';

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

async function request(path, options = {}) {
  if (!supabaseConfigured) throw new Error('Supabase is not configured on the server.');
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.msg || data?.message || data?.error_description || data?.error || 'Supabase request failed';
    throw new Error(String(message).slice(0, 220));
  }
  return data;
}

export async function createAnonymousSession() {
  return request('/auth/v1/signup', {
    method: 'POST',
    body: JSON.stringify({ data: {} })
  });
}

export async function verifyAccessToken(token) {
  if (!token) return null;
  try {
    const user = await request('/auth/v1/user', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return user?.id ? user : null;
  } catch {
    return null;
  }
}

export async function insertGameSession(token, record) {
  const rows = await request('/rest/v1/game_sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Prefer: 'return=representation'
    },
    body: JSON.stringify(record)
  });
  return Array.isArray(rows) ? rows[0] : null;
}

export async function getOwnedGameSession(token, sessionId, ownerId) {
  const query = new URLSearchParams({
    id: `eq.${sessionId}`,
    owner_id: `eq.${ownerId}`,
    select: 'id,owner_id,case_id,status,state,updated_at,expires_at'
  });
  const rows = await request(`/rest/v1/game_sessions?${query.toString()}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return Array.isArray(rows) ? rows[0] || null : null;
}

export async function updateOwnedGameSession(token, sessionId, ownerId, state, status = 'active') {
  const query = new URLSearchParams({
    id: `eq.${sessionId}`,
    owner_id: `eq.${ownerId}`
  });
  await request(`/rest/v1/game_sessions?${query.toString()}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      Prefer: 'return=minimal'
    },
    body: JSON.stringify({ state, status, updated_at: new Date().toISOString() })
  });
}
