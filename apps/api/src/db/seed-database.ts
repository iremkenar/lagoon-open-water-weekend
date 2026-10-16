import {
  assertSessionsFitEvent,
  type Course,
  type Entrant,
  type EventInfo,
  type Result,
  type Session,
  type UntimedFinisher,
} from '@lagoon/shared';
import { courses, entrants, event, results, sessions, untimedFinishers } from '../seed';
import type { AppDatabase } from './open';
import * as tables from './schema';

export interface SeedData {
  event: EventInfo;
  sessions: Session[];
  courses: Course[];
  entrants: Entrant[];
  results: Result[];
  untimedFinishers: UntimedFinisher[];
}

export const seedData: SeedData = { event, sessions, courses, entrants, results, untimedFinishers };

export function seedDatabase(db: AppDatabase, data: SeedData = seedData): boolean {
  assertSessionsFitEvent(data.event, data.sessions);
  return db.transaction((tx) => {
    if (tx.select({ id: tables.event.id }).from(tables.event).get() !== undefined) return false;
    tx.insert(tables.event)
      .values({
        id: 1,
        name: data.event.name,
        timeZone: data.event.timeZone,
        friday: data.event.days.friday,
        saturday: data.event.days.saturday,
        sunday: data.event.days.sunday,
        registrationCloses: data.event.keyDates.registrationCloses,
        startListsPublished: data.event.keyDates.startListsPublished,
      })
      .run();
    data.courses.forEach((course, position) => {
      tx.insert(tables.courses)
        .values({
          id: course.id,
          position,
          titleTr: course.title.tr,
          titleEn: course.title.en,
          descriptionTr: course.description.tr,
          descriptionEn: course.description.en,
          startLocationTr: course.startLocation.tr,
          startLocationEn: course.startLocation.en,
          finishLocationTr: course.finishLocation.tr,
          finishLocationEn: course.finishLocation.en,
          distanceMeters: course.distanceMeters,
          timeLimitSeconds: course.timeLimitSeconds,
          minimumAge: course.minimumAge,
          maximumAge: course.maximumAge,
          mandatoryBuoy: course.mandatoryBuoy,
          timed: course.timed,
          teams: course.teams,
        })
        .run();
    });
    data.sessions.forEach((session, position) => {
      tx.insert(tables.scheduleSessions)
        .values({
          id: session.id,
          position,
          day: session.day,
          time: session.time,
          titleTr: session.title.tr,
          titleEn: session.title.en,
          locationTr: session.location.tr,
          locationEn: session.location.en,
          courseId: session.courseId,
        })
        .run();
    });
    for (const entrant of data.entrants) tx.insert(tables.entrants).values(entrant).run();
    for (const result of data.results) tx.insert(tables.results).values(result).run();
    for (const finisher of data.untimedFinishers) {
      tx.insert(tables.untimedFinishers).values(finisher).run();
    }
    return true;
  });
}
