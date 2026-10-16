import type {
  Course,
  Entrant,
  EventInfo,
  Result,
  Session,
  Store,
  UntimedFinisher,
} from '@lagoon/shared';
import { asc, eq } from 'drizzle-orm';
import type { AppDatabase } from './db/open';
import * as tables from './db/schema';

type EventRow = typeof tables.event.$inferSelect;
type CourseRow = typeof tables.courses.$inferSelect;
type SessionRow = typeof tables.scheduleSessions.$inferSelect;

function toEvent(row: EventRow): EventInfo {
  return {
    name: row.name,
    timeZone: row.timeZone,
    days: { friday: row.friday, saturday: row.saturday, sunday: row.sunday },
    keyDates: {
      registrationCloses: row.registrationCloses,
      startListsPublished: row.startListsPublished,
    },
  };
}

function toCourse(row: CourseRow): Course {
  return {
    id: row.id,
    title: { tr: row.titleTr, en: row.titleEn },
    description: { tr: row.descriptionTr, en: row.descriptionEn },
    startLocation: { tr: row.startLocationTr, en: row.startLocationEn },
    finishLocation: { tr: row.finishLocationTr, en: row.finishLocationEn },
    distanceMeters: row.distanceMeters,
    timeLimitSeconds: row.timeLimitSeconds,
    minimumAge: row.minimumAge,
    maximumAge: row.maximumAge,
    mandatoryBuoy: row.mandatoryBuoy,
    timed: row.timed,
    teams: row.teams,
  };
}

function toSession(row: SessionRow): Session {
  return {
    id: row.id,
    day: row.day,
    time: row.time,
    title: { tr: row.titleTr, en: row.titleEn },
    location: { tr: row.locationTr, en: row.locationEn },
    courseId: row.courseId,
  };
}

export function createStore(db: AppDatabase): Store {
  return {
    getEvent: () => {
      const row = db.select().from(tables.event).get();
      if (row === undefined) throw new Error('The database has no event');
      return toEvent(row);
    },
    listCourses: () =>
      db.select().from(tables.courses).orderBy(asc(tables.courses.position)).all().map(toCourse),
    listSessions: () =>
      db
        .select()
        .from(tables.scheduleSessions)
        .orderBy(asc(tables.scheduleSessions.position))
        .all()
        .map(toSession),
    listResults: (): Result[] =>
      db.select().from(tables.results).orderBy(asc(tables.results.bib)).all(),
    listEntrants: (): Entrant[] =>
      db.select().from(tables.entrants).orderBy(asc(tables.entrants.bib)).all(),
    listUntimedFinishers: (): UntimedFinisher[] =>
      db.select().from(tables.untimedFinishers).orderBy(asc(tables.untimedFinishers.bib)).all(),
    updateEntrant: (entrant) =>
      db
        .update(tables.entrants)
        .set({
          name: entrant.name,
          courseId: entrant.courseId,
          sex: entrant.sex,
          age: entrant.age,
        })
        .where(eq(tables.entrants.bib, entrant.bib))
        .run().changes > 0,
    updateResult: (result) =>
      db
        .update(tables.results)
        .set({
          name: result.name,
          courseId: result.courseId,
          status: result.status,
          finishSeconds: result.finishSeconds,
        })
        .where(eq(tables.results.bib, result.bib))
        .run().changes > 0,
  };
}
