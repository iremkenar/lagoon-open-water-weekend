import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  bannerPages,
  courseImageId,
  footerImageId,
  images,
  imageUrl,
  mapBackdropImageId,
  pageImageId,
} from './images';

const imageDir = join(import.meta.dirname, '..', '..', 'public', 'images');
const files = readdirSync(imageDir);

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
      const host = image.site === 'Unsplash' ? 'unsplash.com' : 'www.pexels.com';
      expect(new URL(image.sourceUrl).hostname, image.id).toBe(host);
      expect(new URL(image.sourceUrl).protocol).toBe('https:');
    }
  });

  it('gives every image a size and the place where it is used', () => {
    for (const image of images) {
      expect(image.width).toBeGreaterThan(0);
      expect(image.height).toBeGreaterThan(0);
      expect(image.usage.trim()).not.toBe('');
    }
  });

  it('gives every image a focal point, as percentages, used as its object position', () => {
    for (const image of images) {
      expect(image.focal.x, image.id).toBeGreaterThanOrEqual(0);
      expect(image.focal.x, image.id).toBeLessThanOrEqual(100);
      expect(image.focal.y, image.id).toBeGreaterThanOrEqual(0);
      expect(image.focal.y, image.id).toBeLessThanOrEqual(100);
    }
  });

  it('has a file for every entry and an entry for every file', () => {
    expect([...files].sort()).toEqual(images.map((i) => `${i.id}.webp`).sort());
  });

  it('commits only WebP copies, never an original: banners at 1920 px wide, the map backdrop at 1600 px', () => {
    for (const file of files) expect(file).toMatch(/\.webp$/);
    for (const image of images.filter((i) => i.id !== mapBackdropImageId)) {
      expect(image.width, image.id).toBe(1920);
      expect(image.width / image.height, image.id).toBeGreaterThan(2);
    }
    const backdrop = images.find((i) => i.id === mapBackdropImageId);
    expect(backdrop?.width).toBe(1600);
    expect(backdrop?.width).toBeLessThanOrEqual(1600);
  });

  it('records the real size of each file', () => {
    for (const image of images) {
      const bytes = readFileSync(join(imageDir, `${image.id}.webp`));
      expect(bytes.readUInt16LE(26) & 0x3fff, image.id).toBe(image.width);
      expect(bytes.readUInt16LE(28) & 0x3fff, image.id).toBe(image.height);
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
  it('gives every banner page its own image, and the footer and the map backdrop their own files', () => {
    const ids = [...bannerPages.map(pageImageId), footerImageId, mapBackdropImageId];
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids)
      expect(
        images.some((i) => i.id === id),
        id,
      ).toBe(true);
  });

  it('uses every image in the manifest', () => {
    const used = new Set([...bannerPages.map(pageImageId), footerImageId, mapBackdropImageId]);
    expect([...used].sort()).toEqual(images.map((i) => i.id).sort());
  });

  it('gives every image used on a page a focal point', () => {
    for (const page of bannerPages) {
      const image = images.find((i) => i.id === pageImageId(page));
      expect(image?.focal, page).toBeDefined();
    }
    expect(images.find((i) => i.id === footerImageId)?.focal).toBeDefined();
  });

  it('credits the map backdrop to the same photographer and source as the footer photo', () => {
    const footer = images.find((i) => i.id === footerImageId);
    const backdrop = images.find((i) => i.id === mapBackdropImageId);
    expect(backdrop?.author).toBe(footer?.author);
    expect(backdrop?.sourceUrl).toBe(footer?.sourceUrl);
    expect(backdrop?.site).toBe(footer?.site);
    expect(backdrop?.usage).toBe('mapBackdrop');
  });

  it('gives each course page its own image', () => {
    expect(courseImageId('1500m')).toBe(pageImageId('course1500m'));
    expect(courseImageId('3km')).toBe(pageImageId('course3km'));
    expect(courseImageId('6km')).toBe(pageImageId('course6km'));
    expect(courseImageId('relay')).toBe(pageImageId('courseRelay'));
    expect(courseImageId('kids')).toBe(pageImageId('courseKids'));
  });

  it('gives an unknown course no image', () => {
    expect(courseImageId('nope')).toBeNull();
    expect(courseImageId('')).toBeNull();
    expect(courseImageId('__proto__')).toBeNull();
  });
});

describe('the subject of a photo', () => {
  const withSubject = images.filter((image) => image.subject !== undefined);

  it('is set for the swimmer photos on the 1.5 km, 3 km and 6 km pages', () => {
    expect(withSubject.map((image) => image.id).sort()).toEqual(
      expect.arrayContaining(['course-1500m', 'course-3km', 'course-6km']),
    );
  });

  it('marks the 1.5 km photo as mirrored and no other', () => {
    expect(images.filter((image) => image.mirrored).map((image) => image.id)).toEqual([
      'course-1500m',
    ]);
  });
});
