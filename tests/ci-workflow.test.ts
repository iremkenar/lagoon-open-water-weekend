import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const workflow = readFileSync(join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
const playwrightConfig = readFileSync(join(root, 'playwright.config.ts'), 'utf8');

function jobBlock(name: string): string {
  const start = workflow.indexOf(`\n  ${name}:\n`);
  if (start === -1) return '';
  const rest = workflow.slice(start + 1);
  const next = rest.slice(1).search(/\n {2}[\w-]+:\n/);
  return next === -1 ? rest : rest.slice(0, next + 1);
}

describe('every action in the workflow', () => {
  it('is pinned to a full commit SHA with the release in a comment', () => {
    const uses = [...workflow.matchAll(/^\s*-?\s*uses:\s*(.+)$/gm)].map((m) => m[1] ?? '');
    expect(uses.length).toBeGreaterThan(3);
    for (const line of uses) expect(line, line).toMatch(/@[0-9a-f]{40}\s+#\s+v\d+(\.\d+)*$/);
  });
});

describe('the checks job', () => {
  it('still runs on Node 22 and 24', () => {
    expect(jobBlock('checks')).toMatch(/node:\s*\[22,\s*24\]/);
  });
});

describe('the end-to-end job', () => {
  const job = jobBlock('e2e');

  it('exists as its own job', () => {
    expect(job).not.toBe('');
  });

  it('runs on Node 24 only, without a matrix', () => {
    expect(job).toMatch(/node-version:\s*24\b/);
    expect(job).not.toContain('matrix');
  });

  it('builds the web app for production before it runs the tests', () => {
    const build = job.indexOf('npm run build -w @lagoon/web');
    const run = job.indexOf('npx playwright test');
    expect(build).toBeGreaterThan(-1);
    expect(run).toBeGreaterThan(build);
  });

  it('caches the browser download by Playwright version and installs system packages either way', () => {
    expect(job).toContain('~/.cache/ms-playwright');
    expect(job).toMatch(
      /key:\s*playwright-\$\{\{ runner\.os \}\}-\$\{\{ steps\.\w+\.outputs\.version \}\}/,
    );
    expect(job).toMatch(/cache-hit != 'true'[\s\S]*playwright install --with-deps chromium/);
    expect(job).toMatch(/cache-hit == 'true'[\s\S]*playwright install-deps chromium/);
  });

  it('uploads the report only when something failed', () => {
    const upload = job.slice(job.indexOf('actions/upload-artifact'));
    expect(upload).toMatch(/if:\s*\$\{\{\s*failure\(\)\s*\}\}/);
    expect(upload).toContain('playwright-report');
  });

  it('has a time limit', () => {
    expect(job).toMatch(/timeout-minutes:\s*\d+/);
  });

  it('keeps retries off and refuses a leftover test.only', () => {
    expect(playwrightConfig).toMatch(/retries:\s*0\b/);
    expect(playwrightConfig).toMatch(/forbidOnly:\s*Boolean\(process\.env\.CI\)/);
  });
});
