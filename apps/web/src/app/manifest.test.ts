import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from './manifest';

const publicDirectory = resolve(__dirname, '../../public');

describe('web app manifest', () => {
  const result = manifest();

  it('starts in the default locale and runs as a standalone app', () => {
    expect(result.start_url).toBe('/en');
    expect(result.id).toBe('/en');
    expect(result.scope).toBe('/');
    expect(result.display).toBe('standalone');
  });

  it('names the app and sets theme colours', () => {
    expect(result.name).toBe('Lagoon Open Water Weekend');
    expect(result.short_name).toBe('Lagoon');
    expect(result.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(result.background_color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('lists a 192 and a 512 pixel icon that exist in public', () => {
    const icons = result.icons ?? [];
    expect(icons.map((icon) => icon.sizes).sort()).toEqual(['192x192', '512x512']);
    for (const icon of icons) {
      expect(icon.type).toBe('image/png');
      expect(existsSync(resolve(publicDirectory, icon.src.replace(/^\//, '')))).toBe(true);
    }
  });
});
