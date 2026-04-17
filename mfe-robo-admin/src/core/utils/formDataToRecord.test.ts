import { describe, expect, it, vi } from 'vitest';

import { formDataToRecord } from './formDataToRecord';

function createMockEvent(entries: [string, string][]) {
  const mockEvent = {
    preventDefault: vi.fn(),
    currentTarget: {} as HTMLFormElement,
  };

  const origFormData = globalThis.FormData;

  // FormData is called with `new`, so we need a constructor
  function MockFormData() {
    return {
      forEach(cb: (value: FormDataEntryValue, key: string) => void) {
        entries.forEach(([key, value]) => cb(value, key));
      },
    };
  }

  globalThis.FormData = MockFormData as unknown as typeof FormData;

  const result = formDataToRecord(mockEvent as unknown as React.SubmitEvent<HTMLFormElement>);

  globalThis.FormData = origFormData;

  return { result, mockEvent };
}

describe('formDataToRecord', () => {
  it('extracts non-empty form fields', () => {
    const { result, mockEvent } = createMockEvent([
      ['name', 'John'],
      ['email', 'john@example.com'],
      ['empty', ''],
    ]);

    expect(mockEvent.preventDefault).toHaveBeenCalled();
    expect(result).toEqual({ name: 'John', email: 'john@example.com' });
    expect(result).not.toHaveProperty('empty');
  });

  it('returns empty record when all fields are empty', () => {
    const { result } = createMockEvent([
      ['field1', ''],
      ['field2', ''],
    ]);

    expect(result).toEqual({});
  });
});
