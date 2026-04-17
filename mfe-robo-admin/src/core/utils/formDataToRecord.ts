import type { SubmitEvent } from 'react';

/**
 * Extracts non-empty form field values as a Record<string, string>.
 * Use in FormModal onSubmit handlers to avoid repeating the FormData extraction pattern.
 */
export function formDataToRecord(e: SubmitEvent<HTMLFormElement>): Record<string, string> {
  e.preventDefault();
  const formData = new FormData(e.currentTarget);
  const data: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (value) data[key] = value as string;
  });
  return data;
}
