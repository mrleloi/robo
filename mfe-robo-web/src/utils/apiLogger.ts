export async function withApiLog<T>(label: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error(`${label} failed:`, error);
    throw error;
  }
}
