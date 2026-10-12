import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { courses } from '../apps/api/src/seed';
import {
  courseMaps,
  descriptionKind,
  lineDash,
  legendEntries,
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

  it('is plain server markup: no client code, no scripts, no images and no external addresses', () => {
    for (const { name, source } of files) {
      expect(source, name).not.toMatch(/['"]use client['"]/);
      expect(source, name).not.toMatch(/\buse(State|Effect|Ref|Layout|Reducer)\b/);
      expect(source, name).not.toMatch(/<(script|image|foreignObject|iframe|style)\b/);
      expect(source, name).not.toMatch(/https?:\/\//);
      expect(source, name).not.toMatch(/\burl\(/);
    }
  });

  it('takes its colours only from the tokens that the map graphic pairs cover', () => {
    const tokenOfUtility: Record<string, string> = {
      fg: '--lg-color-text',
      surface: '--lg-color-surface',
      'surface-subtle': '--lg-color-surface-subtle',
      'border-strong': '--lg-color-border-strong',
    };
    const allowed = new Set(mapGraphicPairs.flatMap((p) => [p.foreground, p.background]));
    const used = new Set<string>();
    for (const { source } of files) {
      for (const match of source.matchAll(/(?<![\w-])(?:fill|stroke|bg|text)-([a-z][a-z-]*)/g)) {
        const utility = match[1] ?? '';
        if (utility in tokenOfUtility) used.add(tokenOfUtility[utility] as string);
        else if (!/^(none|center|bold|sm|xs|base|lg|xl|start|end|middle)$/.test(utility)) {
          throw new Error(`Unknown colour or style utility "${utility}"`);
        }
      }
    }
    expect(used.size).toBeGreaterThan(0);
    for (const token of used) expect(allowed.has(token as never), token).toBe(true);
  });
});
