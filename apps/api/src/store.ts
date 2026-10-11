import type { Entrant, Result, Session, Store } from '@lagoon/router';

const sessions: Session[] = [
  {
    id: 'fri-registration',
    day: 'friday',
    time: null,
    title: 'Registration and kit pickup',
    location: 'Beach No. 1',
  },
  {
    id: 'fri-briefing',
    day: 'friday',
    time: null,
    title: 'Race briefing and welcome dinner',
    location: 'Beach No. 1',
  },
  {
    id: 'sat-1500m',
    day: 'saturday',
    time: '08:30',
    title: '1.5 km swim',
    location: 'Beach No. 1',
  },
  { id: 'sat-3km', day: 'saturday', time: '10:30', title: '3 km swim', location: 'Beach No. 1' },
  {
    id: 'sat-relay',
    day: 'saturday',
    time: '15:00',
    title: '4x500 m relay',
    location: 'Beach No. 1',
  },
  {
    id: 'sun-shuttle',
    day: 'sunday',
    time: '06:45',
    title: 'Shuttle boats to the start',
    location: 'Beach No. 1',
  },
  {
    id: 'sun-6km',
    day: 'sunday',
    time: '08:00',
    title: '6 km swim',
    location: 'Kelebekler Vadisi',
  },
  {
    id: 'sun-kids',
    day: 'sunday',
    time: '10:00',
    title: "Kids' fun swim",
    location: 'Beach No. 1',
  },
  { id: 'sun-awards', day: 'sunday', time: '14:00', title: 'Awards', location: 'Beach No. 1' },
];

const results: Result[] = [
  { bib: 101, name: 'Swimmer 101', courseId: '1500m', status: 'finished', finishSeconds: 1620 },
  { bib: 102, name: 'Swimmer 102', courseId: '1500m', status: 'finished', finishSeconds: 1745 },
  { bib: 103, name: 'Swimmer 103', courseId: '1500m', status: 'DNF', finishSeconds: null },
  { bib: 201, name: 'Swimmer 201', courseId: '3km', status: 'finished', finishSeconds: 3480 },
  { bib: 202, name: 'Swimmer 202', courseId: '3km', status: 'DNS', finishSeconds: null },
  { bib: 301, name: 'Swimmer 301', courseId: '6km', status: 'finished', finishSeconds: 7320 },
  { bib: 302, name: 'Swimmer 302', courseId: '6km', status: 'DSQ', finishSeconds: null },
  { bib: 303, name: 'Swimmer 303', courseId: '6km', status: 'OTL', finishSeconds: null },
];

const entrants: Entrant[] = results.map((r, index) => ({
  bib: r.bib,
  name: r.name,
  sex: index % 2 === 0 ? 'women' : 'men',
  age: 30 + index,
}));

export function createStore(): Store {
  return {
    listSessions: () => sessions,
    listResults: () => results,
    listEntrants: () => entrants,
  };
}
