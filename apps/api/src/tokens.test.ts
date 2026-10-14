import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import {
  accessLifetimeSeconds,
  createTokenService,
  refreshLifetimeSeconds,
  type TokenService,
} from './tokens';

const secret = 'fake-test-secret-fake-test-secret';
const organizer = { login: 'test-organizer', role: 'organizer' } as const;
const start = new Date('2027-05-29T08:00:00Z').getTime();

function serviceAt(offsetSeconds: { value: number }, key = secret): TokenService {
  return createTokenService({
    secret: key,
    now: () => new Date(start + offsetSeconds.value * 1000),
  });
}

describe('token lifetimes', () => {
  it('lasts 10 minutes for an access token and 7 days for a refresh token', () => {
    expect(accessLifetimeSeconds).toBe(600);
    expect(refreshLifetimeSeconds).toBe(7 * 24 * 60 * 60);
  });
});

describe('access tokens', () => {
  it('carries the login and role', async () => {
    const tokens = serviceAt({ value: 0 });
    expect(await tokens.verifyAccess(await tokens.issueAccess(organizer))).toEqual(organizer);
  });

  it('is accepted just before 10 minutes and refused after', async () => {
    const clock = { value: 0 };
    const tokens = serviceAt(clock);
    const token = await tokens.issueAccess(organizer);
    clock.value = accessLifetimeSeconds - 1;
    expect(await tokens.verifyAccess(token)).toEqual(organizer);
    clock.value = accessLifetimeSeconds + 1;
    expect(await tokens.verifyAccess(token)).toBeNull();
  });

  it('is refused when signed with another secret', async () => {
    const token = await serviceAt({ value: 0 }, 'other-fake-secret-other-fake-secret').issueAccess(
      organizer,
    );
    expect(await serviceAt({ value: 0 }).verifyAccess(token)).toBeNull();
  });

  it('is refused when it is a refresh token', async () => {
    const tokens = serviceAt({ value: 0 });
    expect(await tokens.verifyAccess(await tokens.issueRefresh(organizer))).toBeNull();
  });

  it('is refused when signed with another algorithm', async () => {
    const forged = await new SignJWT({ role: 'organizer', use: 'access' })
      .setProtectedHeader({ alg: 'HS512' })
      .setSubject('test-organizer')
      .setIssuer('lagoon-api')
      .setIssuedAt(Math.floor(start / 1000))
      .setExpirationTime(Math.floor(start / 1000) + 600)
      .sign(new TextEncoder().encode(secret));
    expect(await serviceAt({ value: 0 }).verifyAccess(forged)).toBeNull();
  });

  it('is refused when the role is not a known role', async () => {
    const forged = await new SignJWT({ role: 'admin', use: 'access' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('test-organizer')
      .setIssuer('lagoon-api')
      .setIssuedAt(Math.floor(start / 1000))
      .setExpirationTime(Math.floor(start / 1000) + 600)
      .sign(new TextEncoder().encode(secret));
    expect(await serviceAt({ value: 0 }).verifyAccess(forged)).toBeNull();
  });

  it('is refused when it is not a token at all', async () => {
    const tokens = serviceAt({ value: 0 });
    expect(await tokens.verifyAccess('')).toBeNull();
    expect(await tokens.verifyAccess('not.a.token')).toBeNull();
  });
});

describe('refresh tokens', () => {
  it('rotates into a new pair that carries the same session', async () => {
    const tokens = serviceAt({ value: 0 });
    const rotated = await tokens.rotate(await tokens.issueRefresh(organizer));
    expect(rotated?.session).toEqual(organizer);
    expect(await tokens.verifyAccess(rotated?.access ?? '')).toEqual(organizer);
    expect(await tokens.rotate(rotated?.refresh ?? '')).not.toBeNull();
  });

  it('can be used once only', async () => {
    const tokens = serviceAt({ value: 0 });
    const refresh = await tokens.issueRefresh(organizer);
    expect(await tokens.rotate(refresh)).not.toBeNull();
    expect(await tokens.rotate(refresh)).toBeNull();
  });

  it('is accepted just before 7 days and refused after', async () => {
    const clock = { value: 0 };
    const tokens = serviceAt(clock);
    const early = await tokens.issueRefresh(organizer);
    const late = await tokens.issueRefresh(organizer);
    clock.value = refreshLifetimeSeconds - 1;
    expect(await tokens.rotate(early)).not.toBeNull();
    clock.value = refreshLifetimeSeconds + 1;
    expect(await tokens.rotate(late)).toBeNull();
  });

  it('is refused when it is an access token', async () => {
    const tokens = serviceAt({ value: 0 });
    expect(await tokens.rotate(await tokens.issueAccess(organizer))).toBeNull();
  });

  it('is refused after it was revoked', async () => {
    const tokens = serviceAt({ value: 0 });
    const refresh = await tokens.issueRefresh(organizer);
    await tokens.revoke(refresh);
    expect(await tokens.rotate(refresh)).toBeNull();
  });

  it('ignores a revoke of something that is not a token', async () => {
    await expect(serviceAt({ value: 0 }).revoke('garbage')).resolves.toBeUndefined();
  });
});
