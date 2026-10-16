import { readConfig, requireJwtSecret, type ListenConfig } from './config';
import { openDatabase, type AppDatabase } from './db/open';
import { seedDatabase } from './db/seed-database';
import { createApiServer } from './server';
import { createStore } from './store';

function fail(message: string): never {
  console.error(`api: ${message}`);
  process.exit(1);
}

let config: ListenConfig;
try {
  config = requireJwtSecret(readConfig(process.env));
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}

let db: AppDatabase;
try {
  db = openDatabase(config.databasePath);
  seedDatabase(db);
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  fail(`Cannot open the database at ${JSON.stringify(config.databasePath)}: ${reason}`);
}

const { host, port } = config;

createApiServer(createStore(db), { ...config }).listen(port, host, () => {
  console.log(`api listening on http://${host}:${port}`);
});
