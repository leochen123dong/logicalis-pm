/**
 * Local SQLite cache (expo-sqlite). Used as the offline source of
 * truth for: tickets, projects, assets, work logs. The first time
 * the app opens, `init()` creates the tables. After that, every
 * successful API response is mirrored into the cache so we can
 * re-hydrate the UI instantly when the user re-opens the app in a
 * basement.
 *
 * Photos are NOT stored in SQLite (large blobs) — those are
 * managed by the offline queue in `ticket-store.ts`.
 */
import * as SQLite from 'expo-sqlite';
import { schema } from './db-schema';

const DB_NAME = 'logicalis-mobile.db';

export type DB = SQLite.SQLiteDatabase;

let dbPromise: Promise<DB> | null = null;

export async function getDB(): Promise<DB> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;`);
      for (const stmt of schema) {
        await db.execAsync(stmt);
      }
      return db;
    })();
  }
  return dbPromise;
}

/** Generic upsert. The caller is responsible for matching the table
 * shape. We intentionally do NOT serialise JSON columns; the offline
 * cache stores flat columns only. */
export async function upsert<T extends Record<string, unknown>>(
  table: string,
  row: T,
  conflictColumn: keyof T & string,
): Promise<void> {
  const db = await getDB();
  const cols = Object.keys(row);
  const placeholders = cols.map(() => '?').join(',');
  const updates = cols.filter((c) => c !== conflictColumn).map((c) => `${c} = excluded.${c}`).join(', ');
  const sql = `INSERT INTO ${table} (${cols.join(',')}) VALUES (${placeholders})
               ON CONFLICT(${conflictColumn}) DO UPDATE SET ${updates};`;
  await db.runAsync(sql, ...cols.map((c) => row[c] as SQLite.SQLiteBindValue));
}

export async function bulkUpsert<T extends Record<string, unknown>>(
  table: string,
  rows: T[],
  conflictColumn: keyof T & string,
): Promise<void> {
  if (rows.length === 0) return;
  const db = await getDB();
  const cols = Object.keys(rows[0]!);
  const placeholders = cols.map(() => '?').join(',');
  const updates = cols.filter((c) => c !== conflictColumn).map((c) => `${c} = excluded.${c}`).join(', ');
  const sql = `INSERT INTO ${table} (${cols.join(',')}) VALUES (${placeholders})
               ON CONFLICT(${conflictColumn}) DO UPDATE SET ${updates};`;
  await db.withTransactionAsync(async () => {
    for (const row of rows) {
      await db.runAsync(sql, ...cols.map((c) => row[c] as SQLite.SQLiteBindValue));
    }
  });
}

export async function selectAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDB();
  return db.getAllAsync<T>(sql, ...(params as SQLiteSQLBindValue[]));
}

type SQLiteSQLBindValue = string | number | null | boolean | Uint8Array;

export async function selectOne<T>(sql: string, params: unknown[] = []): Promise<T | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<T>(sql, ...(params as SQLiteSQLBindValue[]));
  return row ?? null;
}

export async function deleteById(table: string, id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, id);
}

export async function clearTable(table: string): Promise<void> {
  const db = await getDB();
  await db.runAsync(`DELETE FROM ${table};`);
}
