import { invoke as tauriInvoke } from '@tauri-apps/api/core';
import { listen as tauriListen } from '@tauri-apps/api/event';

/** True when running inside the Tauri WebView2 shell (not the dev browser preview). */
export const isTauri =
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in (window as unknown as Record<string, unknown>);

export class SleetError extends Error {
  code: number;
  meta: unknown;
  constructor(code: number, message: string, meta?: unknown) {
    super(message);
    this.name = 'SleetError';
    this.code = code;
    this.meta = meta;
  }
}

interface RespEnvelope<T> {
  code: number;
  message: string;
  data: T;
  meta?: unknown;
}

export interface MockBridge {
  handle: (cmd: string, args: Record<string, unknown>) => unknown | Promise<unknown>;
  subscribe: (event: string, cb: (payload: unknown) => void) => () => void;
}

declare global {
  interface Window {
    __SLEET_MOCK__?: MockBridge;
  }
}

/**
 * Invoke a backend command. Commands return the unified Resp<T> envelope; code 0
 * is success and anything else is thrown as a SleetError with the envelope meta.
 * In the browser preview (dev only) calls are routed to the mock bridge.
 */
export async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri) {
    const mock = window.__SLEET_MOCK__;
    if (!mock) throw new SleetError(9000, `预览环境缺少模拟后端（${cmd}）`);
    try {
      const out = await mock.handle(cmd, args ?? {});
      return out as T;
    } catch (e) {
      if (e instanceof SleetError) throw e;
      const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '模拟调用失败';
      throw new SleetError(2004, msg);
    }
  }
  let resp: RespEnvelope<T> | T;
  try {
    resp = await tauriInvoke<RespEnvelope<T> | T>(cmd, args ?? {});
  } catch (e) {
    const msg = typeof e === 'string' ? e : e instanceof Error ? e.message : '调用失败';
    throw new SleetError(9000, msg || '调用失败');
  }
  if (resp && typeof resp === 'object' && 'code' in (resp as Record<string, unknown>)) {
    const env = resp as RespEnvelope<T>;
    if (env.code === 0) return env.data;
    throw new SleetError(env.code, env.message || '请求失败', env.meta);
  }
  return resp as T;
}

/** Subscribe to a backend event. Returns an unlisten function. */
export async function listenEvent<T>(event: string, cb: (payload: T) => void): Promise<() => void> {
  if (!isTauri) {
    const mock = window.__SLEET_MOCK__;
    if (!mock) return () => {};
    return mock.subscribe(event, (payload) => cb(payload as T));
  }
  try {
    const un = await tauriListen<T>(event, (e) => cb(e.payload));
    return () => {
      try {
        un();
      } catch {
        /* ignore */
      }
    };
  } catch {
    return () => {};
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof SleetError) return e.message;
  if (e instanceof Error) return e.message;
  if (typeof e === 'string') return e;
  return '发生未知错误';
}

export function errorCode(e: unknown): number {
  return e instanceof SleetError ? e.code : 0;
}
