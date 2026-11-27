import fs from 'node:fs';
import path from 'node:path';
import { Pool, PoolClient } from 'pg';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../migrations');

interface Migration {
  name: string;
  upFile: string;
  downFile: string;
}

function listMigrations(): Migration[] {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.up.sql'))
    .sort()
    .map((file) => {
      const name = file.replace(/\.up\.sql$/, '');
      return {
        name,
        upFile: path.join(MIGRATIONS_DIR, file),
        downFile: path.join(MIGRATIONS_DIR, `${name}.down.sql`),
      };
    });
}

async function ensureMigrationsTable(client: PoolClient): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function appliedMigrations(client: PoolClient): Promise<string[]> {
  const { rows } = await client.query<{ name: string }>(
    'SELECT name FROM schema_migrations ORDER BY name',
  );
  return rows.map((row) => row.name);
}

/** Aplica todas las migraciones pendientes, cada una en su propia transacción. */
export async function migrateUp(pool: Pool, log = console.log): Promise<string[]> {
  const client = await pool.connect();
  const ran: string[] = [];
  try {
    await ensureMigrationsTable(client);
    const applied = new Set(await appliedMigrations(client));

    for (const migration of listMigrations()) {
      if (applied.has(migration.name)) continue;
      const sql = fs.readFileSync(migration.upFile, 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [migration.name]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
      log(`↑ ${migration.name}`);
      ran.push(migration.name);
    }
    if (ran.length === 0) log('No hay migraciones pendientes.');
    return ran;
  } finally {
    client.release();
  }
}

/** Revierte la última migración aplicada. */
export async function migrateDown(pool: Pool, log = console.log): Promise<string | null> {
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    const applied = await appliedMigrations(client);
    const last = applied[applied.length - 1];
    if (!last) {
      log('No hay migraciones que revertir.');
      return null;
    }
    const migration = listMigrations().find((m) => m.name === last);
    if (!migration || !fs.existsSync(migration.downFile)) {
      throw new Error(`No se encontró el archivo .down.sql de la migración ${last}`);
    }
    const sql = fs.readFileSync(migration.downFile, 'utf8');
    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query('DELETE FROM schema_migrations WHERE name = $1', [last]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
    log(`↓ ${last}`);
    return last;
  } finally {
    client.release();
  }
}
