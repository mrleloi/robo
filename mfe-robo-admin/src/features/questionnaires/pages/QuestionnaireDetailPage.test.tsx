import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import QuestionnaireDetailPage from './QuestionnaireDetailPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useParams: () => ({ id: 'q-1' }),
  useNavigate: () => vi.fn(),
}));

vi.mock('../hooks/useQuestionnaires', () => ({
  useQuestionnaireQuestions: () => ({
    data: [],
    isLoading: false,
  }),
}));

describe('QuestionnaireDetailPage', () => {
  it('renders without crashing', () => {
    render(<QuestionnaireDetailPage />);
    expect(screen.getByText('Questions')).toBeInTheDocument();
  });
});
