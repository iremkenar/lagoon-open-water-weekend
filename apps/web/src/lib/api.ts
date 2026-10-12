import 'server-only';
import { TRPCClientError } from '@trpc/client';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { trpc } from './trpc';

export const getEvent = cache(() => trpc.event.get.query());

export const getCourses = cache(() => trpc.courses.list.query());

export const getSessions = cache(() => trpc.schedule.list.query({}));

export const getCourse = cache(async (courseId: string) => {
  try {
    return await trpc.courses.byId.query({ courseId });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === 'NOT_FOUND') notFound();
    throw error;
  }
});

export const getStandings = cache(async (courseId: string) => {
  try {
    return await trpc.results.standings.query({ courseId });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === 'NOT_FOUND') notFound();
    throw error;
  }
});

export const getStartList = cache(async (courseId: string) => {
  try {
    return await trpc.startList.byCourse.query({ courseId });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === 'NOT_FOUND') notFound();
    throw error;
  }
});
