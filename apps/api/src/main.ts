import { readConfig } from './config';
import { createApiServer } from './server';
import { createStore } from './store';

const { host, port } = readConfig(process.env);

createApiServer(createStore()).listen(port, host, () => {
  console.log(`api listening on http://${host}:${port}`);
});
