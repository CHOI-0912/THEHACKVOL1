import { create } from 'zustand';

export interface AuthUser {
  id: string;
  email: string;
  role: string; // 'owner' | 'platform' 등
}
export interface AuthStore {
  id: string;
  name: string;
}
interface AuthState {
  token: string | null;
  user: AuthUser | null;
  stores: AuthStore[];
  storeId: string | null;
  setAuth: (a: { token: string; user: AuthUser; stores: AuthStore[] }) => void;
  setStoreId: (id: string) => void;
  logout: () => void;
}

const KEY = 'onorder_auth';

function load(): Pick<AuthState, 'token' | 'user' | 'stores' | 'storeId'> {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* 저장된 값이 손상된 경우에는 로그아웃 상태로 시작한다 */
  }
  return { token: null, user: null, stores: [], storeId: null };
}

function save(s: Pick<AuthState, 'token' | 'user' | 'stores' | 'storeId'>) {
  localStorage.setItem(KEY, JSON.stringify({ token: s.token, user: s.user, stores: s.stores, storeId: s.storeId }));
}

export const useAuth = create<AuthState>((set, get) => ({
  ...load(),
  setAuth: ({ token, user, stores }) => {
    const storeId = stores[0]?.id ?? null;
    set({ token, user, stores: stores ?? [], storeId });
    save(get());
  },
  setStoreId: (storeId) => {
    set({ storeId });
    save(get());
  },
  logout: () => {
    set({ token: null, user: null, stores: [], storeId: null });
    localStorage.removeItem(KEY);
  },
}));

export class ApiError extends Error {
  status: number;
  network: boolean;
  constructor(message: string, status: number, network = false) {
    super(message);
    this.status = status;
    this.network = network;
  }
}

async function request(path: string, opts: { method?: string; body?: unknown } = {}): Promise<Response> {
  const token = useAuth.getState().token;
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError('서버에 연결할 수 없습니다. 서버가 실행 중인지 확인해 주세요.', 0, true);
  }
  if (!res.ok) {
    let message = `요청이 실패했습니다. (${res.status})`;
    try {
      const j = await res.clone().json();
      message = j.error ?? j.message ?? message;
    } catch {
      if (res.status >= 500 && res.status !== 503) message = '서버에 연결할 수 없거나 서버에서 오류가 발생했습니다.';
    }
    if (res.status === 401) useAuth.getState().logout();
    throw new ApiError(message, res.status);
  }
  return res;
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await request(path, opts);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function apiBlob(path: string): Promise<Blob> {
  const res = await request(path);
  return res.blob();
}

export const won = (n: number | null | undefined) =>
  n === null || n === undefined || Number.isNaN(n) ? '-' : `${Math.round(n).toLocaleString('ko-KR')}원`;
