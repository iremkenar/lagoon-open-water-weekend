import { pickLocalized, type CourseView } from '@lagoon/router';
import { getTranslations } from 'next-intl/server';
import { formatDistance, type SiteLocale } from '../../lib/format';
import {
  backdropPlacement,
  courseMaps,
  descriptionKind,
  legendEntries,
  mapBackdropFile,
  mapRules,
  mapViewBox,
  pointShape,
  type CourseMapSpec,
  type LineKind,
  type PointKind,
} from '../../lib/course-maps';
import { LineSample, MapLine, MapLineOutline, MarkerShape } from './MapMarker';

export interface CourseMapProps {
  course: CourseView;
  locale: SiteLocale;
}

const lineKinds: readonly LineKind[] = ['swimRoute', 'safetyLine', 'shuttle'];

function isLine(kind: PointKind | LineKind): kind is LineKind {
  return (lineKinds as readonly string[]).includes(kind);
}

export async function CourseMap({ course, locale }: CourseMapProps) {
  const spec: CourseMapSpec | undefined = courseMaps[course.id];
  if (!spec) return null;
  const t = await getTranslations({ locale });

  const backdrop = backdropPlacement(spec.backdrop);
  const courseTitle = pickLocalized(course.title, locale);
  const start = pickLocalized(course.startLocation, locale);
  const finish = pickLocalized(course.finishLocation, locale);
  const count = (kind: PointKind) => spec.points.filter((point) => point.kind === kind).length;
  const has = (kind: LineKind) => spec.lines.some((line) => line.kind === kind);

  const extras = [
    count('buoy') > 0 ? t('maps.extra.buoys', { count: count('buoy') }) : null,
    count('checkpoint') > 0 ? t('maps.extra.checkpoints', { count: count('checkpoint') }) : null,
    count('feeding') > 0 ? t('maps.extra.feeding') : null,
    has('safetyLine') ? t('maps.extra.safetyLine') : null,
    has('shuttle') ? t('maps.extra.shuttle') : null,
  ]
    .filter((part): part is string => part !== null)
    .join(', ');

  const values = {
    course: courseTitle,
    distance: formatDistance(course.distanceMeters, locale),
    start,
    finish,
    extras,
  };
  const descriptions = {
    loop: t('maps.desc.loop', values),
    pointToPoint: t('maps.desc.pointToPoint', values),
    relay: t('maps.desc.relay', values),
    nearShore: t('maps.desc.nearShore', values),
  };
  const description = `${descriptions[descriptionKind(spec, course)]} ${t('maps.desc.photo')}`;

  const legendText: Record<PointKind | LineKind, string> = {
    start: t('maps.legend.start', { place: start }),
    finish: t('maps.legend.finish', { place: finish }),
    buoy: t('maps.legend.buoy'),
    checkpoint: t('maps.legend.checkpoint'),
    feeding: t('maps.legend.feeding'),
    changeover: t('maps.legend.changeover'),
    swimRoute: t('maps.legend.swimRoute'),
    safetyLine: t('maps.legend.safetyLine'),
    shuttle: t('maps.legend.shuttle'),
  };
  const ruleText = { swimBuoyMandatory: t('maps.rule.swimBuoyMandatory') };

  const headingId = `map-${course.id}-heading`;
  const titleId = `map-${course.id}-title`;
  const descId = `map-${course.id}-desc`;

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <h2 id={headingId} className="font-heading text-2xl font-bold uppercase">
        {t('maps.heading')}
      </h2>
      <figure className="space-y-4">
        <svg
          role="img"
          aria-labelledby={`${titleId} ${descId}`}
          viewBox={`0 0 ${mapViewBox.width} ${mapViewBox.height}`}
          className="border-border-strong w-full max-w-3xl rounded-(--lg-radius) border"
        >
          <title id={titleId}>{t('maps.title', { course: courseTitle })}</title>
          <desc id={descId}>{description}</desc>
          <rect
            width={mapViewBox.width}
            height={mapViewBox.height}
            className="fill-surface-inverse"
          />
          <image
            data-slot="background"
            aria-hidden="true"
            href={mapBackdropFile}
            x={backdrop.x}
            y={backdrop.y}
            width={backdrop.width}
            height={backdrop.height}
            preserveAspectRatio="none"
          />
          {spec.lines.map((line) => (
            <MapLineOutline key={`outline-${line.kind}`} kind={line.kind} d={line.d} />
          ))}
          {spec.lines.map((line) => (
            <MapLine key={line.kind} kind={line.kind} d={line.d} />
          ))}
          {spec.points.map((point, index) => {
            const dx = point.dx ?? 11;
            const dy = point.dy ?? -9;
            return (
              <g key={index} data-point={index + 1} data-kind={point.kind}>
                <g transform={`translate(${point.x} ${point.y})`}>
                  <MarkerShape kind={point.kind} />
                </g>
                <text
                  x={point.x + dx}
                  y={point.y + dy}
                  fontSize={13}
                  fontWeight={700}
                  textAnchor={dx < 0 ? 'end' : 'start'}
                  strokeWidth={4}
                  paintOrder="stroke"
                  strokeLinejoin="round"
                  className="fill-fg-inverse stroke-surface-inverse"
                >
                  {index + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </figure>
      <ol aria-label={t('maps.legendLabel')} className="grid list-none gap-2 sm:grid-cols-2">
        {legendEntries(spec).map((entry) => (
          <li
            key={entry.id}
            data-kind={entry.kind}
            data-number={entry.number ?? undefined}
            className="flex items-center gap-3"
          >
            <svg
              aria-hidden="true"
              focusable="false"
              width={32}
              height={22}
              viewBox="-16 -11 32 22"
            >
              <rect
                data-chip
                x={-16}
                y={-11}
                width={32}
                height={22}
                rx={3}
                className="fill-surface-inverse"
              />
              {isLine(entry.kind) ? (
                <LineSample kind={entry.kind} />
              ) : (
                <g transform={pointShape[entry.kind] === 'zone' ? 'scale(0.55)' : undefined}>
                  <MarkerShape kind={entry.kind} />
                </g>
              )}
            </svg>
            {entry.number === null ? null : (
              <span className="font-bold tabular-nums">{entry.number}</span>
            )}
            <span>{legendText[entry.kind]}</span>
          </li>
        ))}
      </ol>
      {mapRules(course).map((rule) => (
        <p key={rule} className="max-w-prose font-bold">
          {ruleText[rule]}
        </p>
      ))}
      <p className="text-fg-muted max-w-prose">{t('maps.note')}</p>
    </section>
  );
}
