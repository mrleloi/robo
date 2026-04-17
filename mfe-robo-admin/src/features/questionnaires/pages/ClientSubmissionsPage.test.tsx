import { render } from '@testing-library/react';
import { describe, it, vi } from 'vitest';

import ClientSubmissionsPage from './ClientSubmissionsPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useParams: () => ({ id: 'q-1' }),
  useNavigate: () => vi.fn(),
}));

vi.mock('../hooks/useQuestionnaires', () => ({
  useQuestionnaireSubmissions: () => ({
    data: [],
    isLoading: false,
  }),
}));

describe('ClientSubmissionsPage', () => {
  it('renders without crashing', () => {
    render(<ClientSubmissionsPage />);
  });
});
