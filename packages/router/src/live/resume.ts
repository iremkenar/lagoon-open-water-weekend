export type ResumeRequest =
  | { kind: 'fresh' }
  | { kind: 'resume'; runId: string; after: number }
  | { kind: 'invalid' };

const runIdPattern = /^[A-Za-z0-9_-]{8,64}$/;
const afterPattern = /^\d{1,6}$/;

export function parseResume(search: string): ResumeRequest {
  const params = new URLSearchParams(search);
  const runs = params.getAll('run');
  const afters = params.getAll('after');
  if (runs.length === 0 && afters.length === 0) return { kind: 'fresh' };
  const [runId, after] = [runs[0], afters[0]];
  if (runs.length !== 1 || afters.length !== 1 || runId === undefined || after === undefined) {
    return { kind: 'invalid' };
  }
  if (!runIdPattern.test(runId) || !afterPattern.test(after)) return { kind: 'invalid' };
  return { kind: 'resume', runId, after: Number(after) };
}

export function seqsAfter(last: number | null, current: number): number[] | null {
  const first = last === null ? 0 : last + 1;
  if (first > current + 1) return null;
  return Array.from({ length: current + 1 - first }, (_, index) => first + index);
}

export type Incoming = 'next' | 'duplicate' | 'gap';

export function classifyIncoming(last: number | null, seq: number): Incoming {
  const expected = last === null ? 0 : last + 1;
  if (seq === expected) return 'next';
  return seq < expected ? 'duplicate' : 'gap';
}
