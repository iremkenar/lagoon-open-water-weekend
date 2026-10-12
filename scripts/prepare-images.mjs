import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import sharp from 'sharp';

const sourceDir = process.argv[2];
if (!sourceDir) {
  process.stderr.write(
    'usage: node scripts/prepare-images.mjs <folder with the original photos>\n',
  );
  process.exit(1);
}

const outputDir = resolve(import.meta.dirname, '..', 'apps', 'web', 'public', 'images');
const outputWidth = 1920;
const outputHeight = 720;
const heroLimit = 250 * 1024;
const otherLimit = 150 * 1024;
const backdropLimit = 140 * 1024;

const images = [
  { id: 'home', file: 'artem-bryzgalov-c9XeS3QGhJg-unsplash.jpg', crop: [0, 320, 1920, 720] },
  { id: 'footer', file: 'pexels-mikhail-nilov-8322905.jpg', crop: [0, 280, 1920, 720] },
  { id: 'courses', file: 'hilmi-can-taskiran-5wjD_FBEyH8-unsplash.jpg', crop: [0, 432, 1920, 720] },
  { id: 'schedule', file: 'sara-rostenne-oCJcpLj-kNY-unsplash.jpg', crop: [0, 720, 2400, 900] },
  { id: 'start-lists', file: 'pexels-diverzant-38626502.jpg', crop: [0, 318, 1920, 720] },
  { id: 'results', file: 'pexels-roodzn-17324639.jpg', crop: [0, 316, 1920, 720] },
  {
    id: 'photo-credits',
    file: 'pexels-dudu-karaca-277045019-37426500.jpg',
    crop: [0, 1408, 1920, 720],
  },
  {
    id: 'course-1500m',
    file: 'pexels-mahmutyilmaz-35175522.jpg',
    mirror: true,
    crop: [472, 450, 1228, 461],
  },
  {
    id: 'course-3km',
    file: 'pexels-celio-junior-106557696-38223492.jpg',
    crop: [43, 1236, 900, 338],
  },
  { id: 'course-6km', file: 'pexels-kelly-34088070.jpg', crop: [0, 180, 1920, 720] },
  { id: 'course-relay', file: 'pexels-ozanyavuzphoto-29280139.jpg', crop: [0, 250, 1920, 720] },
  {
    id: 'map-backdrop',
    file: 'pexels-mikhail-nilov-8322905.jpg',
    crop: [0, 0, 1920, 1279],
    size: [1600, 1066],
  },
  { id: 'course-kids', file: 'andrey-dastan-Z_L5j6Ol-tg-unsplash.jpg', crop: [0, 330, 1920, 720] },
];

mkdirSync(outputDir, { recursive: true });

let failed = false;
for (const { id, file, crop, mirror, size } of images) {
  const [targetWidth, targetHeight] = size ?? [outputWidth, outputHeight];
  const original = readFileSync(join(sourceDir, file));
  const input = mirror ? await sharp(original).rotate().flop().toBuffer() : original;
  const [left, top, width, height] = crop;
  const limit = id === 'home' ? heroLimit : id === 'map-backdrop' ? backdropLimit : otherLimit;
  const target = join(outputDir, `${id}.webp`);
  let quality = 70;
  for (; quality >= 40; quality -= 4) {
    await sharp(input)
      .rotate()
      .extract({ left, top, width, height })
      .resize({ width: targetWidth, height: targetHeight, fit: 'fill' })
      .webp({ quality })
      .toFile(target);
    if (statSync(target).size <= limit) break;
  }
  const kilobytes = Math.round(statSync(target).size / 1024);
  const within = statSync(target).size <= limit;
  failed ||= !within;
  process.stdout.write(
    `${id}.webp ${targetWidth}x${targetHeight} ${kilobytes} KB quality ${quality}${within ? '' : ' OVER THE LIMIT'}\n`,
  );
}
if (failed) process.exit(1);
