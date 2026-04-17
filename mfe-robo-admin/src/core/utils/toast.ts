import { toast } from 'sonner';

export function showSuccess(message: string) {
  toast.success(message);
}

export function showError(error: unknown) {
  const message = error instanceof Error ? error.message : 'An unexpected error occurred';
  toast.error(message);
}

export { toast };
