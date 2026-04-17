import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { ExportReportModal } from './ExportReportModal';

describe('ExportReportModal', () => {
  it('renders without crashing when closed', () => {
    renderWithProviders(<ExportReportModal isOpen={false} onClose={vi.fn()} onExport={vi.fn()} />);
  });
});
