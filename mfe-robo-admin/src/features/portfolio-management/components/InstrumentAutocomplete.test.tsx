import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { InstrumentAutocomplete } from './InstrumentAutocomplete';

vi.mock('../../instruments/hooks/useInstruments', () => ({
  useInstruments: () => ({ data: { data: [] }, isLoading: false }),
}));

describe('InstrumentAutocomplete', () => {
  it('renders input field', () => {
    render(<InstrumentAutocomplete onSelect={vi.fn()} />);
    expect(screen.getByPlaceholderText('Search instruments...')).toBeInTheDocument();
  });
});
