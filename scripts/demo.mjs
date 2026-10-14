import { spawn } from 'node:child_process';
import process from 'node:process';

const providerPort = 4010;
const providerUrl = `http://127.0.0.1:${providerPort}`;
const cmsUrl = 'http://localhost:3001';

const demoEnvironment = {
  JWT_SECRET: 'demo-only-secret-never-use-in-production',
  OAUTH_CLIENT_ID: 'demo-client-id',
  OAUTH_CLIENT_SECRET: 'demo-client-secret',
  ORGANIZER_LOGINS: 'demo-organizer',
  FAKE_OAUTH_LOGINS: 'demo-organizer,demo-visitor',
  FAKE_OAUTH_PORT: String(providerPort),
  OAUTH_AUTHORIZE_URL: `${providerUrl}/authorize`,
  OAUTH_TOKEN_URL: `${providerUrl}/token`,
  OAUTH_USER_URL: `${providerUrl}/user`,
  OAUTH_REDIRECT_URI: `${cmsUrl}/auth/callback`,
  ALLOWED_ORIGINS: cmsUrl,
};

process.stdout.write(
  'Demonstration mode: fake provider and demonstration-only values. Never use them in production.',
);

const env = { ...process.env, ...demoEnvironment };
const children = [
  spawn('npm', ['run', 'fake-oauth', '-w', '@lagoon/api'], { env, stdio: 'inherit' }),
  spawn('npm', ['run', 'dev'], { env, stdio: 'inherit' }),
];

function stop() {
  for (const child of children) child.kill('SIGTERM');
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const child of children) child.on('exit', stop);
