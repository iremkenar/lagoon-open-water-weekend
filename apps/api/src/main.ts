import { createApiServer } from './server';
import { createStore } from './store';

const port = Number(process.env.PORT ?? 4000);

createApiServer(createStore()).listen(port, () => {
  console.log(`api listening on http://localhost:${port}`);
});
