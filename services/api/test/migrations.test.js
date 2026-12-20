process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'sqlite';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nagpur360-migration-'));
const sqlitePath = path.join(tempDir, 'legacy.db');
process.env.SQLITE_PATH = sqlitePath;

// Build the previous SQLite shape before the application initializes it.
const legacy = new DatabaseSync(sqlitePath);
legacy.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE wards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name_en TEXT NOT NULL,
    name_mr TEXT NOT NULL,
    name_hi TEXT NOT NULL,
    zone_number INTEGER NOT NULL,
    center_lat REAL NOT NULL,
    center_lng REAL NOT NULL,
    population INTEGER DEFAULT 0,
    prabhaag_office_address TEXT NOT NULL,
    helpline TEXT NOT NULL,
    geojson_polygon TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE TABLE dependent (
    id INTEGER PRIMARY KEY,
    ward_id INTEGER REFERENCES wards(id)
  );
  INSERT INTO wards (
    code, name_en, name_mr, name_hi, zone_number, center_lat, center_lng,
    population, prabhaag_office_address, helpline, geojson_polygon
  ) VALUES
    ('LEGACY', 'Legacy', 'Legacy', 'Legacy', 1, 0, 0, 0, 'Legacy address', '', '{}'),
    ('VERIFIED', 'Verified', 'Verified', 'Verified', 2, 0, 0, 12345, 'Verified address', '', '{}');
  INSERT INTO dependent (ward_id) VALUES (1), (2);
`);
legacy.close();

const db = require('../src/db');

test('SQLite initialization migrates legacy wards without losing verified data', async (t) => {
  t.after(async () => {
    await db.closeDb();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  await db.initDb();

  const rows = await db.query(
    'SELECT code, population, district_office_address FROM wards ORDER BY id'
  );
  assert.deepEqual(rows, [
    { code: 'LEGACY', population: null, district_office_address: 'Legacy address' },
    { code: 'VERIFIED', population: 12345, district_office_address: 'Verified address' },
  ]);

  const columns = await db.query('PRAGMA table_info(wards)');
  const names = columns.map((column) => column.name);
  assert.ok(names.includes('district_office_address'));
  assert.ok(!names.includes('prabhaag_office_address'));
  const population = columns.find((column) => column.name === 'population');
  assert.equal(population.notnull, 0);
  assert.equal(String(population.dflt_value).toUpperCase(), 'NULL');

  const foreignKeys = await db.query('PRAGMA foreign_key_list(dependent)');
  assert.equal(foreignKeys[0].table, 'wards');
  assert.deepEqual(await db.query('PRAGMA foreign_key_check'), []);

  // Initialization is safe to repeat on every API startup.
  await db.closeDb();
  await db.initDb();
  assert.deepEqual(
    await db.query('SELECT code, population FROM wards ORDER BY id'),
    [
      { code: 'LEGACY', population: null },
      { code: 'VERIFIED', population: 12345 },
    ]
  );
});
