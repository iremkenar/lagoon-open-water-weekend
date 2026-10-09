import { matchResultStatus, type RouterOutputs } from '@lagoon/router';
import { trpc } from '../lib/trpc';

// Rendered per request so the page reflects whatever apps/api returns right now.
export const dynamic = 'force-dynamic';

type Session = RouterOutputs['schedule']['list'][number];
type Result = RouterOutputs['results']['list'][number];

const courses = ['1500m', '3km', '6km'];

function statusLabel(result: Result): string {
  return matchResultStatus(result.status, {
    finished: () =>
      result.finishSeconds === null
        ? 'finished, time missing'
        : `finished in ${result.finishSeconds} s`,
    DNF: () => 'did not finish',
    DNS: () => 'did not start',
    DSQ: () => 'disqualified',
  });
}

function sessionLine(s: Session): string {
  return `${s.time ?? 'time to be announced'} ${s.title} at ${s.location}`;
}

export default async function HomePage() {
  const sessions = await trpc.schedule.list.query({});
  const results = await Promise.all(
    courses.map(async (courseId) => ({
      courseId,
      rows: await trpc.results.list.query({ courseId }),
    })),
  );

  return (
    <>
      <h1>Lagoon Open Water Weekend</h1>
      <p>Demo only. This is not a timing or safety system.</p>
      <h2>Schedule</h2>
      <ul>
        {sessions.map((s) => (
          <li key={s.id}>
            {s.day}: {sessionLine(s)}
          </li>
        ))}
      </ul>
      <h2>Results</h2>
      {results.map(({ courseId, rows }) => (
        <section key={courseId}>
          <h3>{courseId}</h3>
          <ul>
            {rows.map((r) => (
              <li key={r.bib}>
                #{r.bib} {r.name}: {statusLabel(r)}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
