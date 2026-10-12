export type ImageSite = 'Unsplash' | 'Pexels';

export type ImageUsage =
  | 'homeHero'
  | 'homeHeroVariant'
  | 'footer'
  | 'course1500m'
  | 'course3km'
  | 'course6km'
  | 'courseRelay'
  | 'courseKids';

export interface PhotoImage {
  id: string;
  author: string;
  site: ImageSite;
  sourceUrl: string;
  width: number;
  height: number;
  usage: ImageUsage;
}

export const images: readonly PhotoImage[] = [
  {
    id: 'hero-a',
    author: 'Artem Bryzgalov',
    site: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/c9XeS3QGhJg',
    width: 1920,
    height: 1280,
    usage: 'homeHero',
  },
  {
    id: 'hero-b',
    author: 'Mikhail Nilov',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/8322905/',
    width: 1920,
    height: 1279,
    usage: 'homeHeroVariant',
  },
  {
    id: 'footer',
    author: 'Kelly',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/34088070/',
    width: 1920,
    height: 1080,
    usage: 'footer',
  },
  {
    id: 'course-1500m',
    author: 'mahmutyilmaz',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/35175522/',
    width: 1920,
    height: 1281,
    usage: 'course1500m',
  },
  {
    id: 'course-3km',
    author: 'Celio Junior',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/38223492/',
    width: 1280,
    height: 720,
    usage: 'course3km',
  },
  {
    id: 'course-6km',
    author: 'roodzn',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/17324639/',
    width: 1920,
    height: 1503,
    usage: 'course6km',
  },
  {
    id: 'course-relay',
    author: 'ozanyavuzphoto',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/29280139/',
    width: 1920,
    height: 1080,
    usage: 'courseRelay',
  },
  {
    id: 'course-kids',
    author: 'Andrey Dastan',
    site: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/Z_L5j6Ol-tg',
    width: 1920,
    height: 1280,
    usage: 'courseKids',
  },
];

export function imageUrl(image: Pick<PhotoImage, 'id'>): string {
  return `/images/${image.id}.webp`;
}

export function imageById(id: string): PhotoImage {
  const image = images.find((candidate) => candidate.id === id);
  if (!image) throw new RangeError(`Unknown image "${id}"`);
  return image;
}

export function heroImageId(choice: string | undefined): 'hero-a' | 'hero-b' {
  return choice === 'b' ? 'hero-b' : 'hero-a';
}

const courseImages: Record<string, string> = {
  '1500m': 'course-1500m',
  '3km': 'course-3km',
  '6km': 'course-6km',
  relay: 'course-relay',
  kids: 'course-kids',
};

export function courseImageId(courseId: string): string | null {
  return Object.hasOwn(courseImages, courseId) ? (courseImages[courseId] ?? null) : null;
}
