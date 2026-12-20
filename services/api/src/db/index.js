const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config');
const { SQLITE_SCHEMA_SQL, WARDS_TABLE_SCHEMA_SQL } = require('./schema-sqlite');

let driver = null; // 'mysql' | 'sqlite'
let mysqlPool = null;
let sqliteDb = null;

function nowSql(date = new Date()) {
  const iso = date.toISOString();
  return driver === 'mysql' ? iso.slice(0, 19).replace('T', ' ') : iso;
}

function normalizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = typeof v === 'bigint' ? Number(v) : v instanceof Date ? v.toISOString() : v;
  }
  return out;
}

function normalizeParams(params = []) {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (p instanceof Date) return p.toISOString();
    return p;
  });
}

async function migrateMySqlWards() {
  const [columns] = await mysqlPool.execute(
    `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'wards'`,
    [config.MYSQL_DATABASE]
  );
  const names = new Set(columns.map((column) => column.COLUMN_NAME));

  // Older installations used a legacy ward column name for this field.
  // Rename it rather than recreating the table so existing addresses survive.
  if (names.has('prabhaag_office_address') && !names.has('district_office_address')) {
    await mysqlPool.query(
      'ALTER TABLE wards CHANGE COLUMN prabhaag_office_address district_office_address VARCHAR(255) NOT NULL'
    );
  }

  if (names.has('population')) {
    // Zero was the old placeholder for an unknown population, not a real
    // district population. Keep verified nonzero values and clear placeholders.
    await mysqlPool.query('ALTER TABLE wards MODIFY COLUMN population INT NULL DEFAULT NULL');
    await mysqlPool.query('UPDATE wards SET population = NULL WHERE population = 0');
  }
}

function migrateSqliteWards() {
  const columns = sqliteDb.prepare('PRAGMA table_info(wards)').all();
  const byName = new Map(columns.map((column) => [column.name, column]));
  const hasLegacyAddress = byName.has('prabhaag_office_address');
  const hasDistrictAddress = byName.has('district_office_address');
  const populationColumn = byName.get('population');
  const populationDefault = populationColumn?.dflt_value;
  const needsRebuild = hasLegacyAddress || Boolean(
    populationColumn && populationDefault !== null && String(populationDefault).toUpperCase() !== 'NULL'
  );

  if (needsRebuild) {
    // SQLite cannot alter a column default or nullability in place. Rebuild
    // only wards, with foreign keys temporarily disabled so existing references
    // remain pointed at the canonical table name.
    const addressExpression = hasDistrictAddress && hasLegacyAddress
      ? `COALESCE(NULLIF(district_office_address, ''), prabhaag_office_address)`
      : hasDistrictAddress ? 'district_office_address' : 'prabhaag_office_address';
    const populationExpression = populationColumn ? 'NULLIF(population, 0)' : 'NULL';

    sqliteDb.exec('PRAGMA foreign_keys = OFF;');
    sqliteDb.exec('PRAGMA legacy_alter_table = ON;');
    try {
      sqliteDb.exec('BEGIN IMMEDIATE;');
      sqliteDb.exec('ALTER TABLE wards RENAME TO wards__migration_legacy;');
      sqliteDb.exec(WARDS_TABLE_SCHEMA_SQL);
      sqliteDb.exec(`
        INSERT INTO wards (
          id, code, name_en, name_mr, name_hi, zone_number, center_lat, center_lng,
          population, district_office_address, helpline, geojson_polygon, created_at
        )
        SELECT
          id, code, name_en, name_mr, name_hi, zone_number, center_lat, center_lng,
          ${populationExpression}, ${addressExpression}, helpline, geojson_polygon, created_at
        FROM wards__migration_legacy;
      `);
      sqliteDb.exec('DROP TABLE wards__migration_legacy;');
      sqliteDb.exec('COMMIT;');
    } catch (error) {
      try { sqliteDb.exec('ROLLBACK;'); } catch {}
      throw error;
    } finally {
      sqliteDb.exec('PRAGMA legacy_alter_table = OFF;');
      sqliteDb.exec('PRAGMA foreign_keys = ON;');
    }
  }

  sqliteDb.exec('UPDATE wards SET population = NULL WHERE population = 0;');
}

async function initMySql() {
  const pool = mysql.createPool({
    host: config.MYSQL_HOST || '127.0.0.1',
    port: config.MYSQL_PORT,
    user: config.MYSQL_USER,
    password: config.MYSQL_PASSWORD,
    database: config.MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: config.MYSQL_POOL_SIZE,
    charset: 'utf8mb4',
    decimalNumbers: true,
    multipleStatements: true,
    connectTimeout: 2500,
    ...(config.MYSQL_SSL ? { ssl: { rejectUnauthorized: true } } : {}),
  });
  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();
  mysqlPool = pool;
  driver = 'mysql';

  // Ensure tables exist from production MySQL schema
  const schemaPath = path.join(config.ROOT_DIR, 'database/schema.mysql.sql');
  if (fs.existsSync(schemaPath)) {
    const raw = fs.readFileSync(schemaPath, 'utf8')
      .replace(/CREATE DATABASE[\s\S]*?;\s*/i, '')
      .replace(/USE\s+\w+\s*;\s*/i, '');
    await mysqlPool.query(raw);
  }
  await migrateMySqlWards();

  // Widen legacy ENUM('en','mr','hi') columns for admin-added Google Translate languages
  const migrations = [
    "ALTER TABLE users MODIFY COLUMN preferred_lang VARCHAR(16) NOT NULL DEFAULT 'en'",
    "ALTER TABLE complaints MODIFY COLUMN language VARCHAR(16) NOT NULL DEFAULT 'en'",
    "ALTER TABLE notification_logs MODIFY COLUMN language VARCHAR(16) NOT NULL DEFAULT 'en'",
  ];
  for (const stmt of migrations) {
    try {
      await mysqlPool.query(stmt);
    } catch {
      // Ignore if column already widened or restricted
    }
  }
  console.log(`[DB] Connected to MySQL 8 (${config.MYSQL_HOST}:${config.MYSQL_PORT}/${config.MYSQL_DATABASE})`);
}

function initSqlite() {
  const { DatabaseSync } = require('node:sqlite');
  const dir = path.dirname(config.SQLITE_PATH);
  fs.mkdirSync(dir, { recursive: true });
  sqliteDb = new DatabaseSync(config.SQLITE_PATH);
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec('PRAGMA busy_timeout = 5000;');
  sqliteDb.exec(SQLITE_SCHEMA_SQL);
  migrateSqliteWards();
  driver = 'sqlite';
  console.log(`[DB] Connected to SQLite WAL (${config.SQLITE_PATH}) [local dev fallback; MySQL2 active in production]`);
}

async function initDb() {
  if (driver) return driver;
  if (config.DB_CLIENT === 'mysql') {
    await initMySql();
    return driver;
  }
  if (config.DB_CLIENT === 'auto' && config.MYSQL_HOST) {
    try {
      await initMySql();
      return driver;
    } catch (err) {
      console.warn(`[DB] MySQL unavailable (${err.message}); falling back to embedded SQLite WAL.`);
    }
  }
  initSqlite();
  return driver;
}

async function query(sql, params = []) {
  const bound = normalizeParams(params);
  if (driver === 'mysql') {
    const [rows] = await mysqlPool.execute(sql, bound);
    return Array.isArray(rows) ? rows.map(normalizeRow) : rows;
  }
  const stmt = sqliteDb.prepare(sql);
  return stmt.all(...bound).map(normalizeRow);
}

async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

async function execute(sql, params = []) {
  const bound = normalizeParams(params);
  if (driver === 'mysql') {
    const [res] = await mysqlPool.execute(sql, bound);
    return {
      insertId: Number(res.insertId || 0),
      affectedRows: Number(res.affectedRows || 0),
    };
  }
  const stmt = sqliteDb.prepare(sql);
  const res = stmt.run(...bound);
  return {
    insertId: Number(res.lastInsertRowid || 0),
    affectedRows: Number(res.changes || 0),
  };
}

function getDriverInfo() {
  return {
    driver: driver || 'uninitialized',
    mode: driver === 'mysql' ? 'production-mysql' : 'local-sqlite-fallback',
    productionDriver: 'mysql2 (MySQL 8.0)',
  };
}

async function closeDb() {
  if (mysqlPool) {
    await mysqlPool.end();
    mysqlPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  driver = null;
}

module.exports = {
  initDb,
  query,
  queryOne,
  execute,
  nowSql,
  getDriverInfo,
  closeDb,
};
