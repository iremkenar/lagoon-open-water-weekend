import { readConfig, requireJwtSecret, type ListenConfig } from './config';
import { createAuth } from './better-auth';
import { createFakeOAuthHandler, demoProviderPath } from './fake-oauth-provider';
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

function reasonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

let db: AppDatabase;
try {
  db = openDatabase(config.databasePath);
} catch (error) {
  fail(`Cannot open the database at ${JSON.stringify(config.databasePath)}: ${reasonOf(error)}`);
}

try {
  seedDatabase(db);
} catch (error) {
  fail(`Cannot seed the database: ${reasonOf(error)}`);
}

const { host, port } = config;

const { oauth, authSecret, authBaseUrl, demoProviderLogins, ...serverConfig } = config;
const auth =
  oauth !== undefined && authSecret !== undefined && authBaseUrl !== undefined
    ? createAuth({
        db,
        secret: authSecret,
        baseURL: authBaseUrl,
        trustedOrigins: config.allowedOrigins,
        oauth,
      })
    : undefined;

const demoProvider =
  oauth !== undefined && demoProviderLogins !== undefined
    ? {
        basePath: demoProviderPath,
        handler: createFakeOAuthHandler({
          clientId: oauth.clientId,
          clientSecret: oauth.clientSecret,
          logins: demoProviderLogins,
          basePath: demoProviderPath,
        }),
      }
    : undefined;

createApiServer(createStore(db), {
  ...serverConfig,
  auth,
  demoProvider,
  organizerLogins: oauth?.organizerLogins,
}).listen(port, host, () => {
  console.log(`api listening on http://${host}:${port}`);
});
