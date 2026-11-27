import { Client } from 'pg';

/** Crea la base de datos indicada si todavía no existe (conectando a la BD `postgres`). */
export async function createDatabaseIfMissing(config: {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}): Promise<boolean> {
  const client = new Client({ ...config, database: 'postgres' });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      config.database,
    ]);
    if (rowCount) return false;
    // El nombre de la BD no admite parámetros: se escapa como identificador.
    const name = `"${config.database.replace(/"/g, '""')}"`;
    await client.query(`CREATE DATABASE ${name}`);
    return true;
  } finally {
    await client.end();
  }
}
