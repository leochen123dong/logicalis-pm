/**
 * SQLite schema for the offline cache. Keep this file in sync with
 * the API's Prisma schema for the relevant tables. We don't store
 * every column — only the ones we render in the mobile app, plus
 * a few we filter on.
 *
 * Schema version is bumped on breaking changes. `init()` runs every
 * migration in order.
 */
export const CURRENT_SCHEMA_VERSION = 1;

export const schema: string[] = [
  `CREATE TABLE IF NOT EXISTS schema_meta (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS tickets (
     id TEXT PRIMARY KEY,
     code TEXT NOT NULL,
     title TEXT NOT NULL,
     description TEXT,
     severity TEXT NOT NULL,
     status TEXT NOT NULL,
     customer_id TEXT,
     customer_name TEXT,
     assignee_user_id TEXT,
     sla_breached INTEGER NOT NULL DEFAULT 0,
     asset_id TEXT,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL,
     cached_at TEXT NOT NULL
   );`,

  `CREATE INDEX IF NOT EXISTS idx_tickets_assignee ON tickets(assignee_user_id);`,
  `CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);`,
  `CREATE INDEX IF NOT EXISTS idx_tickets_severity ON tickets(severity);`,

  `CREATE TABLE IF NOT EXISTS projects (
     id TEXT PRIMARY KEY,
     code TEXT NOT NULL,
     name TEXT NOT NULL,
     status TEXT NOT NULL,
     health TEXT NOT NULL,
     customer_id TEXT,
     customer_name TEXT,
     planned_end_date TEXT,
     cached_at TEXT NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS project_members (
     project_id TEXT NOT NULL,
     user_id TEXT NOT NULL,
     role TEXT NOT NULL,
     PRIMARY KEY (project_id, user_id)
   );`,

  `CREATE TABLE IF NOT EXISTS assets (
     id TEXT PRIMARY KEY,
     code TEXT NOT NULL,
     serial_number TEXT NOT NULL,
     vendor TEXT NOT NULL,
     model TEXT NOT NULL,
     category TEXT,
     status TEXT,
     location TEXT,
     customer_id TEXT,
     warranty_end TEXT,
     cached_at TEXT NOT NULL
   );`,
  `CREATE INDEX IF NOT EXISTS idx_assets_serial ON assets(serial_number);`,
  `CREATE INDEX IF NOT EXISTS idx_assets_code ON assets(code);`,

  `CREATE TABLE IF NOT EXISTS work_logs (
     id TEXT PRIMARY KEY,
     ticket_id TEXT NOT NULL,
     note TEXT NOT NULL,
     author_user_id TEXT,
     author_name TEXT,
     photo_count INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     cached_at TEXT NOT NULL
   );`,
  `CREATE INDEX IF NOT EXISTS idx_work_logs_ticket ON work_logs(ticket_id);`,

  `CREATE TABLE IF NOT EXISTS customers (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     short_name TEXT,
     industry TEXT,
     tier TEXT,
     cached_at TEXT NOT NULL
   );`,

  `CREATE TABLE IF NOT EXISTS sync_state (
     entity TEXT PRIMARY KEY,
     last_sync_at TEXT NOT NULL
   );`,
];
