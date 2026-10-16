import type {
  Course,
  Entrant,
  EventInfo,
  Result,
  ResultStatus,
  Session,
  Sex,
  UntimedFinisher,
} from '@lagoon/shared';

export const beach = { tr: '1 No’lu Plaj', en: 'Beach No.\u00a01' };
const valley = { tr: 'Kelebekler Vadisi', en: 'Kelebekler Vadisi' };

export const event: EventInfo = {
  name: 'Lagoon Open Water Weekend',
  timeZone: 'Europe/Istanbul',
  days: { friday: '2027-05-28', saturday: '2027-05-29', sunday: '2027-05-30' },
  keyDates: {
    registrationCloses: '2027-05-24T17:00:00+03:00',
    startListsPublished: '2027-05-26T12:00:00+03:00',
  },
};

export const sessions: Session[] = [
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

export const courses: Course[] = [
  {
    id: '1500m',
    title: { tr: '1,5 km yüzme', en: '1.5 km swim' },
    description: {
      tr: '1 No’lu Plaj’dan başlayıp aynı plajda biten, lagün boyunca tek turluk bir parkur.',
      en: 'A single loop along the lagoon that starts and finishes at Beach No.\u00a01.',
    },
    startLocation: beach,
    finishLocation: beach,
    distanceMeters: 1500,
    timeLimitSeconds: 4500,
    minimumAge: 14,
    maximumAge: null,
    mandatoryBuoy: false,
    timed: true,
    teams: false,
  },
  {
    id: '3km',
    title: { tr: '3 km yüzme', en: '3 km swim' },
    description: {
      tr: '1 No’lu Plaj’dan başlayıp aynı plajda biten, açık suya uzanan bir tur. Yüzme şamandırası zorunludur.',
      en: 'A loop out into open water that starts and finishes at Beach No.\u00a01. A swim buoy is mandatory.',
    },
    startLocation: beach,
    finishLocation: beach,
    distanceMeters: 3000,
    timeLimitSeconds: 9000,
    minimumAge: 16,
    maximumAge: null,
    mandatoryBuoy: true,
    timed: true,
    teams: false,
  },
  {
    id: '6km',
    title: { tr: '6 km yüzme', en: '6 km swim' },
    description: {
      tr: 'Kelebekler Vadisi’nde başlayıp 1 No’lu Plaj’da biten noktadan noktaya parkur. Yüzme şamandırası zorunludur.',
      en: 'A point-to-point course that starts at Kelebekler Vadisi and finishes at Beach No.\u00a01. A swim buoy is mandatory.',
    },
    startLocation: valley,
    finishLocation: beach,
    distanceMeters: 6000,
    timeLimitSeconds: 14400,
    minimumAge: 18,
    maximumAge: null,
    mandatoryBuoy: true,
    timed: true,
    teams: false,
  },
  {
    id: 'relay',
    title: { tr: '4x500 m bayrak', en: '4x500 m relay' },
    description: {
      tr: 'Dört kişilik takımlar, her biri 500 m yüzer. Devir teslim plajda yapılır ve her etap devir teslimden itibaren ölçülür.',
      en: 'Teams of four, each swimming 500 m. The changeover is on the beach and each leg is timed from the changeover.',
    },
    startLocation: beach,
    finishLocation: beach,
    distanceMeters: 2000,
    timeLimitSeconds: null,
    minimumAge: 16,
    maximumAge: null,
    mandatoryBuoy: false,
    timed: true,
    teams: true,
  },
  {
    id: 'kids',
    title: { tr: 'Çocuk eğlence yüzmesi', en: "Kids' fun swim" },
    description: {
      tr: '500 m’lik süresiz bir eğlence yüzmesi. Yalnızca bitirenlerin listesi yayımlanır.',
      en: 'An untimed 500 m fun swim. Only a list of finishers is published.',
    },
    startLocation: beach,
    finishLocation: beach,
    distanceMeters: 500,
    timeLimitSeconds: null,
    minimumAge: 6,
    maximumAge: 12,
    mandatoryBuoy: false,
    timed: false,
    teams: false,
  },
];

type Swimmer = [
  bib: number,
  sex: Sex,
  age: number,
  status: ResultStatus,
  finishSeconds: number | null,
];

const swimmersByCourse: Record<string, Swimmer[]> = {
  '1500m': [
    [101, 'women', 14, 'finished', 1500],
    [102, 'men', 14, 'finished', 1560],
    [103, 'women', 15, 'finished', 1620],
    [104, 'men', 17, 'finished', 1450],
    [105, 'women', 24, 'finished', 1700],
    [106, 'men', 25, 'finished', 1580],
    [107, 'women', 29, 'finished', 1700],
    [108, 'men', 34, 'finished', 1800],
    [109, 'women', 47, 'finished', 1900],
    [110, 'men', 69, 'finished', 2300],
    [111, 'women', 70, 'finished', 2500],
    [112, 'men', 70, 'finished', 2450],
    [113, 'women', 31, 'DNF', null],
    [114, 'men', 38, 'DNS', null],
    [115, 'women', 42, 'DSQ', null],
    [116, 'men', 55, 'OTL', null],
    [117, 'men', 33, 'finished', 1650],
  ],
  '3km': [
    [201, 'men', 16, 'finished', 3300],
    [202, 'women', 17, 'finished', 3500],
    [203, 'men', 18, 'finished', 3100],
    [204, 'women', 24, 'finished', 3400],
    [205, 'men', 25, 'finished', 3000],
    [206, 'women', 29, 'finished', 3400],
    [207, 'men', 30, 'finished', 3200],
    [208, 'women', 44, 'finished', 3600],
    [209, 'men', 45, 'finished', 3700],
    [210, 'women', 64, 'finished', 4200],
    [211, 'men', 65, 'finished', 4300],
    [212, 'women', 72, 'finished', 4800],
    [213, 'men', 53, 'DNF', null],
    [214, 'women', 52, 'DNS', null],
    [215, 'men', 61, 'DSQ', null],
    [216, 'women', 48, 'OTL', null],
    [217, 'men', 27, 'finished', 3250],
  ],
  '6km': [
    [301, 'men', 18, 'finished', 7000],
    [302, 'women', 24, 'finished', 7400],
    [303, 'men', 25, 'finished', 6800],
    [304, 'women', 29, 'finished', 7300],
    [305, 'men', 35, 'finished', 6900],
    [306, 'women', 36, 'finished', 7500],
    [307, 'men', 49, 'finished', 7200],
    [308, 'women', 50, 'finished', 7800],
    [309, 'men', 60, 'finished', 8200],
    [310, 'women', 66, 'finished', 9000],
    [311, 'men', 70, 'finished', 10000],
    [312, 'women', 33, 'DNF', null],
    [313, 'men', 41, 'DNS', null],
    [314, 'women', 57, 'DSQ', null],
    [315, 'men', 44, 'OTL', null],
    [316, 'women', 27, 'finished', 7400],
  ],
};

const swimmers = Object.entries(swimmersByCourse).flatMap(([courseId, rows]) =>
  rows.map((row) => ({ courseId, row })),
);

const kidsRows: Array<[bib: number, sex: Sex, age: number, finished: boolean]> = [
  [401, 'women', 6, true],
  [402, 'men', 7, true],
  [403, 'women', 8, true],
  [404, 'men', 9, true],
  [405, 'women', 10, false],
  [406, 'men', 11, true],
  [407, 'women', 12, true],
  [408, 'men', 12, true],
];

export const entrants: Entrant[] = [
  ...swimmers.map(({ courseId, row: [bib, sex, age] }) => ({
    bib,
    name: `Swimmer ${bib}`,
    courseId,
    sex,
    age,
  })),
  ...kidsRows.map(([bib, sex, age]) => ({
    bib,
    name: `Swimmer ${bib}`,
    courseId: 'kids',
    sex,
    age,
  })),
];

export const untimedFinishers: UntimedFinisher[] = kidsRows
  .filter(([, , , finished]) => finished)
  .map(([bib]) => ({ bib, courseId: 'kids' }));

export const results: Result[] = swimmers.map(
  ({ courseId, row: [bib, , , status, finishSeconds] }) => ({
    bib,
    name: `Swimmer ${bib}`,
    courseId,
    status,
    finishSeconds,
  }),
);
