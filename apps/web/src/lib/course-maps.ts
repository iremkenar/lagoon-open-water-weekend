import type { RouterInputs } from '@lagoon/router';

export type PointKind = 'start' | 'finish' | 'buoy' | 'checkpoint' | 'feeding' | 'changeover';
export type LineKind = 'swimRoute' | 'safetyLine' | 'shuttle';
export type PointShape = 'square' | 'flag' | 'circle' | 'triangle' | 'diamond' | 'zone';
export type MapRule = 'swimBuoyMandatory';
export type DescriptionKind = 'loop' | 'pointToPoint' | 'relay' | 'nearShore';

export const mapViewBox = { width: 400, height: 240 } as const;

export const mapBackdropFile = '/images/map-backdrop.webp';
export const mapBackdropSize = { width: 1600, height: 1066 } as const;

export function backdropPlacement(backdrop: MapBackdrop): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const width = mapViewBox.width * backdrop.zoom;
  const height = (width * mapBackdropSize.height) / mapBackdropSize.width;
  return {
    x: -(width - mapViewBox.width) * backdrop.x,
    y: -(height - mapViewBox.height) * backdrop.y,
    width,
    height,
  };
}

export const pointShape: Record<PointKind, PointShape> = {
  start: 'square',
  finish: 'flag',
  buoy: 'circle',
  checkpoint: 'triangle',
  feeding: 'diamond',
  changeover: 'zone',
};

export const lineDash: Record<LineKind, string | null> = {
  swimRoute: null,
  safetyLine: '8 6',
  shuttle: '14 5 3 5',
};

export interface MapPoint {
  kind: PointKind;
  x: number;
  y: number;
  dx?: number;
  dy?: number;
}

export interface MapLine {
  kind: LineKind;
  d: string;
}

export interface MapBackdrop {
  x: number;
  y: number;
  zoom: number;
}

export interface CourseMapSpec {
  courseId: RouterInputs['courses']['byId']['courseId'];
  nearShore?: boolean;
  backdrop: MapBackdrop;
  points: readonly MapPoint[];
  lines: readonly MapLine[];
}

export interface LegendEntry {
  id: string;
  kind: PointKind | LineKind;
  number: number | null;
}

export const courseMaps: Readonly<Record<string, CourseMapSpec>> = {
  '1500m': {
    courseId: '1500m',
    backdrop: { x: 0.05, y: 0.6, zoom: 2.6 },
    points: [
      { kind: 'start', x: 200, y: 172, dx: -17, dy: -10 },
      { kind: 'buoy', x: 320, y: 130, dx: 9, dy: -15 },
      { kind: 'buoy', x: 250, y: 60, dx: -12, dy: -7 },
      { kind: 'buoy', x: 120, y: 90, dx: -17, dy: 10 },
      { kind: 'finish', x: 150, y: 172, dx: -17, dy: 10 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M200 172 L320 130 L250 60 L120 90 L150 172' },
      { kind: 'safetyLine', d: 'M80 175 L60 80 L250 28 L360 100 L350 160' },
    ],
  },
  '3km': {
    courseId: '3km',
    backdrop: { x: 0.1, y: 0.53, zoom: 1.8 },
    points: [
      { kind: 'start', x: 140, y: 178, dx: -10, dy: -17 },
      { kind: 'buoy', x: 232, y: 125, dx: -17, dy: -10 },
      { kind: 'buoy', x: 225, y: 45, dx: 12, dy: 7 },
      { kind: 'buoy', x: 110, y: 28, dx: 0, dy: 20 },
      { kind: 'buoy', x: 35, y: 90, dx: 0, dy: -20 },
      { kind: 'finish', x: 95, y: 180, dx: -17, dy: 10 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M140 178 L232 125 L225 45 L110 28 L35 90 L95 180' },
      { kind: 'safetyLine', d: 'M20 186 L10 60 L100 12 L240 18 L268 60 L262 100 L245 152' },
    ],
  },
  '6km': {
    courseId: '6km',
    backdrop: { x: 0, y: 0, zoom: 1 },
    points: [
      { kind: 'start', x: 285, y: 108, dx: 20, dy: 0 },
      { kind: 'checkpoint', x: 225, y: 100, dx: 0, dy: 20 },
      { kind: 'feeding', x: 165, y: 112, dx: 0, dy: 20 },
      { kind: 'checkpoint', x: 110, y: 128, dx: 10, dy: 17 },
      { kind: 'buoy', x: 62, y: 150, dx: 0, dy: 20 },
      { kind: 'finish', x: 28, y: 176, dx: -15, dy: 8 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M285 108 L225 100 L165 112 L110 128 L62 150 L28 176' },
      { kind: 'safetyLine', d: 'M296 86 L225 78 L160 90 L100 106 L45 128 L10 150' },
      { kind: 'shuttle', d: 'M95 178 C 60 90 170 40 266 92' },
    ],
  },
  relay: {
    courseId: 'relay',
    backdrop: { x: 0.45, y: 0.6, zoom: 2.2 },
    points: [
      { kind: 'start', x: 80, y: 160, dx: 17, dy: -10 },
      { kind: 'buoy', x: 38, y: 126, dx: 17, dy: -10 },
      { kind: 'buoy', x: 45, y: 50, dx: 20, dy: 0 },
      { kind: 'buoy', x: 95, y: 90, dx: 0, dy: -20 },
      { kind: 'finish', x: 140, y: 155, dx: 10, dy: 17 },
      { kind: 'changeover', x: 118, y: 181, dx: 0, dy: 20 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M80 160 L38 126 L45 50 L95 90 L140 155' },
      { kind: 'safetyLine', d: 'M62 172 L8 132 L18 36 L112 28 L128 70 L140 125 L176 160' },
    ],
  },
  kids: {
    courseId: 'kids',
    nearShore: true,
    backdrop: { x: 0.22, y: 0.45, zoom: 1.4 },
    points: [
      { kind: 'start', x: 100, y: 178, dx: -10, dy: 17 },
      { kind: 'buoy', x: 170, y: 150, dx: 0, dy: 20 },
      { kind: 'buoy', x: 130, y: 125, dx: -20, dy: 0 },
      { kind: 'finish', x: 60, y: 180, dx: 0, dy: 20 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M100 178 L170 150 L130 125 L60 180' },
      { kind: 'safetyLine', d: 'M40 182 L60 108 L130 95 L200 140 L190 165' },
    ],
  },
};

export function legendEntries(spec: CourseMapSpec): LegendEntry[] {
  return [
    ...spec.points.map((point, index) => ({
      id: `point-${index + 1}`,
      kind: point.kind,
      number: index + 1,
    })),
    ...spec.lines.map((line) => ({ id: `line-${line.kind}`, kind: line.kind, number: null })),
  ];
}

export function mapRules(course: { mandatoryBuoy: boolean }): MapRule[] {
  return course.mandatoryBuoy ? ['swimBuoyMandatory'] : [];
}

export function descriptionKind(
  spec: CourseMapSpec,
  course: { startLocation: { en: string }; finishLocation: { en: string } },
): DescriptionKind {
  if (spec.points.some((point) => point.kind === 'changeover')) return 'relay';
  if (course.startLocation.en !== course.finishLocation.en) return 'pointToPoint';
  return spec.nearShore ? 'nearShore' : 'loop';
}
