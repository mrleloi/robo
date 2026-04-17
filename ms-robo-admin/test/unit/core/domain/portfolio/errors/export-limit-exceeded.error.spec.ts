import { ExportLimitExceededError } from '@core/domain/portfolio/errors/export-limit-exceeded.error';

describe('ExportLimitExceededError', () => {
  it('carries EXPORT_LIMIT_EXCEEDED code and a descriptive message', () => {
    const error = new ExportLimitExceededError(15000, 10000);

    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('EXPORT_LIMIT_EXCEEDED');
    expect(error.message).toContain('15000');
    expect(error.message).toContain('10000');
  });
});
