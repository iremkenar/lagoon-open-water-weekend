import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { courseStatusSchema, type CourseStatus } from '@lagoon/router';
import { CourseStatusBadge } from './CourseStatusBadge';

const labels: Record<CourseStatus, string> = {
  upcoming: 'Upcoming',
  'in-progress': 'In progress',
  finished: 'Finished',
};

describe('CourseStatusBadge', () => {
  it.each(courseStatusSchema.options)('shows the text label for %s', (status) => {
    render(<CourseStatusBadge status={status} labels={labels} />);
    expect(screen.getByText(labels[status])).toBeTruthy();
  });

  it.each(courseStatusSchema.options)('does not rely on colour alone for %s', (status) => {
    const { container } = render(<CourseStatusBadge status={status} labels={labels} />);
    const icon = container.querySelector('svg');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(icon?.getAttribute('focusable')).toBe('false');
  });

  it('draws a different icon for each state', () => {
    const shapes = courseStatusSchema.options.map((status) => {
      const { container, unmount } = render(<CourseStatusBadge status={status} labels={labels} />);
      const shape = container.querySelector('svg')?.innerHTML ?? '';
      unmount();
      return shape;
    });
    expect(new Set(shapes).size).toBe(3);
  });

  it('highlights only the race in progress with the accent fill', () => {
    const toneOf = (status: CourseStatus) => {
      const { container, unmount } = render(<CourseStatusBadge status={status} labels={labels} />);
      const accent = (container.firstElementChild?.className ?? '').includes('bg-accent');
      unmount();
      return accent;
    };
    expect(toneOf('in-progress')).toBe(true);
    expect(toneOf('upcoming')).toBe(false);
    expect(toneOf('finished')).toBe(false);
  });

  it('uses a polite status role only when asked, so lists are not noisy', () => {
    const { container } = render(<CourseStatusBadge status="upcoming" labels={labels} />);
    expect(container.querySelector('[role]')).toBeNull();
  });
});
