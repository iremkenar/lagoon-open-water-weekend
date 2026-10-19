import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const providerPort = 4010;
const providerUrl = `http://127.0.0.1:${providerPort}`;
const webUrl = 'http://localhost:3000';
const cmsUrl = 'http://localhost:3001';

const databasePath = join(import.meta.dirname, '..', 'apps', 'api', 'data', 'demo.db');

const demoEnvironment = {
  DATABASE_PATH: databasePath,
  JWT_SECRET: 'demo-only-secret-never-use-in-production',
  BETTER_AUTH_SECRET: 'demo-only-auth-secret-never-use-in-production',
  AUTH_BASE_URL: cmsUrl,
  OAUTH_CLIENT_ID: 'demo-client-id',
  OAUTH_CLIENT_SECRET: 'demo-client-secret',
  ORGANIZER_LOGINS: 'demo-organizer',
  FAKE_OAUTH_LOGINS: 'demo-organizer,demo-visitor',
  FAKE_OAUTH_PORT: String(providerPort),
  OAUTH_AUTHORIZE_URL: `${providerUrl}/authorize`,
  OAUTH_TOKEN_URL: `${providerUrl}/token`,
  OAUTH_USER_URL: `${providerUrl}/user`,
  OAUTH_REDIRECT_URI: `${cmsUrl}/auth/callback/provider`,
  ALLOWED_ORIGINS: `${webUrl},${cmsUrl}`,
  TEST_CONTROLS: '1',
  NOW: '2027-05-30T11:00:00+03:00',
};

process.stdout.write(
  [
    'Demonstration mode: fake provider and demonstration-only values. Never use them in production.',
    'The site runs as a production build so the offline mode works.',
    'The demo database is rebuilt from the seed data on every start.',
    `Live demo race: ${webUrl}/en/results`,
    `Editor sign-in: ${cmsUrl}/editor (logins: demo-organizer can edit, demo-visitor is refused)`,
    '',
  ].join('\n'),
);

for (const suffix of ['', '-wal', '-shm']) rmSync(`${databasePath}${suffix}`, { force: true });

const env = { ...process.env, ...demoEnvironment };
const run = (workspaceScript, workspace) =>
  spawn('npm', ['run', workspaceScript, '-w', workspace], { env, stdio: 'inherit' });

const children = [
  spawn('npm', ['run', 'fake-oauth', '-w', '@lagoon/api'], { env, stdio: 'inherit' }),
  run('dev', '@lagoon/api'),
  run('dev', '@lagoon/cms'),
];

process.stdout.write('Building the site (the first start takes longer)\n');
const build = run('build', '@lagoon/web');

function stop() {
  for (const child of [...children, build]) child.kill('SIGTERM');
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const child of children) child.on('exit', stop);

build.on('exit', (code) => {
  if (code !== 0) {
    stop();
    if (code !== null) process.exitCode = code;
    return;
  }
  const site = run('start', '@lagoon/web');
  children.push(site);
  site.on('exit', stop);
});
