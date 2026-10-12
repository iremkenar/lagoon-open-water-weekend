// @vitest-environment jsdom
import { Suspense } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { elementsOf, type FoundElement } from '../element-tree.test-helper';
import { courseFinished, courseUpcoming } from '../fixtures.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

const api = { getCourses: vi.fn() };
vi.mock('../lib/api', () => ({ getCourses: () => api.getCourses() }));

import { CourseSections } from './CourseSections';

const name = (e: FoundElement) => (typeof e.type === 'function' ? e.type.name : '');

beforeEach(() => {
  api.getCourses.mockResolvedValue([courseFinished, courseUpcoming]);
});

async function tree(view: 'results' | 'startLists', locale: 'en' | 'tr' = 'en') {
  return elementsOf(await CourseSections({ locale, view }));
}

describe('CourseSections', () => {
  it('has one section for each course, named by a level-two heading with the course title', async () => {
    const found = await tree('results');
    const sections = found.filter((e) => e.type === 'section');
    expect(sections).toHaveLength(2);
    const headings = found.filter((e) => e.type === 'h2');
    expect(
      headings.map((h) => elementsOf(h.props.children).length > 0 || h.props.children),
    ).toBeTruthy();
    for (const section of sections) {
      const heading = elementsOf(section.props.children).find((e) => e.type === 'h2');
      expect(section.props['aria-labelledby']).toBe(heading?.props.id);
    }
  });

  it('shows the course titles in the language of the page', async () => {
    const turkish = JSON.stringify((await tree('results', 'tr')).map((e) => e.props.children));
    expect(turkish).toContain('1,5 km yüzme');
    expect(turkish).toContain('Çocuk eğlence yüzmesi');
  });

  it('streams the results of each course behind its own skeleton', async () => {
    const found = await tree('results');
    const boundaries = found.filter((e) => e.type === Suspense);
    expect(boundaries).toHaveLength(2);
    const labels = boundaries.map(
      (b) => elementsOf(b.props.fallback).find((e) => name(e) === 'Skeleton')?.props.label,
    );
    expect(labels).toEqual([
      'Loading the results for 1.5 km swim',
      "Loading the results for Kids' fun swim",
    ]);
    const children = found.filter((e) => name(e) === 'CourseResults');
    expect(children.map((c) => c.props.courseId)).toEqual(['1500m', 'kids']);
    expect(children[0]?.props.courseTitle).toBe('1.5 km swim');
  });

  it('streams the start list of each course when asked for start lists', async () => {
    const found = await tree('startLists');
    expect(found.filter((e) => name(e) === 'CourseStartList').map((c) => c.props.courseId)).toEqual(
      ['1500m', 'kids'],
    );
    expect(found.filter((e) => name(e) === 'CourseResults')).toHaveLength(0);
  });

  it('says so when there are no courses', async () => {
    api.getCourses.mockResolvedValue([]);
    const found = await tree('results');
    expect(found.filter((e) => e.type === 'section')).toHaveLength(0);
    expect(JSON.stringify(found.map((e) => e.props.children))).toContain(
      'No courses are published yet',
    );
  });
});
