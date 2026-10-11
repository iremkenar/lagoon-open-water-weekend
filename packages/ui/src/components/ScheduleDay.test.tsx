import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScheduleDay, type ScheduleItem } from './ScheduleDay';

const items: ScheduleItem[] = [
  {
    id: 'a',
    timeText: '08:30 (Türkiye time)',
    dateTime: '2027-05-29T08:30:00+03:00',
    title: '1.5 km swim',
    location: 'Beach No. 1',
    href: '/en/courses/1500m',
  },
  {
    id: 'b',
    timeText: 'Time to be announced',
    title: 'Pasta night',
    location: 'Beach No. 1',
  },
];

describe('ScheduleDay', () => {
  it('is a region named by the day heading', () => {
    render(<ScheduleDay heading="Saturday 29 May" items={items} />);
    expect(screen.getByRole('region', { name: 'Saturday 29 May' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Saturday 29 May' })).toBeTruthy();
  });

  it('lists the sessions in the order given', () => {
    render(<ScheduleDay heading="Saturday" items={items} />);
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getAllByRole('listitem')[0]?.textContent).toContain('1.5 km swim');
  });

  it('marks a timed session up with a time element carrying the offset', () => {
    const { container } = render(<ScheduleDay heading="Saturday" items={items} />);
    const time = container.querySelector('time');
    expect(time?.getAttribute('datetime')).toBe('2027-05-29T08:30:00+03:00');
    expect(time?.textContent).toBe('08:30 (Türkiye time)');
  });

  it('shows the fallback text for a session without a time, with no time element', () => {
    const { container } = render(<ScheduleDay heading="Saturday" items={items} />);
    expect(container.querySelectorAll('time')).toHaveLength(1);
    expect(screen.getByText('Time to be announced')).toBeTruthy();
  });

  it('links a session to its course only when it has one', () => {
    render(<ScheduleDay heading="Saturday" items={items} />);
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute('href')).toBe('/en/courses/1500m');
    expect(links[0]?.textContent).toBe('1.5 km swim');
  });

  it('gives the course link a touch target of at least 44 px', () => {
    render(<ScheduleDay heading="Saturday" items={items} />);
    expect(screen.getByRole('link').className).toContain('min-h-(--lg-space-touch)');
  });

  it('shows where each session takes place', () => {
    render(<ScheduleDay heading="Saturday" items={items} />);
    expect(screen.getAllByText('Beach No. 1')).toHaveLength(2);
  });

  it('shows the given message instead of an empty list when the day has no sessions', () => {
    render(<ScheduleDay heading="Friday" emptyLabel="No sessions on this day" items={[]} />);
    expect(screen.getByText('No sessions on this day')).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByRole('region', { name: 'Friday' })).toBeTruthy();
  });

  it('does not show the message when the day has sessions', () => {
    render(<ScheduleDay heading="Friday" emptyLabel="No sessions on this day" items={items} />);
    expect(screen.queryByText('No sessions on this day')).toBeNull();
  });

  it('uses the given heading level', () => {
    render(<ScheduleDay heading="Saturday" headingLevel={3} items={items} />);
    expect(screen.getByRole('heading', { level: 3 })).toBeTruthy();
  });
});
