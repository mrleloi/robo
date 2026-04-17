import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { ImportInstrumentsModal } from './ImportInstrumentsModal';

describe('ImportInstrumentsModal', () => {
  it('renders without crashing when closed', () => {
    renderWithProviders(
      <ImportInstrumentsModal isOpen={false} onClose={vi.fn()} onImport={vi.fn()} />,
    );
  });
});
