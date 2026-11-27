import { env } from '../src/config/env';
import { createDatabaseIfMissing } from '../src/db/createDatabase';
import { migrateDown, migrateUp } from '../src/db/migrator';
import { closePool, pool } from '../src/db/pool';

async function main() {
  const direction = process.argv[2] ?? 'up';

  if (direction === 'up') {
    if (await createDatabaseIfMissing(env.db)) {
      console.log(`Base de datos "${env.db.database}" creada.`);
    }
    await migrateUp(pool);
  } else if (direction === 'down') {
    await migrateDown(pool);
  } else {
    throw new Error(`Dirección desconocida: ${direction}. Usa "up" o "down".`);
  }
}

main()
  .catch((error) => {
    console.error('Error en las migraciones:', error.message);
    process.exitCode = 1;
  })
  .finally(() => closePool());
