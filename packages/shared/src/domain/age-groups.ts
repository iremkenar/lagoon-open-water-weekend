import type { Sex } from './entrants';

const youthBands = [
  { upTo: 13, label: 'U14' },
  { upTo: 15, label: '14-15' },
  { upTo: 17, label: '16-17' },
  { upTo: 24, label: '18-24' },
] as const;

const adultStart = 25;
const adultStep = 5;
const openFrom = 70;

const adultBands = Array.from(
  { length: (openFrom - adultStart) / adultStep },
  (_, i) => `${adultStart + i * adultStep}-${adultStart + (i + 1) * adultStep - 1}`,
);

export const ageBands: readonly string[] = [
  ...youthBands.map((b) => b.label),
  ...adultBands,
  `${openFrom}+`,
];

const sexPrefix: Record<Sex, string> = { women: 'W', men: 'M' };

function bandFor(age: number): string {
  const youth = youthBands.find((b) => age <= b.upTo);
  if (youth) return youth.label;
  if (age >= openFrom) return `${openFrom}+`;
  return adultBands[Math.floor((age - adultStart) / adultStep)] as string;
}

export function ageGroupFor(age: number, sex: Sex): string {
  if (!Number.isInteger(age) || age < 0) {
    throw new RangeError(`Age must be a non-negative whole number, got ${age}`);
  }
  return `${sexPrefix[sex]} ${bandFor(age)}`;
}
