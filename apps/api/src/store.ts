import {
  assertSessionsFitEvent,
  type Course,
  type EventInfo,
  type Session,
  type Store,
} from '@lagoon/router';
import { beach, courses, entrants, results, untimedFinishers } from './seed';

const event: EventInfo = {
  name: 'Lagoon Open Water Weekend',
  timeZone: 'Europe/Istanbul',
  days: { friday: '2027-05-28', saturday: '2027-05-29', sunday: '2027-05-30' },
  keyDates: {
    registrationCloses: '2027-05-24T17:00:00+03:00',
    startListsPublished: '2027-05-26T12:00:00+03:00',
  },
};

const sessions: Session[] = [
  {
    id: 'fri-registration',
    day: 'friday',
    time: null,
    title: { tr: 'Kayıt ve paket teslimi', en: 'Registration and kit pickup' },
    location: beach,
    courseId: null,
  },
  {
    id: 'fri-briefing',
    day: 'friday',
    time: null,
    title: {
      tr: 'Yarış bilgilendirmesi ve karşılama yemeği',
      en: 'Race briefing and welcome dinner',
    },
    location: beach,
    courseId: null,
  },
  {
    id: 'sat-1500m',
    day: 'saturday',
    time: '08:30',
    title: { tr: '1,5 km yüzme', en: '1.5 km swim' },
    location: beach,
    courseId: '1500m',
  },
  {
    id: 'sat-3km',
    day: 'saturday',
    time: '10:30',
    title: { tr: '3 km yüzme', en: '3 km swim' },
    location: beach,
    courseId: '3km',
  },
  {
    id: 'sat-relay',
    day: 'saturday',
    time: '15:00',
    title: { tr: '4x500 m bayrak', en: '4x500 m relay' },
    location: beach,
    courseId: 'relay',
  },
  {
    id: 'sun-shuttle',
    day: 'sunday',
    time: '06:45',
    title: { tr: 'Başlangıca servis tekneleri', en: 'Shuttle boats to the start' },
    location: beach,
    courseId: null,
  },
  {
    id: 'sun-6km',
    day: 'sunday',
    time: '08:00',
    title: { tr: '6 km yüzme', en: '6 km swim' },
    location: { tr: 'Kelebekler Vadisi', en: 'Kelebekler Vadisi' },
    courseId: '6km',
  },
  {
    id: 'sun-kids',
    day: 'sunday',
    time: '10:00',
    title: { tr: 'Çocuk eğlence yüzmesi', en: "Kids' fun swim" },
    location: beach,
    courseId: 'kids',
  },
  {
    id: 'sun-awards',
    day: 'sunday',
    time: '14:00',
    title: { tr: 'Ödül töreni', en: 'Awards' },
    location: beach,
    courseId: null,
  },
];

export interface StoreData {
  event: EventInfo;
  sessions: Session[];
  courses: Course[];
}

function replaceByBib<T extends { bib: number }>(rows: T[], next: T): boolean {
  const index = rows.findIndex((row) => row.bib === next.bib);
  if (index === -1) return false;
  rows[index] = next;
  return true;
}

export function createStore(data: Partial<StoreData> = {}): Store {
  const current = { event, sessions, courses, ...data };
  assertSessionsFitEvent(current.event, current.sessions);
  const currentResults = [...results];
  const currentEntrants = [...entrants];
  return {
    getEvent: () => current.event,
    listSessions: () => current.sessions,
    listCourses: () => current.courses,
    listResults: () => currentResults,
    listEntrants: () => currentEntrants,
    listUntimedFinishers: () => untimedFinishers,
    updateEntrant: (entrant) => replaceByBib(currentEntrants, entrant),
    updateResult: (result) => replaceByBib(currentResults, result),
  };
}
