import 'server-only';
import { TRPCClientError } from '@trpc/client';
import { notFound } from 'next/navigation';
import { trpc } from './trpc';

export function getEvent() {
  return trpc.event.get.query();
}

export function getCourses() {
  return trpc.courses.list.query();
}

export function getSessions() {
  return trpc.schedule.list.query({});
}

export async function getCourse(courseId: string) {
  try {
    return await trpc.courses.byId.query({ courseId });
  } catch (error) {
    if (error instanceof TRPCClientError && error.data?.code === 'NOT_FOUND') notFound();
    throw error;
  }
}
