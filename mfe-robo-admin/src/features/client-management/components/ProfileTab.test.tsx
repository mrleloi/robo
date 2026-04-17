import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Client } from '../types/client.types';
import { ProfileTab } from './ProfileTab';

describe('ProfileTab', () => {
  const client = {
    id: '1',
    name: 'John Doe',
    shortName: 'JD',
    nric: 'S1234567A',
    gender: 'Male',
    dateOfBirth: '1990-01-01',
    status: 'active',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
  };

  it('renders client information', () => {
    render(<ProfileTab client={client as unknown as Client} />);
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('S1234567A')).toBeInTheDocument();
    expect(screen.getByText('Personal Information')).toBeInTheDocument();
  });
});
