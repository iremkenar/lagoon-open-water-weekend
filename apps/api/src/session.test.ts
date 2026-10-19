import { describe, expect, it } from 'vitest';
import { resolveSession } from './session';
import { createTokenService } from './tokens';

const tokens = createTokenService({
  secret: 'fake-test-secret-fake-test-secret',
  now: () => new Date(),
});

function request(headers: Record<string, string>) {
  return { headers };
}

describe('resolveSession', () => {
  it('reads the session from the access cookie', async () => {
    const access = await tokens.issueAccess({ login: 'test-marshal', role: 'marshal' });
    const session = await resolveSession(request({ cookie: `lagoon_access=${access}` }), {
      tokens,
    });
    expect(session).toEqual({ login: 'test-marshal', role: 'marshal' });
  });

  it('has no session without a cookie or a header', async () => {
    expect(await resolveSession(request({}), { tokens })).toBeNull();
  });

  it('has no session from a bad cookie', async () => {
    const session = await resolveSession(request({ cookie: 'lagoon_access=garbage' }), { tokens });
    expect(session).toBeNull();
  });

  it('has no session from a cookie when sessions are not configured', async () => {
    const access = await tokens.issueAccess({ login: 'test-marshal', role: 'marshal' });
    expect(await resolveSession(request({ cookie: `lagoon_access=${access}` }), {})).toBeNull();
  });

  it('reads the access cookie whatever an authorization header says', async () => {
    const access = await tokens.issueAccess({ login: 'test-marshal', role: 'marshal' });
    const session = await resolveSession(
      request({ authorization: 'Basic abc', cookie: `lagoon_access=${access}` }),
      { tokens },
    );
    expect(session).toEqual({ login: 'test-marshal', role: 'marshal' });
  });

  it('has no session from an authorization header alone', async () => {
    expect(await resolveSession(request({ authorization: 'Basic abc' }), { tokens })).toBeNull();
    expect(await resolveSession(request({ authorization: '' }), { tokens })).toBeNull();
  });
});
