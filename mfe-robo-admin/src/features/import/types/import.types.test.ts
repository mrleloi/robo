import { describe, expect, it } from 'vitest';

import { importTypeOptions } from './import.types';

describe('import.types', () => {
  it('exports importTypeOptions', () => {
    expect(importTypeOptions).toBeInstanceOf(Array);
    expect(importTypeOptions.length).toBeGreaterThan(0);
    expect(importTypeOptions[0]).toHaveProperty('label');
    expect(importTypeOptions[0]).toHaveProperty('value');
  });
});
