import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { courseImageId, heroImageId, images, imageUrl } from './images';

const imageDir = join(import.meta.dirname, '..', '..', 'public', 'images');
const files = readdirSync(imageDir);
const weight = (file: string) => statSync(join(imageDir, file)).size;

function chunksOf(file: string): string[] {
  const bytes = readFileSync(join(imageDir, file));
  expect(bytes.toString('latin1', 0, 4)).toBe('RIFF');
  expect(bytes.toString('latin1', 8, 12)).toBe('WEBP');
  const names: string[] = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    names.push(bytes.toString('latin1', offset, offset + 4));
    offset += 8 + bytes.readUInt32LE(offset + 4) + (bytes.readUInt32LE(offset + 4) % 2);
  }
  return names;
}

describe('the image manifest', () => {
  it('lists each image once, with an id that matches its file', () => {
    expect(new Set(images.map((i) => i.id)).size).toBe(images.length);
    for (const image of images) expect(imageUrl(image)).toBe(`/images/${image.id}.webp`);
  });

  it('names the photographer, the site and the source address of every image', () => {
    for (const image of images) {
      expect(image.author.trim(), image.id).not.toBe('');
      expect(['Unsplash', 'Pexels']).toContain(image.site);
      const host = image.site === 'Unsplash' ? 'unsplash.com' : 'pexels.com';
      expect(new URL(image.sourceUrl).hostname, image.id).toBe(
        `${image.site === 'Unsplash' ? '' : 'www.'}${host}`,
      );
      expect(new URL(image.sourceUrl).protocol).toBe('https:');
    }
  });

  it('gives every image a size and a place where it is used', () => {
    for (const image of images) {
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
      expect(image.usage.trim()).not.toBe('');
    }
  });

  it('has a file for every entry and an entry for every file', () => {
    expect(files.sort()).toEqual(images.map((i) => `${i.id}.webp`).sort());
  });

  it('commits only resized copies in a modern format, never an original', () => {
    for (const file of files) expect(file).toMatch(/\.webp$/);
    for (const image of images) expect(image.width).toBeLessThanOrEqual(1920);
  });

  it('records the real width of each file', () => {
    for (const image of images) {
      const bytes = readFileSync(join(imageDir, `${image.id}.webp`));
      expect(bytes.readUInt16LE(26) & 0x3fff, image.id).toBe(image.width);
      expect(bytes.readUInt16LE(28) & 0x3fff, image.id).toBe(image.height);
    }
  });

  it('weighs 2 MB or less in total', () => {
    expect(files.reduce((sum, file) => sum + weight(file), 0)).toBeLessThanOrEqual(2 * 1024 * 1024);
  });

  it('keeps each hero image at about 250 KB or less', () => {
    for (const id of ['hero-a', 'hero-b']) {
      expect(weight(`${id}.webp`), id).toBeLessThanOrEqual(250 * 1024);
    }
  });

  it('carries no EXIF, XMP, ICC or other metadata chunk', () => {
    for (const file of files) {
      for (const chunk of chunksOf(file)) {
        expect(['EXIF', 'XMP ', 'ICCP'], `${file} has a ${chunk} chunk`).not.toContain(chunk);
        expect(['VP8 ', 'VP8L', 'VP8X', 'ALPH'], `${file} has a ${chunk} chunk`).toContain(chunk);
      }
    }
  });
});

describe('where the images are used', () => {
  it('shows the first hero image by default and the variant when asked', () => {
    expect(heroImageId(undefined)).toBe('hero-a');
    expect(heroImageId('a')).toBe('hero-a');
    expect(heroImageId('b')).toBe('hero-b');
  });

  it.each(['', 'c', 'B', '../x', 'hero-a'])('ignores the unknown hero choice "%s"', (value) => {
    expect(heroImageId(value)).toBe('hero-a');
  });

  it('gives each course page its own image', () => {
    expect(courseImageId('1500m')).toBe('course-1500m');
    expect(courseImageId('3km')).toBe('course-3km');
    expect(courseImageId('6km')).toBe('course-6km');
    expect(courseImageId('relay')).toBe('course-relay');
    expect(courseImageId('kids')).toBe('course-kids');
  });

  it('gives an unknown course no image', () => {
    expect(courseImageId('nope')).toBeNull();
    expect(courseImageId('')).toBeNull();
  });

  it('never points at an image that is not in the manifest', () => {
    const known = new Set(images.map((i) => i.id));
    for (const id of ['1500m', '3km', '6km', 'relay', 'kids']) {
      expect(known.has(courseImageId(id) ?? '')).toBe(true);
    }
  });
});
