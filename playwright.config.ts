import { defineConfig, devices } from '@playwright/test';

const webPort = 3200;
const cmsPort = 3201;
const webUrl = `http://localhost:${webPort}`;
const cmsUrl = `http://localhost:${cmsPort}`;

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
      testMatch: /(locale|theme|layout)\.spec\.ts$/,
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
      command: `npx next start -p ${webPort}`,
      cwd: 'apps/web',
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
