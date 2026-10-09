import { parsePort } from './config';
import { createApiServer } from './server';
import { createStore } from './store';

const port = parsePort(process.env.PORT);

createApiServer(createStore()).listen(port, () => {
  console.log(`api listening on http://localhost:${port}`);
});
