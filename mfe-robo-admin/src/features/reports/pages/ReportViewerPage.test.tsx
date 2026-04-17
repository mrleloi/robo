import { render } from '@testing-library/react';
import { describe, it, vi } from 'vitest';

import ReportViewerPage from './ReportViewerPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useParams: () => ({ reportType: 'client-summary' }),
  useNavigate: () => vi.fn(),
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('ReportViewerPage', () => {
  it('renders without crashing', () => {
    render(<ReportViewerPage />);
  });
});
