import { Button } from '@heroui/react';
import { FileQuestion } from 'lucide-react';
import { useNavigate } from 'react-router';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <FileQuestion className="w-16 h-16 text-muted-foreground" />
      <h1 className="text-2xl font-semibold">Page Not Found</h1>
      <p className="text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist.</p>
      <Button variant="primary" onPress={() => navigate('/dashboard')}>
        Back to Dashboard
      </Button>
    </div>
  );
}
