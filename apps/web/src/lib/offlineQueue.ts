import type { OfflineMutation } from '@ts360/shared';
import { api } from './api';

const QUEUE_KEY = 'ts360_web_offline_queue';
const CACHE_KEY = 'ts360_web_cached_tasks';

export function getOfflineQueue(): OfflineMutation[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function enqueueOfflineMutation(
  mutation_type: OfflineMutation['mutation_type'],
  payload: Record<string, unknown>
): OfflineMutation {
  const item: OfflineMutation = {
    client_sync_id: `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mutation_type,
    payload,
    created_at: new Date().toISOString(),
    retries: 0,
  };
  const next = [...getOfflineQueue(), item];
  localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  return item;
}

export function clearOfflineQueue() {
  localStorage.setItem(QUEUE_KEY, '[]');
}

export async function flushOfflineQueue(): Promise<{ synced: number; failed: number; remaining: number }> {
  const queue = getOfflineQueue();
  if (!queue.length) return { synced: 0, failed: 0, remaining: 0 };

  const resp = await api<{ results: Array<{ client_sync_id: string; ok: boolean; error?: string }> }>(
    '/sync/batch',
    {
      method: 'POST',
      body: JSON.stringify({ mutations: queue }),
    }
  );
  const okIds = new Set(resp.results.filter((r) => r.ok).map((r) => r.client_sync_id));
  const errMap = Object.fromEntries(resp.results.filter((r) => !r.ok).map((r) => [r.client_sync_id, r.error]));
  const remaining = queue
    .filter((m) => !okIds.has(m.client_sync_id))
    .map((m) => ({ ...m, retries: (m.retries || 0) + 1, last_error: errMap[m.client_sync_id] || 'Sync error' }));
  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return { synced: okIds.size, failed: remaining.length, remaining: remaining.length };
}

export function saveCachedTasks<T>(tasks: T[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(tasks));
  } catch {
    // ignore quota
  }
}

export function getCachedTasks<T>(): T[] {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
  } catch {
    return [];
  }
}
