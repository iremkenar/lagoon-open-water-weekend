import { readConfig, type ListenConfig } from './config';
import { createApiServer } from './server';
import { createStore } from './store';

let config: ListenConfig;
try {
  config = readConfig(process.env);
} catch (error) {
  // A bad PORT or HOST is a usage error: print one line and exit, without a stack trace.
  console.error(`api: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const { host, port } = config;

createApiServer(createStore()).listen(port, host, () => {
  console.log(`api listening on http://${host}:${port}`);
});
