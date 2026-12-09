const TOKEN_KEY = 'brindhavanam_auth_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiRequestError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function parseApiErrorPayload(data: any, fallbackStatus: number): ApiRequestError {
  let fieldErrors: Record<string, string> | undefined;
  if (data?.fieldErrors && typeof data.fieldErrors === 'object') {
    fieldErrors = data.fieldErrors;
  } else if (data?.details && typeof data.details === 'object') {
    fieldErrors = {};
    for (const [k, msgs] of Object.entries(data.details)) {
      if (Array.isArray(msgs) && msgs.length > 0) {
        fieldErrors[k] = String(msgs[0]);
      }
    }
  }
  const msg = data?.error || `Request failed (${fallbackStatus})`;
  return new ApiRequestError(msg, fallbackStatus, fieldErrors);
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw parseApiErrorPayload(data, response.status);
  }
  return data as T;
}
