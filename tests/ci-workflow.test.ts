import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';

interface Step {
  uses?: string;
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
