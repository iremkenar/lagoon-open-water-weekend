import type { RouterOutputs } from '@lagoon/router';

export type EventView = RouterOutputs['event']['get'];
export type CourseViewData = RouterOutputs['courses']['byId'];
export type SessionView = RouterOutputs['schedule']['list'][number];

const text = (en: string, tr: string) => ({ en, tr });

export const event: EventView = {
  name: 'Test weekend',
  timeZone: 'Europe/Istanbul',
  days: { friday: '2027-05-28', saturday: '2027-05-29', sunday: '2027-05-30' },
  keyDates: {
    registrationCloses: '2027-05-24T17:00:00+03:00',
    startListsPublished: '2027-05-26T12:00:00+03:00',
  },
  raceWeekend: { first: '2027-05-28', last: '2027-05-30' },
};

const base = {
  minimumAge: 16,
  maximumAge: null,
  mandatoryBuoy: false,
  timed: true,
  teams: false,
  startLocation: text('Beach No. 1', '1 No’lu Plaj'),
  finishLocation: text('Beach No. 1', '1 No’lu Plaj'),
};

export const courseFinished: CourseViewData = {
  ...base,
  id: '1500m',
  title: text('1.5 km swim', '1,5 km yüzme'),
  description: text('A loop along the lagoon.', 'Lagün boyunca bir tur.'),
  distanceMeters: 1500,
  timeLimitSeconds: 4500,
  startsAt: '2027-05-29T08:30:00+03:00',
  status: 'finished',
};

export const courseInProgress: CourseViewData = {
  ...base,
  id: '6km',
  title: text('6 km swim', '6 km yüzme'),
  description: text('Point to point.', 'Noktadan noktaya.'),
  startLocation: text('Kelebekler Vadisi', 'Kelebekler Vadisi'),
  mandatoryBuoy: true,
  minimumAge: 18,
  distanceMeters: 6000,
  timeLimitSeconds: 14400,
  startsAt: '2027-05-30T08:00:00+03:00',
  status: 'in-progress',
};

export const courseUpcoming: CourseViewData = {
  ...base,
  id: 'kids',
  title: text("Kids' fun swim", 'Çocuk eğlence yüzmesi'),
  description: text('An untimed fun swim.', 'Süresiz bir eğlence yüzmesi.'),
  minimumAge: 6,
  maximumAge: 12,
  timed: false,
  distanceMeters: 500,
  timeLimitSeconds: null,
  startsAt: '2027-05-30T10:00:00+03:00',
  status: 'upcoming',
};

export const courseWithoutSession: CourseViewData = {
  ...base,
  id: 'orphan',
  title: text('Orphan course', 'Yetim parkur'),
  description: text('No session yet.', 'Henüz etkinlik yok.'),
  distanceMeters: 1000,
  timeLimitSeconds: null,
  startsAt: null,
  status: null,
};

export const sessions: SessionView[] = [
  {
    id: 'fri-reg',
    day: 'friday',
    time: null,
    title: text('Registration', 'Kayıt'),
    location: text('Beach No. 1', '1 No’lu Plaj'),
    courseId: null,
    startsAt: null,
  },
  {
    id: 'sat-1500m',
    day: 'saturday',
    time: '08:30',
    title: text('1.5 km swim', '1,5 km yüzme'),
    location: text('Beach No. 1', '1 No’lu Plaj'),
    courseId: '1500m',
    startsAt: '2027-05-29T08:30:00+03:00',
  },
];

export type StandingsView = RouterOutputs['results']['standings'];
export type StartListView = RouterOutputs['startList']['byCourse'];

const standing = (
  bib: number,
  rank: number,
  finishSeconds: number,
  secondsBehind: number,
  ageGroup: string,
  awards: { medal: boolean; plaque: boolean },
) => ({
  bib,
  name: `Swimmer ${bib}`,
  finishSeconds,
  rank,
  secondsBehind,
  ageGroup,
  ageGroupRank: 1,
  ...awards,
});

export const timedStandings: StandingsView = {
  kind: 'timed',
  finishers: [
    standing(101, 1, 1500, 0, 'W 14-15', { medal: true, plaque: true }),
    standing(102, 2, 1560, 60, 'M 14-15', { medal: true, plaque: true }),
    standing(110, 3, 7000, 5500, 'M 70+', { medal: true, plaque: true }),
    standing(117, 4, 7060, 5560, 'M 30-34', { medal: false, plaque: false }),
  ],
  nonFinishers: [
    { bib: 113, name: 'Swimmer 113', ageGroup: 'W 30-34', status: 'DNF' },
    { bib: 116, name: 'Swimmer 116', ageGroup: 'M 55-59', status: 'OTL' },
    { bib: 115, name: 'Swimmer 115', ageGroup: 'W 40-44', status: 'DSQ' },
    { bib: 114, name: 'Swimmer 114', ageGroup: 'M 35-39', status: 'DNS' },
  ],
};

export const untimedStandings: StandingsView = {
  kind: 'untimed',
  finishers: [
    { bib: 401, name: 'Swimmer 401', ageGroup: 'W U14' },
    { bib: 402, name: 'Swimmer 402', ageGroup: 'M U14' },
  ],
};

export const teamStandings: StandingsView = { kind: 'teams' };

export const notStartedStandings: StandingsView = {
  kind: 'notStarted',
  startsAt: '2027-05-30T10:00:00+03:00',
};

export const publishedStartList: StartListView = {
  kind: 'published',
  entrants: [
    { bib: 101, name: 'Swimmer 101', ageGroup: 'W 14-15' },
    { bib: 102, name: 'Swimmer 102', ageGroup: 'M 14-15' },
  ],
};

export const unpublishedStartList: StartListView = {
  kind: 'unpublished',
  publishesAt: '2027-05-26T12:00:00+03:00',
};
