import { Pool } from 'pg';
import { env } from '../src/config/env';
import { createDatabaseIfMissing } from '../src/db/createDatabase';
import { migrateUp } from '../src/db/migrator';

export default async function globalSetup() {
  // Jest define NODE_ENV=test, así que env.db apunta a DB_DATABASE_TEST.
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Los tests deben ejecutarse con NODE_ENV=test');
  }

  await createDatabaseIfMissing(env.db);

  const pool = new Pool(env.db);
  try {
    await migrateUp(pool, () => {});
  } finally {
    await pool.end();
  }
}
