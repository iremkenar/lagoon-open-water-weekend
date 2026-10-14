import { readConfig, requireJwtSecret, type ListenConfig } from './config';
import { createApiServer } from './server';
import { createStore } from './store';

let config: ListenConfig;
try {
  config = requireJwtSecret(readConfig(process.env));
} catch (error) {
  console.error(`api: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const { host, port } = config;

createApiServer(createStore(), { ...config }).listen(port, host, () => {
  console.log(`api listening on http://${host}:${port}`);
});
