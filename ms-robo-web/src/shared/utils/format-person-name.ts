/**
 * Formats a person's full name from first and last name components.
 * @param firstName - The person's first name (may be undefined/null/empty)
 * @param lastName - The person's last name (may be undefined/null/empty)
 * @returns Formatted full name, or undefined if both names are empty
 */
export function formatPersonName(
  firstName?: string | null,
  lastName?: string | null,
): string | undefined {
  const first = firstName?.trim() ?? '';
  const last = lastName?.trim() ?? '';

  const fullName = `${first} ${last}`.trim();
  return fullName || undefined;
}
