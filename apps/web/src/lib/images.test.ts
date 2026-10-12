import { readdirSync, readFileSync, statSync } from 'node:fs';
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
const appDir = join(import.meta.dirname, '..', 'app');
const files = readdirSync(imageDir);
const weight = (file: string) => statSync(join(imageDir, file)).size;
const weightOf = (id: string) => weight(`${id}.webp`);
const kilobytes = (n: number) => n * 1024;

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

function pageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? pageFiles(join(dir, entry.name))
      : entry.name === 'page.tsx'
        ? [join(dir, entry.name)]
        : [],
  );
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

describe('the weight budgets', () => {
  it('keeps the whole set at 3 MB or less', () => {
    expect(files.reduce((sum, file) => sum + weight(file), 0)).toBeLessThanOrEqual(3 * 1024 * 1024);
  });

  it('keeps the home hero at 250 KB or less, the map backdrop at 140 KB or less and every other file at 150 KB or less', () => {
    for (const image of images) {
      const limit =
        image.id === pageImageId('home') ? 250 : image.id === mapBackdropImageId ? 140 : 150;
      expect(weightOf(image.id), image.id).toBeLessThanOrEqual(kilobytes(limit));
    }
  });

  it.each(bannerPages)(
    'keeps the banner and the footer image of %s together at 400 KB or less',
    (page) => {
      const total = weightOf(pageImageId(page)) + weightOf(footerImageId);
      expect(total).toBeLessThanOrEqual(kilobytes(400));
    },
  );

  it.each(['course1500m', 'course3km', 'course6km', 'courseRelay', 'courseKids'] as const)(
    'keeps the banner, the footer image and the map backdrop of %s together at 540 KB or less',
    (page) => {
      const total =
        weightOf(pageImageId(page)) + weightOf(footerImageId) + weightOf(mapBackdropImageId);
      expect(total).toBeLessThanOrEqual(kilobytes(540));
    },
  );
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

  it('puts a photo in the banner of every page that has a banner', () => {
    const withBanner = pageFiles(appDir).filter((file) =>
      readFileSync(file, 'utf8').includes('<Hero'),
    );
    expect(withBanner.length).toBeGreaterThanOrEqual(7);
    for (const file of withBanner) {
      expect(readFileSync(file, 'utf8'), file).toContain('background=');
    }
  });

  it('has no banner on the error and not-found pages', () => {
    const others = readdirSync(appDir, { recursive: true, encoding: 'utf8' })
      .filter((name) => /(error|not-found)\.tsx$/.test(name))
      .map((name) => readFileSync(join(appDir, name), 'utf8'));
    for (const source of others) expect(source).not.toContain('background=');
  });
});

describe('the subject of a photo', () => {
  const withSubject = images.filter((image) => image.subject !== undefined);

  it('is set for the swimmer photos on the 1.5 km, 3 km and 6 km pages', () => {
    expect(withSubject.map((image) => image.id).sort()).toEqual(
      expect.arrayContaining(['course-1500m', 'course-3km', 'course-6km']),
    );
  });

  it('is a box inside the image, as fractions of its width and height', () => {
    for (const { id, subject } of withSubject) {
      expect(subject?.x, id).toBeGreaterThanOrEqual(0);
      expect(subject?.y, id).toBeGreaterThanOrEqual(0);
      expect(subject?.width, id).toBeGreaterThan(0);
      expect(subject?.height, id).toBeGreaterThan(0);
      expect((subject?.x ?? 0) + (subject?.width ?? 0), id).toBeLessThanOrEqual(1);
      expect((subject?.y ?? 0) + (subject?.height ?? 0), id).toBeLessThanOrEqual(1);
    }
  });

  it('has its centre at 55 to 75 percent of the width and 35 to 65 percent of the height', () => {
    for (const { id, subject } of withSubject) {
      const centreX = (subject?.x ?? 0) + (subject?.width ?? 0) / 2;
      const centreY = (subject?.y ?? 0) + (subject?.height ?? 0) / 2;
      expect(centreX, `${id} horizontal centre`).toBeGreaterThanOrEqual(0.55);
      expect(centreX, `${id} horizontal centre`).toBeLessThanOrEqual(0.75);
      expect(centreY, `${id} vertical centre`).toBeGreaterThanOrEqual(0.35);
      expect(centreY, `${id} vertical centre`).toBeLessThanOrEqual(0.65);
    }
  });

  it('marks the 1.5 km photo as mirrored and no other', () => {
    expect(images.filter((image) => image.mirrored).map((image) => image.id)).toEqual([
      'course-1500m',
    ]);
  });
});
