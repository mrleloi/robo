import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RequestHistoryTab } from './RequestHistoryTab';

describe('RequestHistoryTab', () => {
  it('renders without crashing', () => {
    render(<RequestHistoryTab />);
    expect(screen.getByText('Request History')).toBeInTheDocument();
  });
});
