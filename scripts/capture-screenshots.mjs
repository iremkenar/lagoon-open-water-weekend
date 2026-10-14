import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import http from 'node:http';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import process from 'node:process';
import { chromium } from '@playwright/test';

const root = join(import.meta.dirname, '..');
const outputDir = join(root, 'docs', 'media');
const port = 3300;
const apiPort = 3302;
const origin = `http://localhost:${port}`;
const apiOrigin = `http://127.0.0.1:${apiPort}`;
const eventClock = '2027-05-30T09:30:00+03:00';

const widths = [
  { name: '360', width: 360, height: 800 },
  { name: '1280', width: 1280, height: 900 },
];
const themes = [
  { name: 'default', cookie: null },
  { name: 'high-contrast', cookie: 'high-contrast' },
];
const pages = [
  { name: 'home', path: '/en', ready: (page) => page.getByRole('region', { name: 'Key dates' }) },
  {
    name: 'course-6km',
    path: '/en/courses/6km',
    ready: (page) => page.locator('main svg[role="img"]'),
  },
  { name: 'results', path: '/en/results', ready: (page) => page.getByRole('table').first() },
];
const maxHeight = 1800;

function isUp(url) {
  return new Promise((resolve) => {
    http
      .get(url, (response) => {
        response.resume();
        resolve(response.statusCode === 200);
      })
      .on('error', () => resolve(false));
  });
}

async function waitFor(url, seconds) {
  for (let i = 0; i < seconds * 4; i += 1) {
    if (await isUp(url)) return;
    await delay(250);
  }
  throw new Error(
    `No response from ${url} after ${seconds} s. Run "npm run build -w @lagoon/web" first.`,
  );
}

mkdirSync(outputDir, { recursive: true });

if (await isUp(`${origin}/en`)) {
  throw new Error(
    `Port ${port} is already serving a page. Stop that server and run the script again.`,
  );
}

const api = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], {
  cwd: join(root, 'apps', 'api'),
  env: {
    ...process.env,
    PORT: String(apiPort),
    TEST_CONTROLS: '1',
    NOW: eventClock,
    JWT_SECRET: 'fake-capture-secret-fake-capture-secret',
  },
  stdio: ['ignore', 'ignore', 'inherit'],
});
api.on('error', (error) => {
  process.stderr.write(`Could not start the API: ${error.message}\n`);
  process.exit(1);
});

const nextBin = join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
const server = spawn(process.execPath, [nextBin, 'start', '-p', String(port)], {
  cwd: join(root, 'apps', 'web'),
  env: { ...process.env, API_URL: apiOrigin },
  stdio: ['ignore', 'ignore', 'inherit'],
});
server.on('error', (error) => {
  process.stderr.write(`Could not start the web server: ${error.message}\n`);
  process.exit(1);
});

try {
  await waitFor(`${apiOrigin}/event.get`, 60);
  await waitFor(`${origin}/en`, 60);
  const browser = await chromium.launch();
  try {
    for (const theme of themes) {
      for (const size of widths) {
        const context = await browser.newContext({
          viewport: { width: size.width, height: size.height },
          colorScheme: 'light',
          locale: 'en-US',
        });
        if (theme.cookie) {
          await context.addCookies([{ name: 'lagoon-theme', value: theme.cookie, url: origin }]);
        }
        const page = await context.newPage();
        for (const target of pages) {
          await page.goto(`${origin}${target.path}`);
          await target.ready(page).waitFor();
          await page.waitForFunction(
            "document.fonts.ready.then(() => ['Oswald', 'Roboto'].every((family) => [...document.fonts].some((f) => f.family === family && f.status === 'loaded')))",
          );
          await page.evaluate("document.querySelector('footer')?.scrollIntoView()");
          await page.waitForTimeout(1500);
          const height = await page.evaluate('document.documentElement.scrollHeight');
          const file = join(outputDir, `${target.name}-${size.name}-${theme.name}.png`);
          await page.screenshot({
            path: file,
            fullPage: true,
            clip: { x: 0, y: 0, width: size.width, height: Math.min(height, maxHeight) },
          });
          process.stdout.write(`saved ${file}\n`);
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
  api.kill();
}
