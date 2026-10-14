import { demoPath } from '@lagoon/router/live';

export const defaultLiveOrigin = 'http://localhost:4000';

export function liveOriginFrom(env: Record<string, string | undefined>): string {
  const value = env['LIVE_URL'];
  return value === undefined || value === '' ? defaultLiveOrigin : value;
}

export interface ResumePoint {
  runId: string;
  after: number;
}

export function liveSocketUrl(
  origin: string,
  pageProtocol: string,
  resume: ResumePoint | null,
): string {
  const url = new URL(demoPath, origin);
  url.protocol = pageProtocol === 'https:' || url.protocol === 'https:' ? 'wss:' : 'ws:';
  if (resume !== null) {
    url.searchParams.set('run', resume.runId);
    url.searchParams.set('after', String(resume.after));
  }
  return url.toString();
}
