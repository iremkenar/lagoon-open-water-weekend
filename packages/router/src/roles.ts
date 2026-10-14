export const roles = ['organizer', 'timing-operator', 'marshal', 'swimmer'] as const;

export type Role = (typeof roles)[number];

export interface AuthSession {
  login: string;
  role: Role;
}
