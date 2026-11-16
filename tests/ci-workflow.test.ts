import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

interface Step {
  name?: string;
  run?: string;
  uses?: string;
  'continue-on-error'?: boolean;
}

interface Job {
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

describe('the dependency audit step', () => {
  const steps = workflow.jobs.checks?.steps ?? [];
  const audit = steps.find((step) => step.name === 'Audit dependencies');

  it('runs the production audit at the high level in the checks job', () => {
    expect(audit?.run).toBe('npm audit --audit-level=high --omit=dev');
  });

  it('blocks the job when it fails', () => {
    expect(audit).toBeDefined();
    expect(audit?.['continue-on-error']).toBeUndefined();
  });

  it('runs after the install', () => {
    const install = steps.findIndex((step) => step.run === 'npm ci');
    expect(install).toBeGreaterThanOrEqual(0);
    expect(steps.indexOf(audit as Step)).toBeGreaterThan(install);
  });
});
