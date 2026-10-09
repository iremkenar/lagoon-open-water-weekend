import { type RouterOutputs } from '@lagoon/router';
import { trpc } from '../lib/trpc';

export const dynamic = 'force-dynamic';

type Session = RouterOutputs['schedule']['list'][number];

const courses = ['1500m', '3km', '6km'];

function SessionRow({ session }: { session: Session }) {
  return (
    <tr>
      <td>{session.day}</td>
      <td>{session.time ?? '-'}</td>
      <td>{session.title}</td>
      <td>{session.location}</td>
    </tr>
  );
}

export default async function CmsHomePage() {
  const sessions = await trpc.schedule.list.query({});
  const counts = await Promise.all(
    courses.map(async (courseId) => ({
      courseId,
      total: (await trpc.results.list.query({ courseId })).length,
    })),
  );

  return (
    <>
      <h1>Lagoon CMS</h1>
      <p>Read-only view of the data served by the API.</p>
      <h2>Schedule</h2>
      <table>
        <thead>
          <tr>
            <th>Day</th>
            <th>Time</th>
            <th>Session</th>
            <th>Location</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s) => (
            <SessionRow key={s.id} session={s} />
          ))}
        </tbody>
      </table>
      <h2>Result records per course</h2>
      <ul>
        {counts.map((c) => (
          <li key={c.courseId}>
            {c.courseId}: {c.total}
          </li>
        ))}
      </ul>
    </>
  );
}
