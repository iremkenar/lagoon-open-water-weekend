import { assertNever } from '@lagoon/router';
import { lineDash, pointShape, type LineKind, type PointKind } from '../../lib/course-maps';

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
          strokeWidth={2}
          className="fill-fg stroke-surface-subtle"
        />
      );
    case 'flag':
      return (
        <g data-shape="flag">
          <line x1={-5} y1={-8} x2={-5} y2={8} strokeWidth={2} className="stroke-fg" />
          <polygon
            points="-5,-8 8,-3 -5,2"
            strokeWidth={1}
            className="fill-fg stroke-surface-subtle"
          />
        </g>
      );
    case 'circle':
      return (
        <circle
          data-shape="circle"
          r={6}
          strokeWidth={2}
          className="fill-fg stroke-surface-subtle"
        />
      );
    case 'triangle':
      return (
        <polygon
          data-shape="triangle"
          points="0,-7 7,6 -7,6"
          strokeWidth={2}
          className="fill-fg stroke-surface-subtle"
        />
      );
    case 'diamond':
      return (
        <polygon
          data-shape="diamond"
          points="0,-9 9,0 0,9 -9,0"
          strokeWidth={2}
          className="fill-fg stroke-surface-subtle"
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
          strokeWidth={2}
          className="fill-surface stroke-fg"
        />
      );
    default:
      return assertNever(shape);
  }
}

const lineClass: Record<LineKind, string> = {
  swimRoute: 'stroke-fg',
  safetyLine: 'stroke-border-strong',
  shuttle: 'stroke-border-strong',
};

const lineWidth: Record<LineKind, number> = { swimRoute: 3, safetyLine: 2.5, shuttle: 2.5 };

export function MapLine({ kind, d }: { kind: LineKind; d: string }) {
  return (
    <path
      data-line={kind}
      d={d}
      fill="none"
      strokeWidth={lineWidth[kind]}
      strokeDasharray={lineDash[kind] ?? undefined}
      strokeLinejoin="round"
      className={lineClass[kind]}
    />
  );
}

export function LineSample({ kind }: { kind: LineKind }) {
  return (
    <line
      data-line={kind}
      x1={-12}
      y1={0}
      x2={12}
      y2={0}
      strokeWidth={lineWidth[kind]}
      strokeDasharray={lineDash[kind] ?? undefined}
      className={lineClass[kind]}
    />
  );
}
