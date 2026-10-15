import 'server-only';
import { TRPCClientError } from '@trpc/client';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { trpc } from './trpc';

async function orNotFound<T>(call: Promise<T>): Promise<T> {
  try {
    return await call;
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === 'NOT_FOUND') notFound();
    throw error;
  }
}

export const getEvent = cache(() => trpc.event.get.query());

export const getCourses = cache(() => trpc.courses.list.query());

export const getSessions = cache(() => trpc.schedule.list.query({}));

export const getCourse = cache((courseId: string) =>
  orNotFound(trpc.courses.byId.query({ courseId })),
);

export const getStandings = cache((courseId: string) =>
  orNotFound(trpc.results.standings.query({ courseId })),
);

export const getStartList = cache((courseId: string) =>
  orNotFound(trpc.startList.byCourse.query({ courseId })),
);
