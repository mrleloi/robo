import { renderWithProviders } from '@/test/utils/render';
import { describe, it, vi } from 'vitest';

import { ParameterEditModal } from './ParameterEditModal';

vi.mock('../hooks/useSettings', () => ({
  useUpdateParameter: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('ParameterEditModal', () => {
  it('renders without crashing when closed', () => {
    renderWithProviders(<ParameterEditModal isOpen={false} onClose={vi.fn()} parameter={null} />);
  });
});
