import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProfileComparisonView } from './ProfileComparisonView';

describe('ProfileComparisonView', () => {
  it('renders without data', () => {
    render(<ProfileComparisonView />);
    expect(screen.getByText('Previous Responses')).toBeInTheDocument();
    expect(screen.getByText('New Responses')).toBeInTheDocument();
  });

  it('renders with data and questionnaire goal', () => {
    render(
      <ProfileComparisonView
        previousResponses={{ age: 30, income: 'High' }}
        newResponses={{ age: 31, income: 'Medium' }}
        questionnaireGoal="Risk Assessment"
      />,
    );
    expect(screen.getByText(/Risk Assessment/)).toBeInTheDocument();
  });
});
