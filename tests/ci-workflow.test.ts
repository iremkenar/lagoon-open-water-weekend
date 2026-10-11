import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

interface Step {
  'continue-on-error'?: boolean;
  name?: string;
  id?: string;
  if?: string;
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
}

interface Job {
  'runs-on': string;
  'timeout-minutes'?: number;
  strategy?: { matrix?: { node?: number[] } };
  steps: Step[];
}

interface Workflow {
  permissions?: Record<string, string>;
  jobs: Record<string, Job>;
}

const root = join(import.meta.dirname, '..');
const rawWorkflow = readFileSync(join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
const workflow = parse(rawWorkflow) as Workflow;
const playwrightConfig = readFileSync(join(root, 'playwright.config.ts'), 'utf8');

const e2e = workflow.jobs.e2e as Job;
const steps = e2e?.steps ?? [];

function stepIndex(match: (step: Step) => boolean): number {
  return steps.findIndex(match);
}

const cacheStep = steps.find((s) => s.uses?.startsWith('actions/cache@'));

describe('every action in the workflow', () => {
  it('is pinned to a full commit SHA with the release in a comment', () => {
    const lines = rawWorkflow.split('\n').filter((line) => /^\s*-?\s*uses:/.test(line));
    expect(lines.length).toBeGreaterThan(3);
    for (const line of lines) expect(line, line).toMatch(/@[0-9a-f]{40}\s+#\s+v\d+(\.\d+)*$/);
  });

  it('is pinned in the parsed steps of every job as well', () => {
    for (const job of Object.values(workflow.jobs)) {
      for (const step of job.steps.filter((s) => s.uses)) {
        expect(step.uses, step.uses).toMatch(/@[0-9a-f]{40}$/);
      }
    }
  });
});

describe('the workflow', () => {
  it('can only read repository contents', () => {
    expect(workflow.permissions).toEqual({ contents: 'read' });
  });

  it('keeps the checks job on Node 22 and 24', () => {
    expect(workflow.jobs.checks?.strategy?.matrix?.node).toEqual([22, 24]);
  });
});

describe('the end-to-end job', () => {
  it('exists as its own job on a hosted Linux runner with a time limit', () => {
    expect(e2e).toBeDefined();
    expect(e2e['runs-on']).toBe('ubuntu-latest');
    expect(e2e['timeout-minutes']).toBeGreaterThan(0);
  });

  it('runs on Node 24 only, without a matrix', () => {
    expect(e2e.strategy).toBeUndefined();
    const setup = steps.find((s) => s.uses?.startsWith('actions/setup-node@'));
    expect(setup?.with?.['node-version']).toBe(24);
  });

  it('checks out without persisting credentials', () => {
    const checkout = steps.find((s) => s.uses?.startsWith('actions/checkout@'));
    expect(checkout?.with?.['persist-credentials']).toBe(false);
  });

  it('installs, builds both apps for production, and only then runs the tests', () => {
    const install = stepIndex((s) => s.run === 'npm ci');
    const build = stepIndex((s) => s.run === 'npm run build -w @lagoon/web -w @lagoon/cms');
    const test = stepIndex((s) => s.run === 'npx playwright test');
    expect(install).toBeGreaterThan(-1);
    expect(build).toBeGreaterThan(install);
    expect(test).toBeGreaterThan(build);
  });

  it('caches the browser download under an entry named after the Playwright version', () => {
    const versionStep = steps.find((s) => s.id === 'playwright');
    expect(versionStep?.run).toContain('@playwright/test/package.json');
    expect(cacheStep?.id).toBeDefined();
    expect(cacheStep?.with?.path).toBe('~/.cache/ms-playwright');
    expect(cacheStep?.with?.['key']).toBe(
      `playwright-\${{ runner.os }}-\${{ steps.${versionStep?.id}.outputs.version }}`,
    );
  });

  it('installs the browser with system packages on a cache miss, and only the system packages on a hit', () => {
    const miss = steps.find((s) => s.run?.includes('playwright install --with-deps chromium'));
    const hit = steps.find((s) => s.run?.includes('playwright install-deps chromium'));
    expect(miss?.if).toBe(`steps.${cacheStep?.id}.outputs.cache-hit != 'true'`);
    expect(hit?.if).toBe(`steps.${cacheStep?.id}.outputs.cache-hit == 'true'`);
    expect(miss?.run).not.toContain('install-deps');
    expect(hit?.run).not.toContain('--with-deps');
  });

  it('installs the browser before it runs the tests', () => {
    const test = stepIndex((s) => s.run === 'npx playwright test');
    const lastInstall = Math.max(
      stepIndex((s) => Boolean(s.run?.includes('playwright install --with-deps'))),
      stepIndex((s) => Boolean(s.run?.includes('playwright install-deps'))),
    );
    expect(lastInstall).toBeGreaterThan(-1);
    expect(lastInstall).toBeLessThan(test);
  });

  it('uploads the report after the tests, only when something failed', () => {
    const test = stepIndex((s) => s.run === 'npx playwright test');
    const upload = stepIndex((s) => Boolean(s.uses?.startsWith('actions/upload-artifact@')));
    expect(upload).toBeGreaterThan(test);
    expect(steps[upload]?.if).toBe('${{ failure() }}');
    expect(steps[upload]?.with?.path).toBe('playwright-report');
  });

  it('lets no step fail silently', () => {
    for (const step of steps)
      expect(step['continue-on-error'], step.name ?? step.run).toBeUndefined();
  });

  it('keeps retries off and refuses a leftover test.only', () => {
    expect(playwrightConfig).toMatch(/retries:\s*0\b/);
    expect(playwrightConfig).toMatch(/forbidOnly:\s*Boolean\(process\.env\.CI\)/);
  });
});
