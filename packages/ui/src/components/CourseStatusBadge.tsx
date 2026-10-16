import type { CourseStatus } from '@lagoon/shared';
import type { ReactNode } from 'react';
import { Badge, type BadgeTone } from './Badge';

export interface CourseStatusBadgeProps {
  status: CourseStatus;
  labels: Record<CourseStatus, string>;
}

const iconProps = {
  'aria-hidden': true,
  focusable: false,
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
} as const;

const appearance: Record<CourseStatus, { tone: BadgeTone; icon: ReactNode }> = {
  upcoming: { tone: 'neutral', icon: <circle cx="8" cy="8" r="5.5" /> },
  'in-progress': { tone: 'accent', icon: <circle cx="8" cy="8" r="5.5" fill="currentColor" /> },
  finished: { tone: 'neutral', icon: <path d="M3 8.5l3.2 3.2L13 4.8" /> },
};

export function CourseStatusBadge({ status, labels }: CourseStatusBadgeProps) {
  const { tone, icon } = appearance[status];
  return (
    <Badge tone={tone}>
      <svg {...iconProps}>{icon}</svg>
      {labels[status]}
    </Badge>
  );
}
