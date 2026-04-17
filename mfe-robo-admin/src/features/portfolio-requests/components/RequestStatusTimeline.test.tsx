import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RequestStatusTimeline } from './RequestStatusTimeline';

describe('RequestStatusTimeline', () => {
  it('renders pending_approval status', () => {
    render(<RequestStatusTimeline status="pending_approval" />);
    expect(screen.getByText('Pending Approval')).toBeInTheDocument();
  });

  it('renders rejected status', () => {
    render(<RequestStatusTimeline status="rejected" />);
    expect(screen.getByText('Rejected')).toBeInTheDocument();
  });

  it('renders cancelled status', () => {
    render(<RequestStatusTimeline status="cancelled" />);
    expect(screen.getByText('Pending Confirmation')).toBeInTheDocument();
  });

  it('renders completed status as approved step', () => {
    render(<RequestStatusTimeline status="completed" />);
    expect(screen.getByText('Approved')).toBeInTheDocument();
  });
});
