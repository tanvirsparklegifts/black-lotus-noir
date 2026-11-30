const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || '';
const SESSION_API_SECRET = process.env.NOIR_SESSION_API_SECRET || '';

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY && SESSION_API_SECRET);

export function extractBearerToken(value) {
  return typeof value === 'string' ? (value.match(/^Bearer\s+(.+)$/i)?.[1] || '').trim() : '';
}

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

export async function sendEmailOtp(email, redirectTo) {
  const redirect = encodeURIComponent(redirectTo);
  return request(`/auth/v1/otp?redirect_to=${redirect}`, {
    method: 'POST',
    body: JSON.stringify({ email, create_user: true })
  });
}

export async function createAnonymousSession() {
  return request('/auth/v1/signup', {
    method: 'POST',
    body: JSON.stringify({ data: {} })
  });
}

export async function refreshAnonymousSession(refreshToken) {
  return request('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: refreshToken })
  });
}

export async function signOutUser(token) {
  return request('/auth/v1/logout?scope=local', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token }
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
  return request('/rest/v1/rpc/noir_create_session', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      p_api_secret: SESSION_API_SECRET,
      p_case_id: record.case_id,
      p_state: record.state,
      p_expires_at: record.expires_at
    })
  });
}

export async function getOwnedGameSession(token, sessionId, ownerId) {
  return request('/rest/v1/rpc/noir_get_session', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ p_api_secret: SESSION_API_SECRET, p_session_id: sessionId })
  });
}

export async function updateOwnedGameSession(token, sessionId, ownerId, state, status = 'active', expectedVersion = 0) {
  return request('/rest/v1/rpc/noir_update_session', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      p_api_secret: SESSION_API_SECRET,
      p_session_id: sessionId,
      p_state: state,
      p_status: status,
      p_expected_version: expectedVersion
    })
  });
}
