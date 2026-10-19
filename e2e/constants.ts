export const eventClock = '2027-05-30T09:30:00+03:00';
export const earlyClock = '2027-05-20T12:00:00+03:00';

export const ports = {
  web: 3200,
  cms: 3201,
  api: 3202,
  webWithoutApi: 3203,
  earlyApi: 3204,
  webEarly: 3205,
  editorApi: 3206,
  fakeProvider: 3207,
  apiOnDemand: 3299,
} as const;

export const fakeJwtSecret = 'fake-e2e-secret-fake-e2e-secret-000';
export const fakeAuthSecret = 'fake-e2e-auth-secret-fake-e2e-auth-000';
export const fakeOAuth = {
  clientId: 'e2e-client-id',
  clientSecret: 'e2e-client-secret',
  organizer: 'e2e-organizer',
  visitor: 'e2e-visitor',
} as const;
