import type { RouterInputs } from '@lagoon/router';

export type PointKind = 'start' | 'finish' | 'buoy' | 'checkpoint' | 'feeding' | 'changeover';
export type LineKind = 'swimRoute' | 'safetyLine' | 'shuttle';
export type PointShape = 'square' | 'flag' | 'circle' | 'triangle' | 'diamond' | 'zone';
export type MapRule = 'swimBuoyMandatory';
export type DescriptionKind = 'loop' | 'pointToPoint' | 'relay' | 'nearShore';

export const mapViewBox = { width: 400, height: 240 } as const;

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

export interface CourseMapSpec {
  courseId: RouterInputs['courses']['byId']['courseId'];
  nearShore?: boolean;
  shore: string;
  land?: string;
  points: readonly MapPoint[];
  lines: readonly MapLine[];
}

export interface LegendEntry {
  id: string;
  kind: PointKind | LineKind;
  number: number | null;
}

const beachShore = 'M0 240 L0 198 C70 190 140 202 210 194 C290 186 350 196 400 190 L400 240 Z';

export const courseMaps: Readonly<Record<string, CourseMapSpec>> = {
  '1500m': {
    courseId: '1500m',
    shore: beachShore,
    points: [
      { kind: 'start', x: 190, y: 180, dx: -17, dy: -10 },
      { kind: 'buoy', x: 310, y: 120, dx: 12, dy: -7 },
      { kind: 'buoy', x: 225, y: 52, dx: -12, dy: -7 },
      { kind: 'buoy', x: 95, y: 95, dx: -10, dy: 17 },
      { kind: 'finish', x: 135, y: 180, dx: 17, dy: -10 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M190 180 L310 120 L225 52 L95 95 L135 180' },
      { kind: 'safetyLine', d: 'M70 186 L55 88 L222 22 L350 96 L335 170' },
    ],
  },
  '3km': {
    courseId: '3km',
    shore: beachShore,
    points: [
      { kind: 'start', x: 200, y: 180, dx: -17, dy: -10 },
      { kind: 'buoy', x: 340, y: 150, dx: -17, dy: -10 },
      { kind: 'buoy', x: 355, y: 70, dx: 9, dy: 15 },
      { kind: 'buoy', x: 215, y: 28, dx: 0, dy: 20 },
      { kind: 'buoy', x: 60, y: 60, dx: -10, dy: 17 },
      { kind: 'finish', x: 130, y: 180, dx: 17, dy: -10 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M200 180 L340 150 L355 70 L215 28 L60 60 L130 180' },
      { kind: 'safetyLine', d: 'M40 188 L24 40 L215 12 L384 60 L376 160 L330 180' },
    ],
  },
  '6km': {
    courseId: '6km',
    shore: 'M0 240 L0 212 C100 214 200 196 280 186 C340 178 380 150 400 118 L400 240 Z',
    land: 'M0 0 L110 0 C95 30 60 50 0 60 Z',
    points: [
      { kind: 'start', x: 62, y: 84, dx: -17, dy: 10 },
      { kind: 'checkpoint', x: 140, y: 114, dx: -10, dy: 17 },
      { kind: 'feeding', x: 205, y: 142, dx: -10, dy: 17 },
      { kind: 'checkpoint', x: 265, y: 162, dx: -10, dy: 17 },
      { kind: 'buoy', x: 305, y: 168, dx: 10, dy: 17 },
      { kind: 'finish', x: 350, y: 150, dx: 17, dy: 10 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M62 84 L140 114 L205 142 L265 162 L305 168 L350 150' },
      { kind: 'safetyLine', d: 'M40 70 L138 92 L205 118 L268 138 L318 148 L372 126' },
      { kind: 'shuttle', d: 'M376 112 C340 20 190 6 90 60' },
    ],
  },
  relay: {
    courseId: 'relay',
    shore: beachShore,
    points: [
      { kind: 'start', x: 150, y: 178, dx: 17, dy: -10 },
      { kind: 'buoy', x: 105, y: 100, dx: -15, dy: 8 },
      { kind: 'buoy', x: 215, y: 50, dx: -20, dy: 0 },
      { kind: 'buoy', x: 300, y: 112, dx: 15, dy: 8 },
      { kind: 'finish', x: 205, y: 178, dx: -17, dy: -10 },
      { kind: 'changeover', x: 178, y: 214, dx: 0, dy: 20 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M150 178 L105 100 L215 50 L300 112 L205 178' },
      { kind: 'safetyLine', d: 'M118 190 L62 96 L212 18 L345 106 L300 186' },
    ],
  },
  kids: {
    courseId: 'kids',
    nearShore: true,
    shore: beachShore,
    points: [
      { kind: 'start', x: 170, y: 180, dx: -17, dy: 10 },
      { kind: 'buoy', x: 262, y: 142, dx: 0, dy: 20 },
      { kind: 'buoy', x: 205, y: 108, dx: -20, dy: 0 },
      { kind: 'finish', x: 115, y: 180, dx: 10, dy: 17 },
    ],
    lines: [
      { kind: 'swimRoute', d: 'M170 180 L262 142 L205 108 L115 180' },
      { kind: 'safetyLine', d: 'M95 186 L150 96 L205 72 L292 130 L285 172' },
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
