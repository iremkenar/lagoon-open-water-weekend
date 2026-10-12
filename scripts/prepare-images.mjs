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
const maxWidth = 1920;
const quality = 62;

const images = [
  { id: 'hero-a', file: 'artem-bryzgalov-c9XeS3QGhJg-unsplash.jpg' },
  { id: 'hero-b', file: 'pexels-mikhail-nilov-8322905.jpg' },
  { id: 'footer', file: 'pexels-kelly-34088070.jpg' },
  { id: 'course-kids', file: 'andrey-dastan-Z_L5j6Ol-tg-unsplash.jpg' },
  { id: 'course-6km', file: 'pexels-roodzn-17324639.jpg' },
  { id: 'course-1500m', file: 'pexels-mahmutyilmaz-35175522.jpg' },
  {
    id: 'course-3km',
    file: 'pexels-celio-junior-106557696-38223492.jpg',
    crop: { left: 0, top: 930, width: 1280, height: 720 },
  },
  { id: 'course-relay', file: 'pexels-ozanyavuzphoto-29280139.jpg' },
];

mkdirSync(outputDir, { recursive: true });

for (const { id, file, crop } of images) {
  const input = readFileSync(join(sourceDir, file));
  let pipeline = sharp(input).rotate();
  if (crop) pipeline = pipeline.extract(crop);
  const target = join(outputDir, `${id}.webp`);
  const info = await pipeline
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality })
    .toFile(target);
  process.stdout.write(
    `${id}.webp ${info.width}x${info.height} ${Math.round(statSync(target).size / 1024)} KB\n`,
  );
}
