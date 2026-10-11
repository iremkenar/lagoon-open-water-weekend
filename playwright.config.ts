import { defineConfig, devices } from '@playwright/test';
import { eventClock, ports } from './e2e/constants';

const webPort = ports.web;
const cmsPort = ports.cms;
const apiPort = ports.api;
const webUrl = `http://localhost:${webPort}`;
const cmsUrl = `http://localhost:${cmsPort}`;
const apiUrl = `http://127.0.0.1:${apiPort}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    {
      name: 'web',
      testMatch: /(locale|theme|layout|pages)\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'], baseURL: webUrl },
    },
    {
      name: 'cms',
      testMatch: /cms\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'], baseURL: cmsUrl },
    },
  ],
  webServer: [
    {
      command: 'npm run start -w @lagoon/api',
      url: `${apiUrl}/event.get`,
      env: { PORT: String(apiPort), TEST_CONTROLS: '1', NOW: eventClock },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx next start -p ${webPort}`,
      cwd: 'apps/web',
      env: { API_URL: apiUrl },
      url: `${webUrl}/en`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: `npx next start -p ${cmsPort}`,
      cwd: 'apps/cms',
      url: cmsUrl,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
