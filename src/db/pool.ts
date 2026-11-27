import { Pool, types } from 'pg';
import { env } from '../config/env';

// Devuelve las columnas DATE como texto 'YYYY-MM-DD' en lugar de Date,
// para evitar desfases por zona horaria.
const DATE_OID = 1082;
types.setTypeParser(DATE_OID, (value) => value);

export const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  database: env.db.database,
  user: env.db.user,
  password: env.db.password,
});

export async function closePool(): Promise<void> {
  await pool.end();
}
