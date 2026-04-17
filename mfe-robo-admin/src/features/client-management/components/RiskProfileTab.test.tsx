import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RiskProfileTab } from './RiskProfileTab';

describe('RiskProfileTab', () => {
  it('renders without crashing', () => {
    render(<RiskProfileTab />);
    expect(screen.getByText('Risk Profile')).toBeInTheDocument();
  });
});
