/**
 * Format a user's first and last name into a single display string.
 * Returns undefined if no user is provided.
 */
export function formatUserName(
  user?: { firstName?: string; lastName?: string } | null,
): string | undefined {
  if (!user) {
    return undefined;
  }
  return `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
}
