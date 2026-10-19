import { defineConfig, devices } from '@playwright/test';
import {
  earlyClock,
  eventClock,
  fakeAuthSecret,
  fakeJwtSecret,
  fakeOAuth,
  ports,
} from './e2e/constants';

const webPort = ports.web;
const cmsPort = ports.cms;
const apiPort = ports.api;
const webUrl = `http://localhost:${webPort}`;
const cmsUrl = `http://localhost:${cmsPort}`;
const apiUrl = `http://127.0.0.1:${apiPort}`;
const webWithoutApiPort = ports.webWithoutApi;
const webWithoutApiUrl = `http://localhost:${webWithoutApiPort}`;
const webEarlyUrl = `http://localhost:${ports.webEarly}`;
const earlyApiUrl = `http://127.0.0.1:${ports.earlyApi}`;
const editorApiUrl = `http://127.0.0.1:${ports.editorApi}`;
const providerUrl = `http://127.0.0.1:${ports.fakeProvider}`;
const siteUrl = 'https://lagoon.example';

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
      testMatch:
        /(locale|theme|layout|pages|seo|header|results|live|console|images|maps|map-pixels|legibility)\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'], baseURL: webUrl, serviceWorkers: 'block' },
    },
    {
      name: 'pwa',
      testMatch: /pwa\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'], baseURL: webUrl },
    },
    {
      name: 'without-api',
      testMatch: /without-api\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'], baseURL: webWithoutApiUrl, serviceWorkers: 'block' },
    },
    {
      name: 'early-clock',
      testMatch: /early-clock\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'], baseURL: webEarlyUrl, serviceWorkers: 'block' },
    },
    {
      name: 'cms',
      testMatch: /(cms|editor)\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'], baseURL: cmsUrl, serviceWorkers: 'block' },
    },
  ],
  webServer: [
    {
      command: 'npm run start -w @lagoon/api',
      url: `${apiUrl}/event.get`,
      env: {
        PORT: String(apiPort),
        DATABASE_PATH: ':memory:',
        TEST_CONTROLS: '1',
        NOW: eventClock,
        JWT_SECRET: fakeJwtSecret,
        ALLOWED_ORIGINS: webUrl,
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run start -w @lagoon/api',
      url: `${earlyApiUrl}/event.get`,
      env: {
        PORT: String(ports.earlyApi),
        DATABASE_PATH: ':memory:',
        TEST_CONTROLS: '1',
        NOW: earlyClock,
        JWT_SECRET: fakeJwtSecret,
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run start -w @lagoon/api',
      url: `${editorApiUrl}/event.get`,
      env: {
        PORT: String(ports.editorApi),
        DATABASE_PATH: ':memory:',
        JWT_SECRET: fakeJwtSecret,
        BETTER_AUTH_SECRET: fakeAuthSecret,
        AUTH_BASE_URL: cmsUrl,
        ALLOWED_ORIGINS: cmsUrl,
        ORGANIZER_LOGINS: fakeOAuth.organizer,
        OAUTH_AUTHORIZE_URL: `${providerUrl}/authorize`,
        OAUTH_TOKEN_URL: `${providerUrl}/token`,
        OAUTH_USER_URL: `${providerUrl}/user`,
        OAUTH_CLIENT_ID: fakeOAuth.clientId,
        OAUTH_CLIENT_SECRET: fakeOAuth.clientSecret,
        OAUTH_REDIRECT_URI: `${cmsUrl}/auth/callback/provider`,
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run fake-oauth -w @lagoon/api',
      url: `${providerUrl}/user`,
      env: {
        FAKE_OAUTH_PORT: String(ports.fakeProvider),
        OAUTH_CLIENT_ID: fakeOAuth.clientId,
        OAUTH_CLIENT_SECRET: fakeOAuth.clientSecret,
        FAKE_OAUTH_LOGINS: `${fakeOAuth.organizer},${fakeOAuth.visitor}`,
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx next start -p ${ports.webEarly}`,
      cwd: 'apps/web',
      env: { API_URL: earlyApiUrl, SITE_URL: siteUrl },
      url: `${webEarlyUrl}/en`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx next start -p ${webPort}`,
      cwd: 'apps/web',
      env: { API_URL: apiUrl, LIVE_URL: apiUrl, SITE_URL: siteUrl },
      url: `${webUrl}/en`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: `npx next start -p ${webWithoutApiPort}`,
      cwd: 'apps/web',
      env: {
        API_URL: `http://127.0.0.1:${ports.apiOnDemand}`,
        SITE_URL: siteUrl,
        ALLOW_INDEXING: '1',
      },
      url: `${webWithoutApiUrl}/en/schedule`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx next start -p ${cmsPort}`,
      cwd: 'apps/cms',
      env: { API_URL: editorApiUrl },
      url: cmsUrl,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
