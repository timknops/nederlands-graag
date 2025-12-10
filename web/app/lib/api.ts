const API_BASE = 'http://localhost:8000/api/v1';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      // TODO: Add auth header once implemented
      // 'Authorization': `Bearer ${getToken()}`,
      ...options?.headers,
    },
  });

  if (!res.ok) {
    throw new ApiError(res.status, `API error: ${res.status}`);
  }

  return res.json();
}

export async function registerUser(username: string, email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/registration/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username,
      email,
      password1: password,
      password2: password,
    }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const detail =
      data.detail || (data.email && data.email[0]) || (data.password1 && data.password1[0]) || 'Registratie mislukt';

    throw new Error(detail);
  }

  return data;
}

export async function loginUser(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const detail = data.detail || (data.non_field_errors && data.non_field_errors[0]) || 'Onjuiste inloggegevens';

    throw new Error(detail);
  }

  return data as { key: string };
}

export async function getCurrentUser(token: string) {
  const res = await fetch(`${API_BASE}/auth/user/`, {
    headers: {
      Authorization: `Token ${token}`,
    },
  });

  if (!res.ok) throw new Error('Kon gebruiker niet ophalen');
  return res.json();
}

export async function logoutUser(token: string) {
  const res = await fetch(`${API_BASE}/auth/logout/`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${token}`,
    },
  });

  if (!res.ok) throw new Error('Kon uitloggen niet voltooien');
  return res.json();
}
