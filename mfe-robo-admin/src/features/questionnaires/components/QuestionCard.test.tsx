import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Question } from '../types/questionnaire.types';
import { QuestionCard } from './QuestionCard';

describe('QuestionCard', () => {
  const question = {
    questionNum: 'Q1',
    displayName: 'What is your risk tolerance?',
    answerType: 'single_choice',
    questionDetail: 'Select the option that best describes your risk appetite.',
    description: 'This helps us determine your risk profile.',
    answerOptions: [
      { value: '1', label: 'Conservative', score: 1 },
      { value: '2', label: 'Moderate', score: 2 },
    ],
  };

  it('renders question details', () => {
    render(<QuestionCard question={question as unknown as Question} index={0} />);
    expect(screen.getByText('What is your risk tolerance?')).toBeInTheDocument();
    expect(screen.getByText('Q1')).toBeInTheDocument();
    expect(screen.getByText('single_choice')).toBeInTheDocument();
  });

  it('renders answer options', () => {
    render(<QuestionCard question={question as unknown as Question} index={0} />);
    expect(screen.getByText('Conservative')).toBeInTheDocument();
    expect(screen.getByText('Moderate')).toBeInTheDocument();
  });
});
