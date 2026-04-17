import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PortfolioTab } from './PortfolioTab';

describe('PortfolioTab', () => {
  it('renders without crashing', () => {
    render(<PortfolioTab />);
    expect(screen.getByText('Portfolio')).toBeInTheDocument();
  });
});
