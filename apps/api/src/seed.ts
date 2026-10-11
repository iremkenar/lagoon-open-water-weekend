import type { Course, Entrant, Result, ResultStatus, Sex } from '@lagoon/router';

export const courses: Course[] = [
  {
    id: '1500m',
    title: '1.5 km swim',
    distanceMeters: 1500,
    timeLimitSeconds: 4500,
    minimumAge: 14,
    maximumAge: null,
    mandatoryBuoy: false,
    timed: true,
  },
  {
    id: '3km',
    title: '3 km swim',
    distanceMeters: 3000,
    timeLimitSeconds: 9000,
    minimumAge: 16,
    maximumAge: null,
    mandatoryBuoy: true,
    timed: true,
  },
  {
    id: '6km',
    title: '6 km swim',
    distanceMeters: 6000,
    timeLimitSeconds: 14400,
    minimumAge: 18,
    maximumAge: null,
    mandatoryBuoy: true,
    timed: true,
  },
  {
    id: 'relay',
    title: '4x500 m relay',
    distanceMeters: 2000,
    timeLimitSeconds: null,
    minimumAge: 16,
    maximumAge: null,
    mandatoryBuoy: false,
    timed: true,
  },
  {
    id: 'kids',
    title: "Kids' fun swim",
    distanceMeters: 500,
    timeLimitSeconds: null,
    minimumAge: 6,
    maximumAge: 12,
    mandatoryBuoy: false,
    timed: false,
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

export const entrants: Entrant[] = swimmers.map(({ row: [bib, sex, age] }) => ({
  bib,
  name: `Swimmer ${bib}`,
  sex,
  age,
}));

export const results: Result[] = swimmers.map(
  ({ courseId, row: [bib, , , status, finishSeconds] }) => ({
    bib,
    name: `Swimmer ${bib}`,
    courseId,
    status,
    finishSeconds,
  }),
);
