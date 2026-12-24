import { useEffect, useState } from 'react';
import { call } from './ipc';
import type { PosterResult } from '../types';

// Local disk-cached poster URLs keyed by (site, remote url). Tiny LRU in memory
// to avoid re-invoking the backend for cards that scroll back into view.
const cache = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();
const LRU_MAX = 320;

function keyOf(url: string, siteId?: number): string {
  return `${siteId ?? 0}|${url}`;
}

export function isDirectImageUrl(url: string): boolean {
  return /^(data:|blob:|https?:\/\/127\.0\.0\.1[:/])/i.test(url);
}

export async function resolvePoster(url: string, siteId?: number): Promise<string> {
  const u = (url || '').trim();
  if (!u) throw new Error('empty poster');
  if (isDirectImageUrl(u)) return u;
  if (!/^https?:\/\//i.test(u) && !u.startsWith('//') && !u.startsWith('/')) throw new Error('unsupported poster url');
  const key = keyOf(u, siteId);
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  let p = inflight.get(key);
  if (!p) {
    p = call<PosterResult>('poster_fetch', { url: u, siteId })
      .then((r) => {
        const local = r.url;
        cache.set(key, local);
        if (cache.size > LRU_MAX) {
          const oldest = cache.keys().next().value;
          if (oldest !== undefined) cache.delete(oldest);
        }
        return local;
      })
      .finally(() => {
        inflight.delete(key);
      });
    inflight.set(key, p);
  }
  return p;
}

export function prefetchPoster(url: string, siteId?: number): void {
  if (!url) return;
  resolvePoster(url, siteId).catch(() => {});
}

export interface PosterState {
  src: string | null;
  loading: boolean;
  error: boolean;
}

export function usePoster(url: string, siteId?: number): PosterState {
  const [state, setState] = useState<PosterState>(() => {
    if (!url) return { src: null, loading: false, error: true };
    const hit = cache.get(keyOf(url, siteId));
    if (hit) return { src: hit, loading: false, error: false };
    if (isDirectImageUrl(url)) return { src: url, loading: false, error: false };
    return { src: null, loading: true, error: false };
  });

  useEffect(() => {
    let cancelled = false;
    if (!url) {
      setState((prev) => (prev.error && !prev.src ? prev : { src: null, loading: false, error: true }));
      return;
    }
    if (isDirectImageUrl(url)) {
      setState((prev) => (prev.src === url ? prev : { src: url, loading: false, error: false }));
      return;
    }
    const key = keyOf(url, siteId);
    const hit = cache.get(key);
    if (hit) {
      setState((prev) => (prev.src === hit && !prev.loading && !prev.error ? prev : { src: hit, loading: false, error: false }));
      return;
    }
    setState((prev) => (prev.loading && !prev.src && !prev.error ? prev : { src: null, loading: true, error: false }));
    resolvePoster(url, siteId)
      .then((local) => {
        if (!cancelled) setState({ src: local, loading: false, error: false });
      })
      .catch(() => {
        if (!cancelled) setState({ src: null, loading: false, error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [url, siteId]);

  return state;
}
