import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FormModal } from './FormModal';

describe('FormModal', () => {
  it('renders title and children when open', () => {
    render(
      <FormModal isOpen={true} onClose={vi.fn()} title="Create Item" onSubmit={vi.fn()}>
        <input data-testid="form-input" />
      </FormModal>,
    );
    expect(screen.getByText('Create Item')).toBeInTheDocument();
    expect(screen.getByTestId('form-input')).toBeInTheDocument();
  });

  it('renders default submit label', () => {
    render(
      <FormModal isOpen={true} onClose={vi.fn()} title="Test" onSubmit={vi.fn()}>
        <div>Form</div>
      </FormModal>,
    );
    expect(screen.getByText('Save')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  it('renders custom submit label', () => {
    render(
      <FormModal
        isOpen={true}
        onClose={vi.fn()}
        title="Test"
        onSubmit={vi.fn()}
        submitLabel="Create"
      >
        <div>Form</div>
      </FormModal>,
    );
    expect(screen.getByText('Create')).toBeInTheDocument();
  });
});
