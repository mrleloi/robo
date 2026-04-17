import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import QuestionnaireListPage from './QuestionnaireListPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useSearchParams: () => [new URLSearchParams(), vi.fn()],
}));

vi.mock('../hooks/useQuestionnaires', () => ({
  useQuestionnaires: () => ({ data: { data: [], total: 0 }, isLoading: false }),
}));

describe('QuestionnaireListPage', () => {
  it('renders page title', () => {
    render(<QuestionnaireListPage />);
    expect(screen.getByText('Questionnaires')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    render(<QuestionnaireListPage />);
    expect(screen.getByText('No questionnaires found')).toBeInTheDocument();
  });
});
