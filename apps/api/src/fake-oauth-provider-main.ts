import { createFakeOAuthProvider } from './fake-oauth-provider';

const port = Number(process.env['FAKE_OAUTH_PORT'] ?? 4010);
const clientId = process.env['OAUTH_CLIENT_ID'];
const clientSecret = process.env['OAUTH_CLIENT_SECRET'];
const logins = (process.env['FAKE_OAUTH_LOGINS'] ?? '')
  .split(',')
  .map((login) => login.trim())
  .filter(Boolean);

if (clientId === undefined || clientSecret === undefined || logins.length === 0) {
  console.error(
    'fake-oauth: OAUTH_CLIENT_ID, OAUTH_CLIENT_SECRET and FAKE_OAUTH_LOGINS are required',
  );
  process.exit(1);
}

createFakeOAuthProvider({ clientId, clientSecret, logins }).listen(port, '127.0.0.1', () => {
  console.log(`fake-oauth listening on http://127.0.0.1:${port}`);
});
