import { assertNever } from '@lagoon/shared';
import { lineDash, pointShape, type LineKind, type PointKind } from '../../lib/course-maps';

const marker = 'fill-fg-inverse stroke-surface-inverse';

export function MarkerShape({ kind }: { kind: PointKind }) {
  const shape = pointShape[kind];
  switch (shape) {
    case 'square':
      return (
        <rect
          data-shape="square"
          x={-6}
          y={-6}
          width={12}
          height={12}
          strokeWidth={3}
          className={marker}
        />
      );
    case 'flag':
      return (
        <g data-shape="flag">
          <line x1={-5} y1={-8} x2={-5} y2={8} strokeWidth={5} className="stroke-surface-inverse" />
          <line x1={-5} y1={-8} x2={-5} y2={8} strokeWidth={2} className="stroke-fg-inverse" />
          <polygon points="-5,-8 8,-3 -5,2" strokeWidth={2} className={marker} />
        </g>
      );
    case 'circle':
      return <circle data-shape="circle" r={6} strokeWidth={3} className={marker} />;
    case 'triangle':
      return (
        <polygon data-shape="triangle" points="0,-7 7,6 -7,6" strokeWidth={3} className={marker} />
      );
    case 'diamond':
      return (
        <polygon
          data-shape="diamond"
          points="0,-9 9,0 0,9 -9,0"
          strokeWidth={3}
          className={marker}
        />
      );
    case 'zone':
      return (
        <rect
          data-shape="zone"
          x={-24}
          y={-7}
          width={48}
          height={14}
          strokeWidth={3}
          className={marker}
        />
      );
    default:
      return assertNever(shape);
  }
}

const lineWidth: Record<LineKind, number> = { swimRoute: 3, safetyLine: 2.5, shuttle: 2.5 };
const outlineExtra = 4;

export function MapLineOutline({ kind, d }: { kind: LineKind; d: string }) {
  return (
    <path
      data-outline={kind}
      d={d}
      fill="none"
      strokeWidth={lineWidth[kind] + outlineExtra}
      strokeDasharray={lineDash[kind] ?? undefined}
      strokeLinejoin="round"
      strokeLinecap={lineDash[kind] ? 'butt' : 'round'}
      className="stroke-surface-inverse"
    />
  );
}

export function MapLine({ kind, d }: { kind: LineKind; d: string }) {
  return (
    <path
      data-line={kind}
      d={d}
      fill="none"
      strokeWidth={lineWidth[kind]}
      strokeDasharray={lineDash[kind] ?? undefined}
      strokeLinejoin="round"
      className="stroke-fg-inverse"
    />
  );
}

export function LineSample({ kind }: { kind: LineKind }) {
  const dash = lineDash[kind] ?? undefined;
  return (
    <>
      <line
        data-outline={kind}
        x1={-12}
        y1={0}
        x2={12}
        y2={0}
        strokeWidth={lineWidth[kind] + outlineExtra}
        strokeDasharray={dash}
        className="stroke-surface-inverse"
      />
      <line
        data-line={kind}
        x1={-12}
        y1={0}
        x2={12}
        y2={0}
        strokeWidth={lineWidth[kind]}
        strokeDasharray={dash}
        className="stroke-fg-inverse"
      />
    </>
  );
}
