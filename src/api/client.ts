/**
 * Leadnator mobile — API client.
 * Mirrors the web frontend/src/api/client.js, using AsyncStorage instead of
 * localStorage and the config.ts base URL.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

/**
 * Safe storage: uses AsyncStorage when its native module is linked, otherwise
 * falls back to an in-memory store. This keeps the app from crashing with
 * "Native module is null" when running a binary built before the dependency
 * was added (persistence resumes after a native rebuild).
 */
const memStore = new Map<string, string>();
let nativeStorageOk = true;

async function sGet(key: string): Promise<string | null> {
  if (nativeStorageOk) {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      nativeStorageOk = false;
    }
  }
  return memStore.has(key) ? (memStore.get(key) as string) : null;
}
async function sSet(key: string, value: string): Promise<void> {
  if (nativeStorageOk) {
    try {
      await AsyncStorage.setItem(key, value);
      return;
    } catch {
      nativeStorageOk = false;
    }
  }
  memStore.set(key, value);
}
async function sRemove(key: string): Promise<void> {
  if (nativeStorageOk) {
    try {
      await AsyncStorage.removeItem(key);
      return;
    } catch {
      nativeStorageOk = false;
    }
  }
  memStore.delete(key);
}

const TOKEN_KEY = 'leadnator_token';
const USER_KEY = 'leadnator_user';
const ORG_KEY = 'leadnator_org';
const LOGIN_AS_KEY = 'leadnator_login_as';

export type AuthUser = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  phone?: string;
  [k: string]: unknown;
};

export type AuthResult = {
  token?: string;
  user?: AuthUser;
  organization?: { id?: string; name?: string } | null;
  organizations?: { id?: string; name?: string }[];
  needsOrgSelection?: boolean;
  loginAs?: string;
  pendingVerification?: boolean;
  email?: string;
};

export async function getToken(): Promise<string | null> {
  return sGet(TOKEN_KEY);
}

export async function getStoredUser(): Promise<AuthUser | null> {
  try {
    const raw = await sGet(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export async function setAuth(
  token: string,
  user: AuthUser,
  organization?: { id?: string; name?: string } | null,
  loginAs = 'user',
): Promise<void> {
  await sSet(TOKEN_KEY, token);
  await sSet(USER_KEY, JSON.stringify(user ?? {}));
  await sSet(LOGIN_AS_KEY, loginAs === 'organization' ? 'organization' : 'user');
  if (organization) {
    await sSet(ORG_KEY, JSON.stringify(organization));
  } else {
    await sRemove(ORG_KEY);
  }
}

export async function clearAuth(): Promise<void> {
  await sRemove(TOKEN_KEY);
  await sRemove(USER_KEY);
  await sRemove(ORG_KEY);
  await sRemove(LOGIN_AS_KEY);
}

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(message: string, status: number, data: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

type RequestOpts = {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
  query?: Record<string, string | number | undefined | null>;
};

async function request(path: string, opts: RequestOpts = {}): Promise<any> {
  const { method = 'GET', body, headers = {}, query } = opts;

  let url = `${API_BASE_URL}${path}`;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (qs) url += (url.includes('?') ? '&' : '?') + qs;
  }

  const token = await getToken();
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* no body */
  }

  if (!res.ok) {
    throw new ApiError(data?.error || `HTTP ${res.status}`, res.status, data);
  }
  return data;
}

export const api = {
  get: (path: string, query?: RequestOpts['query']) => request(path, { query }),
  post: (path: string, body?: any) => request(path, { method: 'POST', body }),
  put: (path: string, body?: any) => request(path, { method: 'PUT', body }),
  del: (path: string, query?: RequestOpts['query']) =>
    request(path, { method: 'DELETE', query }),

  auth: {
    login: (email: string, password: string): Promise<AuthResult> =>
      request('/auth/login', { method: 'POST', body: { email, password } }),
    signup: (
      name: string,
      email: string,
      password: string,
      phone = '',
    ): Promise<AuthResult> =>
      request('/auth/signup', {
        method: 'POST',
        body: { name, email, password, phone },
      }),
    verifyOtp: (email: string, otp: string): Promise<AuthResult> =>
      request('/auth/verify-otp', { method: 'POST', body: { email, otp } }),
    resendOtp: (email: string) =>
      request('/auth/resend-otp', { method: 'POST', body: { email } }),
    me: (): Promise<AuthUser> => request('/auth/me'),
    forgotPassword: (email: string) =>
      request('/auth/forgot-password', { method: 'POST', body: { email } }),
    verifyResetToken: (token: string) =>
      request(`/auth/verify-reset-token/${encodeURIComponent(token)}`),
    resetPassword: (token: string, password: string) =>
      request('/auth/reset-password', {
        method: 'POST',
        body: { token, password },
      }),
  },
};

export default api;
