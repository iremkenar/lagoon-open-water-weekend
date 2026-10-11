import { themeNames, type ThemeName } from './tokens/tokens';

export const themeChoices = ['system', ...themeNames] as const;
export type ThemeChoice = (typeof themeChoices)[number];

export const themeCookie = {
  name: 'lagoon-theme',
  maxAgeSeconds: 60 * 60 * 24 * 365,
} as const;

export function parseThemeCookie(value: string | null | undefined): ThemeName | null {
  return themeNames.find((name) => name === value) ?? null;
}

export function themeCookieString(choice: ThemeChoice, options: { secure: boolean }): string {
  const attributes =
    choice === 'system'
      ? `${themeCookie.name}=; Path=/; Max-Age=0; SameSite=Lax`
      : `${themeCookie.name}=${choice}; Path=/; Max-Age=${themeCookie.maxAgeSeconds}; SameSite=Lax`;
  return options.secure ? `${attributes}; Secure` : attributes;
}
