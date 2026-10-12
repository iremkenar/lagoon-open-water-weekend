export type ImageSite = 'Unsplash' | 'Pexels';

export type ImageUsage =
  | 'home'
  | 'footer'
  | 'courses'
  | 'schedule'
  | 'startLists'
  | 'results'
  | 'photoCredits'
  | 'course1500m'
  | 'course3km'
  | 'course6km'
  | 'courseRelay'
  | 'courseKids'
  | 'mapBackdrop';

export interface FocalPoint {
  x: number;
  y: number;
}

export interface SubjectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PhotoImage {
  id: string;
  author: string;
  site: ImageSite;
  sourceUrl: string;
  width: number;
  height: number;
  focal: FocalPoint;
  subject?: SubjectBox;
  mirrored?: boolean;
  usage: ImageUsage;
}

export const images: readonly PhotoImage[] = [
  {
    id: 'home',
    author: 'Artem Bryzgalov',
    site: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/c9XeS3QGhJg',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    usage: 'home',
  },
  {
    id: 'footer',
    author: 'Mikhail Nilov',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/8322905/',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    usage: 'footer',
  },
  {
    id: 'courses',
    author: 'Hilmi Can Taskiran',
    site: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/5wjD_FBEyH8',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    usage: 'courses',
  },
  {
    id: 'schedule',
    author: 'Sara Rostenne',
    site: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/oCJcpLj-kNY',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    usage: 'schedule',
  },
  {
    id: 'start-lists',
    author: 'diverzant',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/38626502/',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    usage: 'startLists',
  },
  {
    id: 'results',
    author: 'roodzn',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/17324639/',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 45 },
    usage: 'results',
  },
  {
    id: 'photo-credits',
    author: 'Dudu Karaca',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/37426500/',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    usage: 'photoCredits',
  },
  {
    id: 'course-1500m',
    author: 'mahmutyilmaz',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/35175522/',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    subject: { x: 0.526, y: 0.417, width: 0.198, height: 0.194 },
    mirrored: true,
    usage: 'course1500m',
  },
  {
    id: 'course-3km',
    author: 'Celio Junior',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/38223492/',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    subject: { x: 0.49, y: 0.278, width: 0.333, height: 0.458 },
    usage: 'course3km',
  },
  {
    id: 'course-6km',
    author: 'Kelly',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/34088070/',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    subject: { x: 0.43, y: 0.28, width: 0.29, height: 0.61 },
    usage: 'course6km',
  },
  {
    id: 'course-relay',
    author: 'ozanyavuzphoto',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/29280139/',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 50 },
    usage: 'courseRelay',
  },
  {
    id: 'course-kids',
    author: 'Andrey Dastan',
    site: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/Z_L5j6Ol-tg',
    width: 1920,
    height: 720,
    focal: { x: 50, y: 45 },
    usage: 'courseKids',
  },
  {
    id: 'map-backdrop',
    author: 'Mikhail Nilov',
    site: 'Pexels',
    sourceUrl: 'https://www.pexels.com/photo/8322905/',
    width: 1600,
    height: 1066,
    focal: { x: 50, y: 50 },
    usage: 'mapBackdrop',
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

export const bannerPages = [
  'home',
  'courses',
  'schedule',
  'startLists',
  'results',
  'photoCredits',
  'course1500m',
  'course3km',
  'course6km',
  'courseRelay',
  'courseKids',
] as const satisfies readonly ImageUsage[];

export type BannerPage = (typeof bannerPages)[number];

export const footerImageId = 'footer';
export const mapBackdropImageId = 'map-backdrop';

export function pageImageId(page: BannerPage): string {
  const image = images.find((candidate) => candidate.usage === page);
  if (!image) throw new RangeError(`No image for the page "${page}"`);
  return image.id;
}

const courseUsage: Record<string, BannerPage> = {
  '1500m': 'course1500m',
  '3km': 'course3km',
  '6km': 'course6km',
  relay: 'courseRelay',
  kids: 'courseKids',
};

export function courseImageId(courseId: string): string | null {
  return Object.hasOwn(courseUsage, courseId)
    ? pageImageId(courseUsage[courseId] as BannerPage)
    : null;
}
