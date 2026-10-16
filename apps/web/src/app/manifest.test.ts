import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from './manifest';

const publicDirectory = resolve(__dirname, '../../public');

describe('web app manifest', () => {
  const result = manifest();

  it('lists a 192 and a 512 pixel icon that exist in public', () => {
    const icons = result.icons ?? [];
    expect(icons.map((icon) => icon.sizes).sort()).toEqual(['192x192', '512x512']);
    for (const icon of icons) {
      expect(icon.type).toBe('image/png');
      expect(existsSync(resolve(publicDirectory, icon.src.replace(/^\//, '')))).toBe(true);
    }
  });
});
