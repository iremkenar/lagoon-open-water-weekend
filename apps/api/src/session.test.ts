import { describe, expect, it } from 'vitest';
import { resolveSession } from './session';
import { createTokenService } from './tokens';

const tokens = createTokenService({
  secret: 'fake-test-secret-fake-test-secret',
  now: () => new Date(),
});
const operatorToken = 'fake-operator-token';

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
    expect(await resolveSession(request({}), { tokens, operatorToken })).toBeNull();
  });

  it('has no session from a bad cookie', async () => {
    const session = await resolveSession(request({ cookie: 'lagoon_access=garbage' }), { tokens });
    expect(session).toBeNull();
  });

  it('has no session from a cookie when sessions are not configured', async () => {
    const access = await tokens.issueAccess({ login: 'test-marshal', role: 'marshal' });
    expect(await resolveSession(request({ cookie: `lagoon_access=${access}` }), {})).toBeNull();
  });

  it('maps the operator token in a bearer header to the organizer role', async () => {
    const session = await resolveSession(request({ authorization: `Bearer ${operatorToken}` }), {
      tokens,
      operatorToken,
    });
    expect(session).toEqual({ login: 'operator-token', role: 'organizer' });
  });

  it('refuses a wrong bearer token, even next to a valid cookie', async () => {
    const access = await tokens.issueAccess({ login: 'test-marshal', role: 'marshal' });
    const session = await resolveSession(
      request({ authorization: 'Bearer wrong', cookie: `lagoon_access=${access}` }),
      { tokens, operatorToken },
    );
    expect(session).toBeNull();
  });

  it('refuses every bearer token when no operator token is configured', async () => {
    expect(
      await resolveSession(request({ authorization: `Bearer ${operatorToken}` }), { tokens }),
    ).toBeNull();
    expect(await resolveSession(request({ authorization: 'Bearer ' }), { tokens })).toBeNull();
  });

  it('never takes the operator token from a cookie', async () => {
    const cookies = `lagoon_access=${operatorToken}; operator_token=${operatorToken}`;
    expect(
      await resolveSession(request({ cookie: cookies }), { tokens, operatorToken }),
    ).toBeNull();
  });
});
