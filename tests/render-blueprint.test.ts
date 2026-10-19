import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { readConfig } from '../apps/api/src/config';

interface EnvVar {
  key: string;
  value?: string;
  generateValue?: boolean;
  sync?: boolean;
}

interface Service {
  type: string;
  name: string;
  runtime: string;
  plan: string;
  buildCommand: string;
  startCommand: string;
  healthCheckPath: string;
  rootDir?: string;
  envVars: EnvVar[];
}

const root = join(import.meta.dirname, '..');
const blueprint = parse(readFileSync(join(root, 'render.yaml'), 'utf8')) as { services: Service[] };
const [service] = blueprint.services;
const envVars = service?.envVars ?? [];

const generated = ['JWT_SECRET', 'BETTER_AUTH_SECRET', 'OAUTH_CLIENT_SECRET'];
const typedByHand = [
  'ALLOWED_ORIGINS',
  'AUTH_BASE_URL',
  'OAUTH_REDIRECT_URI',
  'OAUTH_AUTHORIZE_URL',
  'OAUTH_TOKEN_URL',
  'OAUTH_USER_URL',
];

function fixedValues(): Record<string, string> {
  return Object.fromEntries(
    envVars.filter((v) => v.value !== undefined).map((v) => [v.key, v.value ?? '']),
  );
}

describe('the Render blueprint', () => {
  it('describes one free Node web service for the API', () => {
    expect(blueprint.services).toHaveLength(1);
    expect(service).toMatchObject({ type: 'web', runtime: 'node', plan: 'free' });
  });

  it('builds from the repository root and installs with dev dependencies included', () => {
    expect(service?.rootDir).toBeUndefined();
    expect(service?.buildCommand).toBe('npm ci --include=dev');
    expect(service?.startCommand).toBe('npm run start -w @lagoon/api');
  });

  it('checks the health route', () => {
    expect(service?.healthCheckPath).toBe('/healthz');
  });

  it('lets Render generate every secret and writes none in the file', () => {
    for (const key of generated) {
      const entry = envVars.find((v) => v.key === key);
      expect(entry, key).toEqual({ key, generateValue: true });
    }
  });

  it('asks for each address on creation instead of writing it', () => {
    for (const key of typedByHand) {
      const entry = envVars.find((v) => v.key === key);
      expect(entry, key).toEqual({ key, sync: false });
    }
  });

  it('leaves the port to Render and binds to all interfaces', () => {
    expect(envVars.some((v) => v.key === 'PORT')).toBe(false);
    expect(fixedValues()['HOST']).toBe('0.0.0.0');
  });

  it('runs in production mode with a throwaway database and the demo clock', () => {
    const values = fixedValues();
    expect(values['NODE_ENV']).toBe('production');
    expect(values['NODE_VERSION']).toBe('24');
    expect(values['DATABASE_PATH']).toBe('/tmp/lagoon.db');
    expect(values['TEST_CONTROLS']).toBe('1');
    expect(values['NOW']).toBe('2027-05-30T11:00:00+03:00');
    expect(values['TRUST_PROXY']).toBe('1');
  });

  it('gives the API settings that its own configuration accepts', () => {
    const api = 'https://api.example';
    const config = readConfig({
      ...fixedValues(),
      JWT_SECRET: 'j'.repeat(32),
      BETTER_AUTH_SECRET: 'b'.repeat(32),
      OAUTH_CLIENT_SECRET: 'c'.repeat(32),
      ALLOWED_ORIGINS: 'https://site.example,https://cms.example',
      AUTH_BASE_URL: 'https://cms.example',
      OAUTH_REDIRECT_URI: 'https://cms.example/auth/callback/provider',
      OAUTH_AUTHORIZE_URL: `${api}/demo-oauth/authorize`,
      OAUTH_TOKEN_URL: `${api}/demo-oauth/token`,
      OAUTH_USER_URL: `${api}/demo-oauth/user`,
    });
    expect(config).toMatchObject({
      host: '0.0.0.0',
      trustProxy: true,
      now: new Date('2027-05-30T11:00:00+03:00'),
      databasePath: '/tmp/lagoon.db',
      demoProviderLogins: ['demo-organizer', 'demo-visitor'],
    });
    expect(config.oauth?.organizerLogins).toEqual(['demo-organizer']);
  });

  it('raises the per-client socket limit because every visitor shares the proxy address', () => {
    const values = fixedValues();
    expect(values['LIVE_MAX_CONNECTIONS']).toBe('50');
    expect(values['LIVE_MAX_PER_CLIENT']).toBe('20');
  });
});
