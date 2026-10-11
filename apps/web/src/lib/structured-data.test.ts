import { describe, expect, it } from 'vitest';
import {
  courseFinished,
  courseInProgress,
  courseWithoutSession,
  event,
} from '../fixtures.test-helper';
import { breadcrumbJsonLd, courseJsonLd, eventJsonLd } from './structured-data';

const base = 'https://lagoon.example';
const courses = [courseFinished, courseInProgress, courseWithoutSession];

describe('eventJsonLd', () => {
  const data = eventJsonLd({
    event,
    courses,
    locale: 'en',
    base,
    description: 'An open-water weekend.',
  }) as Record<string, any>;

  it('describes the weekend as a sports event on schema.org', () => {
    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('SportsEvent');
    expect(data.name).toBe('Test weekend');
    expect(data.description).toBe('An open-water weekend.');
  });

  it('gives the page address, the days and the language', () => {
    expect(data.url).toBe(`${base}/en`);
    expect(data.startDate).toBe('2027-05-28');
    expect(data.endDate).toBe('2027-05-30');
    expect(data.inLanguage).toBe('en');
  });

  it('says it is scheduled and takes place in person at the place', () => {
    expect(data.eventStatus).toBe('https://schema.org/EventScheduled');
    expect(data.eventAttendanceMode).toBe('https://schema.org/OfflineEventAttendanceMode');
    expect(data.location).toEqual({
      '@type': 'Place',
      name: 'Ölüdeniz',
      address: { '@type': 'PostalAddress', addressLocality: 'Ölüdeniz', addressCountry: 'TR' },
    });
  });

  it('lists each course as a sub-event in the page language, with its own address and start', () => {
    expect(data.subEvent).toHaveLength(3);
    expect(data.subEvent[0]).toMatchObject({
      '@type': 'SportsEvent',
      name: '1.5 km swim',
      url: `${base}/en/courses/1500m`,
      startDate: '2027-05-29T08:30:00+03:00',
    });
  });

  it('leaves the start out of a sub-event that has no session yet', () => {
    expect(data.subEvent[2]).not.toHaveProperty('startDate');
  });

  it('uses Turkish names and addresses on the Turkish page', () => {
    const turkish = eventJsonLd({ event, courses, locale: 'tr', base, description: 'x' }) as Record<
      string,
      any
    >;
    expect(turkish.url).toBe(`${base}/tr`);
    expect(turkish.inLanguage).toBe('tr');
    expect(turkish.subEvent[0].name).toBe('1,5 km yüzme');
    expect(turkish.subEvent[0].url).toBe(`${base}/tr/courses/1500m`);
  });
});

describe('courseJsonLd', () => {
  const data = courseJsonLd({ course: courseFinished, event, locale: 'en', base }) as Record<
    string,
    any
  >;

  it('describes the course as a sports event with its name, text and address', () => {
    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('SportsEvent');
    expect(data.name).toBe('1.5 km swim');
    expect(data.description).toBe('A loop along the lagoon.');
    expect(data.url).toBe(`${base}/en/courses/1500m`);
    expect(data.inLanguage).toBe('en');
  });

  it('gives the start with its UTC offset and the start place', () => {
    expect(data.startDate).toBe('2027-05-29T08:30:00+03:00');
    expect(data.location).toMatchObject({ '@type': 'Place', name: 'Beach No. 1' });
  });

  it('puts the course under the weekend', () => {
    expect(data.superEvent).toEqual({
      '@type': 'SportsEvent',
      name: 'Test weekend',
      url: `${base}/en`,
    });
  });

  it('uses the start place of a point-to-point course', () => {
    const six = courseJsonLd({ course: courseInProgress, event, locale: 'en', base }) as Record<
      string,
      any
    >;
    expect(six.location.name).toBe('Kelebekler Vadisi');
  });

  it('leaves the start out when the course has no session', () => {
    const none = courseJsonLd({ course: courseWithoutSession, event, locale: 'en', base });
    expect(none).not.toHaveProperty('startDate');
  });

  it('is in Turkish on the Turkish page', () => {
    const turkish = courseJsonLd({ course: courseFinished, event, locale: 'tr', base }) as Record<
      string,
      any
    >;
    expect(turkish.name).toBe('1,5 km yüzme');
    expect(turkish.description).toBe('Lagün boyunca bir tur.');
    expect(turkish.url).toBe(`${base}/tr/courses/1500m`);
  });

  it('encodes the course id in the address', () => {
    const odd = courseJsonLd({
      course: { ...courseFinished, id: 'a b/c' },
      event,
      locale: 'en',
      base,
    }) as Record<string, any>;
    expect(odd.url).toBe(`${base}/en/courses/a%20b%2Fc`);
  });
});

describe('breadcrumbJsonLd', () => {
  it('lists the trail with positions starting at 1', () => {
    const data = breadcrumbJsonLd([
      { name: 'Home', url: `${base}/en` },
      { name: 'Courses', url: `${base}/en/courses` },
    ]) as Record<string, any>;
    expect(data['@type']).toBe('BreadcrumbList');
    expect(data.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/en` },
      { '@type': 'ListItem', position: 2, name: 'Courses', item: `${base}/en/courses` },
    ]);
  });
});
