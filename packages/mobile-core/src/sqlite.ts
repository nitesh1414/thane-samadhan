import * as SQLite from 'expo-sqlite';
import type { Complaint, OfflineMutation, TankerDelivery } from '@nagpur360/shared';
import { mobileApi, uploadComplaintPhoto } from './api';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('nagpur_samadhan_360.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS cached_complaints (
          id INTEGER PRIMARY KEY NOT NULL,
          ticket_no TEXT NOT NULL,
          status TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS cached_tankers (
          id INTEGER PRIMARY KEY NOT NULL,
          request_code TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS offline_queue (
          client_sync_id TEXT PRIMARY KEY NOT NULL,
          mutation_type TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          created_at TEXT NOT NULL,
          retries INTEGER NOT NULL DEFAULT 0,
          last_error TEXT
        );
        CREATE TABLE IF NOT EXISTS offline_photos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          complaint_id INTEGER NOT NULL,
          stage TEXT NOT NULL,
          local_uri TEXT NOT NULL,
          lat REAL,
          lng REAL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sync_meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

export async function cacheComplaints(items: Complaint[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const item of items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO cached_complaints (id, ticket_no, status, payload_json, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
        [item.id, item.ticket_no, item.status, JSON.stringify(item), item.updated_at || new Date().toISOString()]
      );
    }
    await db.runAsync(`INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('last_fetch', ?)`, [
      new Date().toISOString(),
    ]);
  });
}

export async function getCachedComplaints(): Promise<Complaint[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ payload_json: string }>(
    `SELECT payload_json FROM cached_complaints ORDER BY updated_at DESC`
  );
  return rows.map((r) => JSON.parse(r.payload_json) as Complaint);
}

export async function cacheTankerDeliveries(items: TankerDelivery[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM cached_tankers`);
    for (const d of items) {
      await db.runAsync(
        `INSERT OR REPLACE INTO cached_tankers (id, request_code, payload_json, updated_at) VALUES (?, ?, ?, ?)`,
        [d.id, d.request_code, JSON.stringify(d), new Date().toISOString()]
      );
    }
  });
}

export async function getCachedTankerDeliveries(): Promise<TankerDelivery[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ payload_json: string }>(`SELECT payload_json FROM cached_tankers`);
  return rows.map((r) => JSON.parse(r.payload_json) as TankerDelivery);
}

export async function enqueueOfflineMutation(
  mutation_type: OfflineMutation['mutation_type'],
  payload: Record<string, unknown>
): Promise<OfflineMutation> {
  const db = await getDb();
  const item: OfflineMutation = {
    client_sync_id: `mob-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mutation_type,
    payload,
    created_at: new Date().toISOString(),
    retries: 0,
    last_error: null,
  };
  await db.runAsync(
    `INSERT INTO offline_queue (client_sync_id, mutation_type, payload_json, created_at, retries)
     VALUES (?, ?, ?, ?, 0)`,
    [item.client_sync_id, item.mutation_type, JSON.stringify(item.payload), item.created_at]
  );
  return item;
}

export async function queueOfflinePhoto(
  complaintId: number,
  stage: 'CITIZEN' | 'BEFORE' | 'AFTER',
  localUri: string,
  coords?: { lat: number; lng: number }
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO offline_photos (complaint_id, stage, local_uri, lat, lng, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [complaintId, stage, localUri, coords?.lat ?? null, coords?.lng ?? null, new Date().toISOString()]
  );
}

export async function getPendingMutations(): Promise<OfflineMutation[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    client_sync_id: string;
    mutation_type: OfflineMutation['mutation_type'];
    payload_json: string;
    created_at: string;
    retries: number;
    last_error: string | null;
  }>(`SELECT * FROM offline_queue ORDER BY created_at ASC`);
  return rows.map((r) => ({
    client_sync_id: r.client_sync_id,
    mutation_type: r.mutation_type,
    payload: JSON.parse(r.payload_json),
    created_at: r.created_at,
    retries: r.retries,
    last_error: r.last_error,
  }));
}

export async function getPendingCount(): Promise<{ mutations: number; photos: number; total: number }> {
  const db = await getDb();
  const m = await db.getFirstAsync<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM offline_queue`);
  const p = await db.getFirstAsync<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM offline_photos`);
  const mutations = Number(m?.cnt || 0);
  const photos = Number(p?.cnt || 0);
  return { mutations, photos, total: mutations + photos };
}

export async function syncOfflineQueue(): Promise<{ synced: number; photosSynced: number; failed: number }> {
  const db = await getDb();
  const pending = await getPendingMutations();
  let synced = 0;
  let failed = 0;

  if (pending.length) {
    const resp = await mobileApi<{ results: Array<{ client_sync_id: string; ok: boolean; error?: string }> }>(
      '/sync/batch',
      { method: 'POST', body: JSON.stringify({ mutations: pending }) }
    );
    for (const r of resp.results) {
      if (r.ok) {
        await db.runAsync(`DELETE FROM offline_queue WHERE client_sync_id = ?`, [r.client_sync_id]);
        synced += 1;
      } else {
        await db.runAsync(
          `UPDATE offline_queue SET retries = retries + 1, last_error = ? WHERE client_sync_id = ?`,
          [r.error || 'Sync failed', r.client_sync_id]
        );
        failed += 1;
      }
    }
  }

  let photosSynced = 0;
  const photos = await db.getAllAsync<{
    id: number;
    complaint_id: number;
    stage: 'CITIZEN' | 'BEFORE' | 'AFTER';
    local_uri: string;
    lat: number | null;
    lng: number | null;
  }>(`SELECT * FROM offline_photos ORDER BY id ASC`);

  for (const ph of photos) {
    try {
      await uploadComplaintPhoto(
        ph.complaint_id,
        ph.local_uri,
        ph.stage,
        ph.lat != null && ph.lng != null ? { lat: ph.lat, lng: ph.lng } : undefined
      );
      await db.runAsync(`DELETE FROM offline_photos WHERE id = ?`, [ph.id]);
      photosSynced += 1;
    } catch {
      failed += 1;
    }
  }

  await db.runAsync(`INSERT OR REPLACE INTO sync_meta (key, value) VALUES ('last_sync', ?)`, [
    new Date().toISOString(),
  ]);
  return { synced, photosSynced, failed };
}
