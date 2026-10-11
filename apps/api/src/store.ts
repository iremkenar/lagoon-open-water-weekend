import type { Session, Store } from '@lagoon/router';
import { entrants, results } from './seed';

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

export function createStore(): Store {
  return {
    listSessions: () => sessions,
    listResults: () => results,
    listEntrants: () => entrants,
  };
}
