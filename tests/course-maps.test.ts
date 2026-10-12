import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { courses } from '../apps/api/src/seed';
import {
  courseMaps,
  descriptionKind,
  lineDash,
  legendEntries,
  mapBackdropFile,
  mapRules,
  mapViewBox,
  pointShape,
  type LegendEntry,
} from '../apps/web/src/lib/course-maps';
import en from '../apps/web/messages/en.json';
import tr from '../apps/web/messages/tr.json';
import { mapGraphicPairs } from '../packages/ui/src/tokens/contrast-pairs';

const root = join(import.meta.dirname, '..');
const mapSourceDir = join(root, 'apps', 'web', 'src', 'components', 'maps');
const kinds = (entries: LegendEntry[]) => entries.map((entry) => entry.kind);
const mapOf = (id: string) => courseMaps[id];

describe('the course data and the maps', () => {
  it('has a map for every course in the seed, and no map for another course', () => {
    expect(Object.keys(courseMaps).sort()).toEqual(courses.map((c) => c.id).sort());
    for (const course of courses) expect(mapOf(course.id)?.courseId).toBe(course.id);
  });

  it('shows the feeding point on the 6 km and on no other course', () => {
    const withFeeding = courses
      .filter((c) => kinds(legendEntries(mapOf(c.id) as never)).includes('feeding'))
      .map((c) => c.id);
    expect(withFeeding).toEqual(['6km']);
  });

  it('shows the shuttle route on the 6 km and on no other course', () => {
    const withShuttle = courses
      .filter((c) => kinds(legendEntries(mapOf(c.id) as never)).includes('shuttle'))
      .map((c) => c.id);
    expect(withShuttle).toEqual(['6km']);
  });

  it('shows a changeover zone on the relay only', () => {
    const withChangeover = courses
      .filter((c) => kinds(legendEntries(mapOf(c.id) as never)).includes('changeover'))
      .map((c) => c.id);
    expect(withChangeover).toEqual(['relay']);
  });

  it('has a buoy item in the legend, and the swim buoy rule, for every course with a mandatory buoy', () => {
    for (const course of courses.filter((c) => c.mandatoryBuoy)) {
      expect(kinds(legendEntries(mapOf(course.id) as never)), course.id).toContain('buoy');
      expect(mapRules(course), course.id).toContain('swimBuoyMandatory');
    }
  });

  it('has the swim buoy rule only for courses with a mandatory buoy', () => {
    for (const course of courses.filter((c) => !c.mandatoryBuoy)) {
      expect(mapRules(course), course.id).toEqual([]);
    }
  });

  it('has one start, one finish, a swim route and a safety boat line on every map', () => {
    for (const course of courses) {
      const entries = kinds(legendEntries(mapOf(course.id) as never));
      expect(
        entries.filter((k) => k === 'start'),
        course.id,
      ).toHaveLength(1);
      expect(
        entries.filter((k) => k === 'finish'),
        course.id,
      ).toHaveLength(1);
      expect(entries, course.id).toContain('swimRoute');
      expect(entries, course.id).toContain('safetyLine');
    }
  });

  it('describes a course as a point-to-point course only when it starts and finishes in different places', () => {
    for (const course of courses) {
      const pointToPoint = descriptionKind(mapOf(course.id) as never, course) === 'pointToPoint';
      expect(pointToPoint, course.id).toBe(course.startLocation.en !== course.finishLocation.en);
    }
    expect(
      courses.filter((c) => c.startLocation.en !== c.finishLocation.en).map((c) => c.id),
    ).toEqual(['6km']);
  });

  it('has mid-course checkpoints on the 6 km', () => {
    expect(
      kinds(legendEntries(mapOf('6km') as never)).filter((k) => k === 'checkpoint').length,
    ).toBeGreaterThanOrEqual(2);
  });

  it('numbers the markers 1, 2, 3 and so on, and gives lines no number', () => {
    for (const course of courses) {
      const entries = legendEntries(mapOf(course.id) as never);
      const numbers = entries.map((e) => e.number).filter((n): n is number => n !== null);
      expect(numbers, course.id).toEqual(numbers.map((_, index) => index + 1));
      for (const entry of entries.filter((e) =>
        ['swimRoute', 'safetyLine', 'shuttle'].includes(e.kind),
      )) {
        expect(entry.number).toBeNull();
      }
    }
  });

  it('keeps every marker and every line point inside the drawing', () => {
    for (const map of Object.values(courseMaps)) {
      for (const point of map.points) {
        expect(point.x).toBeGreaterThanOrEqual(10);
        expect(point.x).toBeLessThanOrEqual(mapViewBox.width - 10);
        expect(point.y).toBeGreaterThanOrEqual(10);
        expect(point.y).toBeLessThanOrEqual(mapViewBox.height - 10);
      }
      for (const line of map.lines) {
        const numbers = line.d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
        for (const [index, value] of numbers.entries()) {
          const limit = index % 2 === 0 ? mapViewBox.width : mapViewBox.height;
          expect(value, `${map.courseId} ${line.kind}`).toBeGreaterThanOrEqual(0);
          expect(value, `${map.courseId} ${line.kind}`).toBeLessThanOrEqual(limit);
        }
      }
    }
  });
});

function polylineOf(d: string): Array<[number, number]> {
  const tokens = d.match(/[MLC]|-?\d+(?:\.\d+)?/g) ?? [];
  const points: Array<[number, number]> = [];
  let index = 0;
  let command = 'M';
  while (index < tokens.length) {
    if (/[MLC]/.test(tokens[index] as string)) {
      command = tokens[index] as string;
      index += 1;
    }
    if (command === 'C') {
      const [x1, y1, x2, y2, x3, y3] = tokens.slice(index, index + 6).map(Number) as number[];
      const [x0, y0] = points[points.length - 1] as [number, number];
      for (let step = 1; step <= 20; step += 1) {
        const t = step / 20;
        const u = 1 - t;
        points.push([
          u ** 3 * x0 +
            3 * u ** 2 * t * (x1 as number) +
            3 * u * t ** 2 * (x2 as number) +
            t ** 3 * (x3 as number),
          u ** 3 * y0 +
            3 * u ** 2 * t * (y1 as number) +
            3 * u * t ** 2 * (y2 as number) +
            t ** 3 * (y3 as number),
        ]);
      }
      index += 6;
    } else {
      points.push([Number(tokens[index]), Number(tokens[index + 1])]);
      index += 2;
    }
  }
  return points;
}

function distanceToSegment(
  px: number,
  py: number,
  a: [number, number],
  b: [number, number],
): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const t =
    length === 0 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / length));
  return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
}

describe('the number labels', () => {
  const labelCentre = (point: { x: number; y: number; dx?: number; dy?: number }) => {
    const dx = point.dx ?? 11;
    const dy = point.dy ?? -9;
    return { x: point.x + dx + (dx < 0 ? -4 : 4), y: point.y + dy - 4 };
  };

  it('keep at least 8 px away from every line of their map', () => {
    for (const map of Object.values(courseMaps)) {
      for (const [index, point] of map.points.entries()) {
        const centre = labelCentre(point);
        for (const line of map.lines) {
          const vertices = polylineOf(line.d);
          const nearest = Math.min(
            ...vertices
              .slice(1)
              .map((vertex, i) =>
                distanceToSegment(centre.x, centre.y, vertices[i] as [number, number], vertex),
              ),
          );
          expect(
            nearest,
            `${map.courseId} label ${index + 1} and ${line.kind}`,
          ).toBeGreaterThanOrEqual(8);
        }
      }
    }
  });

  it('keep at least 14 px away from every other label, so two numbers never run together', () => {
    for (const map of Object.values(courseMaps)) {
      for (const [index, point] of map.points.entries()) {
        const centre = labelCentre(point);
        for (const [otherIndex, other] of map.points.entries()) {
          if (otherIndex <= index) continue;
          const otherCentre = labelCentre(other);
          const distance = Math.hypot(centre.x - otherCentre.x, centre.y - otherCentre.y);
          expect(
            distance,
            `${map.courseId} labels ${index + 1} and ${otherIndex + 1}`,
          ).toBeGreaterThanOrEqual(14);
        }
      }
    }
  });

  it('keep at least 14 px away from every other marker', () => {
    for (const map of Object.values(courseMaps)) {
      for (const [index, point] of map.points.entries()) {
        const centre = labelCentre(point);
        for (const [otherIndex, other] of map.points.entries()) {
          if (otherIndex === index) continue;
          const distance = Math.hypot(centre.x - other.x, centre.y - other.y);
          expect(
            distance,
            `${map.courseId} label ${index + 1} and marker ${otherIndex + 1}`,
          ).toBeGreaterThanOrEqual(14);
        }
      }
    }
  });
});

describe('the photo behind each map', () => {
  it('has a position and a zoom of at least 1 in every spec', () => {
    for (const map of Object.values(courseMaps)) {
      expect(map.backdrop.zoom, map.courseId).toBeGreaterThanOrEqual(1);
      expect(map.backdrop.x, map.courseId).toBeGreaterThanOrEqual(0);
      expect(map.backdrop.x, map.courseId).toBeLessThanOrEqual(1);
      expect(map.backdrop.y, map.courseId).toBeGreaterThanOrEqual(0);
      expect(map.backdrop.y, map.courseId).toBeLessThanOrEqual(1);
    }
  });

  it('shows a different region of the photo on each of the five maps', () => {
    const regions = Object.values(courseMaps).map(
      (m) => `${m.backdrop.x}|${m.backdrop.y}|${m.backdrop.zoom}`,
    );
    expect(new Set(regions).size).toBe(regions.length);
  });

  it('shows regions of the photo that overlap by at most 70 percent', () => {
    const visible = (b: { x: number; y: number; zoom: number }) => {
      const width = 1 / b.zoom;
      const height = 240 / ((400 * b.zoom * 1066) / 1600);
      return { left: b.x * (1 - width), top: b.y * (1 - height), width, height };
    };
    const maps = Object.values(courseMaps);
    for (const [i, a] of maps.entries()) {
      for (const b of maps.slice(i + 1)) {
        const [r, q] = [visible(a.backdrop), visible(b.backdrop)];
        const overlapWidth = Math.max(
          0,
          Math.min(r.left + r.width, q.left + q.width) - Math.max(r.left, q.left),
        );
        const overlapHeight = Math.max(
          0,
          Math.min(r.top + r.height, q.top + q.height) - Math.max(r.top, q.top),
        );
        const overlap = overlapWidth * overlapHeight;
        const union = r.width * r.height + q.width * q.height - overlap;
        expect(overlap / union, `${a.courseId} and ${b.courseId}`).toBeLessThanOrEqual(0.7);
      }
    }
  });

  it('has no drawn shore or land, because the photo shows them', () => {
    for (const map of Object.values(courseMaps)) {
      expect(map).not.toHaveProperty('shore');
      expect(map).not.toHaveProperty('land');
    }
  });
});

describe('the markers and the lines other than the swim route', () => {
  it('keep at least 14 px apart, so a safety line or shuttle route never touches a marker', () => {
    for (const map of Object.values(courseMaps)) {
      for (const line of map.lines.filter((l) => l.kind !== 'swimRoute')) {
        const vertices = polylineOf(line.d);
        for (const [index, point] of map.points.entries()) {
          const nearest = Math.min(
            ...vertices
              .slice(1)
              .map((vertex, i) =>
                distanceToSegment(point.x, point.y, vertices[i] as [number, number], vertex),
              ),
          );
          expect(
            nearest,
            `${map.courseId} marker ${index + 1} and ${line.kind}`,
          ).toBeGreaterThanOrEqual(14);
        }
      }
    }
  });
});

describe('what each kind of item looks like', () => {
  it('gives each kind of point its own shape', () => {
    const shapes = Object.values(pointShape);
    expect(new Set(shapes).size).toBe(shapes.length);
    expect(pointShape).toEqual({
      start: 'square',
      finish: 'flag',
      buoy: 'circle',
      checkpoint: 'triangle',
      feeding: 'diamond',
      changeover: 'zone',
    });
  });

  it('draws the safety boat line and the shuttle route dashed, in two different patterns, and the swim route solid', () => {
    expect(lineDash.swimRoute).toBeNull();
    expect(lineDash.safetyLine).not.toBeNull();
    expect(lineDash.shuttle).not.toBeNull();
    expect(lineDash.safetyLine).not.toBe(lineDash.shuttle);
  });
});

describe('the words', () => {
  const all = [
    'start',
    'finish',
    'buoy',
    'checkpoint',
    'feeding',
    'changeover',
    'swimRoute',
    'safetyLine',
    'shuttle',
  ] as const;

  it.each([
    ['English', en],
    ['Turkish', tr],
  ])('has legend wording for every kind in %s', (_name, messages) => {
    const legend = (messages as unknown as { maps: { legend: Record<string, string> } }).maps
      .legend;
    for (const kind of all) expect(legend[kind]?.trim(), kind).toBeTruthy();
  });

  it('uses every kind that the maps contain', () => {
    const used = new Set(Object.values(courseMaps).flatMap((m) => kinds(legendEntries(m))));
    for (const kind of all) expect(used.has(kind), kind).toBe(true);
  });
});

describe('the map source', () => {
  const files = readdirSync(mapSourceDir)
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .map((name) => ({ name, source: readFileSync(join(mapSourceDir, name), 'utf8') }));

  it('has the map components', () => {
    expect(files.map((f) => f.name).sort()).toEqual(['CourseMap.tsx', 'MapMarker.tsx']);
  });

  it('is plain server markup: no client code, no scripts, no external addresses and no event handlers', () => {
    for (const { name, source } of files) {
      expect(source, name).not.toMatch(/['"]use client['"]/);
      expect(source, name).not.toMatch(/\buse(State|Effect|Ref|Layout|Reducer)\b/);
      expect(source, name).not.toMatch(/<(script|img|foreignObject|iframe|style)\b/);
      expect(source, name).not.toMatch(/https?:\/\//);
      expect(source, name).not.toMatch(/\burl\(/);
      expect(source, name).not.toMatch(/\bon[A-Z]\w*=/);
    }
  });

  it('draws exactly one same-origin image, the shared backdrop, in the map component', () => {
    const map = files.find((f) => f.name === 'CourseMap.tsx');
    expect(map?.source.match(/<image\b/g)).toHaveLength(1);
    expect(mapBackdropFile).toBe('/images/map-backdrop.webp');
    expect(mapBackdropFile.startsWith('/')).toBe(true);
    expect(map?.source).toContain('mapBackdropFile');
    const others = files.filter((f) => f.name !== 'CourseMap.tsx');
    for (const { name, source } of others) expect(source, name).not.toMatch(/<image\b/);
  });

  it('takes its colours only from the tokens that the map graphic pairs cover', () => {
    const tokenOfUtility: Record<string, string> = {
      'fg-inverse': '--lg-color-text-inverse',
      'surface-inverse': '--lg-color-surface-inverse',
      fg: '--lg-color-text',
      surface: '--lg-color-surface',
      'surface-subtle': '--lg-color-surface-subtle',
      'border-strong': '--lg-color-border-strong',
    };
    const allowed = new Set(mapGraphicPairs.flatMap((p) => [p.foreground, p.background]));
    const used = new Set<string>();
    for (const { source } of files) {
      for (const match of source.matchAll(/(?<![\w-])(?:fill|stroke|bg)-([a-z][a-z-]*)/g)) {
        const utility = match[1] ?? '';
        if (utility in tokenOfUtility) used.add(tokenOfUtility[utility] as string);
        else if (utility !== 'none') {
          throw new Error(`Unknown colour or style utility "${utility}"`);
        }
      }
    }
    expect(used.size).toBeGreaterThan(0);
    for (const token of used) expect(allowed.has(token as never), token).toBe(true);
  });
});
