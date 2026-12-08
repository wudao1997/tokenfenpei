import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { SHUJU_MULU } from "./lujing.js";
import { PINGTAI_MULU } from "./pingtai_mulu.js";

let database: Database.Database | null = null;

export function huoqu_shujuku(): Database.Database {
  if (database) return database;
  fs.mkdirSync(SHUJU_MULU, { recursive: true });
  database = new Database(path.join(SHUJU_MULU, "token-fenpei.db"));
  database.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  zhixing_qianyi(database);
  return database;
}

function zhixing_qianyi(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS platforms (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      model_family TEXT NOT NULL,
      priority INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'planned',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      platform_id TEXT NOT NULL REFERENCES platforms(id),
      alias TEXT NOT NULL,
      masked_identity TEXT,
      status TEXT NOT NULL DEFAULT 'offline',
      session_ref TEXT,
      last_collected_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS quota_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id TEXT NOT NULL REFERENCES accounts(id),
      model_id TEXT,
      quota_type TEXT NOT NULL,
      unit TEXT NOT NULL,
      total REAL,
      remaining REAL,
      expires_at TEXT,
      source TEXT NOT NULL,
      confidence TEXT NOT NULL,
      collected_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS model_quota_current (
      platform_id TEXT NOT NULL REFERENCES platforms(id),
      account_id TEXT NOT NULL REFERENCES accounts(id),
      model_id TEXT NOT NULL,
      display_name TEXT,
      vendor_name TEXT,
      category TEXT NOT NULL,
      unit TEXT NOT NULL,
      total REAL,
      remaining REAL,
      remaining_percent REAL,
      expires_at TEXT,
      quota_status TEXT NOT NULL,
      free_tier_only INTEGER NOT NULL DEFAULT 0,
      has_free_quota INTEGER NOT NULL DEFAULT 0,
      source TEXT NOT NULL,
      confidence TEXT NOT NULL,
      collected_at TEXT NOT NULL,
      PRIMARY KEY (account_id, model_id, category)
    );
    CREATE INDEX IF NOT EXISTS idx_model_quota_category ON model_quota_current(platform_id, category);
    CREATE TABLE IF NOT EXISTS quota_collection_status (
      platform_id TEXT NOT NULL REFERENCES platforms(id),
      category TEXT NOT NULL,
      reported_count INTEGER,
      extracted_count INTEGER NOT NULL,
      status TEXT NOT NULL,
      collected_at TEXT NOT NULL,
      PRIMARY KEY (platform_id, category)
    );
    CREATE TABLE IF NOT EXISTS model_rate_windows (
      platform_id TEXT NOT NULL REFERENCES platforms(id),
      model_id TEXT NOT NULL,
      window_started_at TEXT NOT NULL,
      rpm_used INTEGER NOT NULL DEFAULT 0,
      tpm_used REAL NOT NULL DEFAULT 0,
      rpm_reserved INTEGER NOT NULL DEFAULT 0,
      tpm_reserved REAL NOT NULL DEFAULT 0,
      cooldown_until TEXT,
      last_limit_type TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (platform_id, model_id)
    );
    CREATE TABLE IF NOT EXISTS client_apps (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      api_key_hash TEXT,
      allow_paid INTEGER NOT NULL DEFAULT 0,
      daily_budget REAL NOT NULL DEFAULT 0,
      monthly_budget REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS credentials (
      id TEXT PRIMARY KEY,
      owner_type TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      credential_type TEXT NOT NULL,
      encrypted_value TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS platform_api_credentials (
      id TEXT PRIMARY KEY,
      platform_id TEXT NOT NULL REFERENCES platforms(id),
      alias TEXT NOT NULL,
      encrypted_payload TEXT NOT NULL,
      masked_key TEXT NOT NULL,
      api_base TEXT,
      status TEXT NOT NULL DEFAULT 'stored',
      last_validated_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_platform_api_credentials_platform ON platform_api_credentials(platform_id);
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      target_type TEXT,
      target_id TEXT,
      detail TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS automatic_cleanup_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      enabled INTEGER NOT NULL DEFAULT 1,
      interval_hours INTEGER NOT NULL DEFAULT 72,
      target_ids TEXT NOT NULL DEFAULT '[".tmp","logs","captures_sanitized"]',
      last_run_at TEXT,
      next_run_at TEXT,
      last_freed_bytes INTEGER NOT NULL DEFAULT 0,
      last_status TEXT NOT NULL DEFAULT 'waiting',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    INSERT OR IGNORE INTO automatic_cleanup_settings (id) VALUES (1);
  `);

  const quotaColumns = new Set((db.prepare("PRAGMA table_info(model_quota_current)").all() as Array<{ name: string }>).map((item) => item.name));
  if (!quotaColumns.has("display_name")) db.exec("ALTER TABLE model_quota_current ADD COLUMN display_name TEXT");
  if (!quotaColumns.has("vendor_name")) db.exec("ALTER TABLE model_quota_current ADD COLUMN vendor_name TEXT");
  if (!quotaColumns.has("service_id")) db.exec("ALTER TABLE model_quota_current ADD COLUMN service_id TEXT");
  if (!quotaColumns.has("region")) db.exec("ALTER TABLE model_quota_current ADD COLUMN region TEXT");
  if (!quotaColumns.has("service_status")) db.exec("ALTER TABLE model_quota_current ADD COLUMN service_status TEXT");
  if (!quotaColumns.has("trial_state")) db.exec("ALTER TABLE model_quota_current ADD COLUMN trial_state TEXT NOT NULL DEFAULT 'unknown'");
  if (!quotaColumns.has("billing_modes")) db.exec("ALTER TABLE model_quota_current ADD COLUMN billing_modes TEXT NOT NULL DEFAULT '[]'");
  if (!quotaColumns.has("rpm_limit")) db.exec("ALTER TABLE model_quota_current ADD COLUMN rpm_limit INTEGER");
  if (!quotaColumns.has("tpm_limit")) db.exec("ALTER TABLE model_quota_current ADD COLUMN tpm_limit REAL");
  if (!quotaColumns.has("price_status")) db.exec("ALTER TABLE model_quota_current ADD COLUMN price_status TEXT NOT NULL DEFAULT 'unknown'");
  if (!quotaColumns.has("promotion_expires_at")) db.exec("ALTER TABLE model_quota_current ADD COLUMN promotion_expires_at TEXT");
  if (!quotaColumns.has("free_access")) db.exec("ALTER TABLE model_quota_current ADD COLUMN free_access INTEGER NOT NULL DEFAULT 0");
  if (!quotaColumns.has("route_eligible")) db.exec("ALTER TABLE model_quota_current ADD COLUMN route_eligible INTEGER NOT NULL DEFAULT 1");
  if (!quotaColumns.has("quota_scope")) db.exec("ALTER TABLE model_quota_current ADD COLUMN quota_scope TEXT NOT NULL DEFAULT 'model'");
  if (!quotaColumns.has("quota_group_id")) db.exec("ALTER TABLE model_quota_current ADD COLUMN quota_group_id TEXT");

  const clientAppColumns = new Set((db.prepare("PRAGMA table_info(client_apps)").all() as Array<{ name: string }>).map((item) => item.name));
  if (!clientAppColumns.has("default_task_type")) db.exec("ALTER TABLE client_apps ADD COLUMN default_task_type TEXT NOT NULL DEFAULT 'text'");
  if (!clientAppColumns.has("allowed_categories")) db.exec("ALTER TABLE client_apps ADD COLUMN allowed_categories TEXT NOT NULL DEFAULT '[\"text\"]'");
  if (!clientAppColumns.has("allow_multimodal_fallback")) db.exec("ALTER TABLE client_apps ADD COLUMN allow_multimodal_fallback INTEGER NOT NULL DEFAULT 1");
  if (!clientAppColumns.has("max_concurrency")) db.exec("ALTER TABLE client_apps ADD COLUMN max_concurrency INTEGER NOT NULL DEFAULT 2");
  if (!clientAppColumns.has("updated_at")) db.exec("ALTER TABLE client_apps ADD COLUMN updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP");

  // 旧快照可能把“有额度字段但剩余为 0”误标为可用；启动时按真实剩余量统一修正。
  db.exec(`
    UPDATE model_quota_current
    SET has_free_quota = CASE
      WHEN total IS NOT NULL AND remaining IS NOT NULL AND remaining > 0 AND quota_status = 'VALID' THEN 1
      ELSE 0
    END;
  `);

  const insert = db.prepare(`
    INSERT INTO platforms (id, name, short_name, model_family, priority)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      short_name = excluded.short_name,
      model_family = excluded.model_family,
      priority = excluded.priority,
      updated_at = CURRENT_TIMESTAMP
  `);
  for (const platform of PINGTAI_MULU) {
    insert.run(platform.id, platform.name, platform.shortName, platform.models, platform.priority);
  }
}

export function guanbi_shujuku() {
  database?.close();
  database = null;
}
