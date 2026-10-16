import { sql, type SQL } from 'drizzle-orm';
import { check, integer, sqliteTable, text, type AnySQLiteColumn } from 'drizzle-orm/sqlite-core';

export const days = ['friday', 'saturday', 'sunday'] as const;
export const sexes = ['women', 'men'] as const;
export const resultStatuses = ['finished', 'DNF', 'DNS', 'DSQ', 'OTL'] as const;

function oneOf(column: AnySQLiteColumn, values: readonly string[]): SQL {
  return sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(', '))})`;
}

export const event = sqliteTable(
  'event',
  {
    id: integer('id').primaryKey(),
    name: text('name').notNull(),
    timeZone: text('time_zone').notNull(),
    friday: text('friday').notNull(),
    saturday: text('saturday').notNull(),
    sunday: text('sunday').notNull(),
    registrationCloses: text('registration_closes').notNull(),
    startListsPublished: text('start_lists_published').notNull(),
  },
  (table) => [check('event_single_row', sql`${table.id} = 1`)],
);

export const courses = sqliteTable('courses', {
  id: text('id').primaryKey(),
  position: integer('position').notNull(),
  titleTr: text('title_tr').notNull(),
  titleEn: text('title_en').notNull(),
  descriptionTr: text('description_tr').notNull(),
  descriptionEn: text('description_en').notNull(),
  startLocationTr: text('start_location_tr').notNull(),
  startLocationEn: text('start_location_en').notNull(),
  finishLocationTr: text('finish_location_tr').notNull(),
  finishLocationEn: text('finish_location_en').notNull(),
  distanceMeters: integer('distance_meters').notNull(),
  timeLimitSeconds: integer('time_limit_seconds'),
  minimumAge: integer('minimum_age').notNull(),
  maximumAge: integer('maximum_age'),
  mandatoryBuoy: integer('mandatory_buoy', { mode: 'boolean' }).notNull(),
  timed: integer('timed', { mode: 'boolean' }).notNull(),
  teams: integer('teams', { mode: 'boolean' }).notNull(),
});

export const scheduleSessions = sqliteTable(
  'schedule_sessions',
  {
    id: text('id').primaryKey(),
    position: integer('position').notNull(),
    day: text('day', { enum: days }).notNull(),
    time: text('time'),
    titleTr: text('title_tr').notNull(),
    titleEn: text('title_en').notNull(),
    locationTr: text('location_tr').notNull(),
    locationEn: text('location_en').notNull(),
    courseId: text('course_id').references(() => courses.id),
  },
  (table) => [check('schedule_sessions_day', oneOf(table.day, days))],
);

export const entrants = sqliteTable(
  'entrants',
  {
    bib: integer('bib').primaryKey(),
    name: text('name').notNull(),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id),
    sex: text('sex', { enum: sexes }).notNull(),
    age: integer('age').notNull(),
  },
  (table) => [
    check('entrants_sex', oneOf(table.sex, sexes)),
    check('entrants_age', sql`${table.age} between 0 and 120`),
  ],
);

export const results = sqliteTable(
  'results',
  {
    bib: integer('bib')
      .primaryKey()
      .references(() => entrants.bib),
    name: text('name').notNull(),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id),
    status: text('status', { enum: resultStatuses }).notNull(),
    finishSeconds: integer('finish_seconds'),
  },
  (table) => [
    check('results_status', oneOf(table.status, resultStatuses)),
    check(
      'results_finish_time',
      sql`(${table.status} = 'finished') = (${table.finishSeconds} is not null)`,
    ),
    check(
      'results_finish_seconds',
      sql`${table.finishSeconds} is null or ${table.finishSeconds} >= 0`,
    ),
  ],
);

export const untimedFinishers = sqliteTable('untimed_finishers', {
  bib: integer('bib')
    .primaryKey()
    .references(() => entrants.bib),
  courseId: text('course_id')
    .notNull()
    .references(() => courses.id),
});

export * from './auth-schema';
