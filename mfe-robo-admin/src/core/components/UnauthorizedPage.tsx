import { Button } from '@heroui/react';
import { ShieldX } from 'lucide-react';
import { useNavigate } from 'react-router';

export function UnauthorizedPage() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <ShieldX className="w-16 h-16 text-danger" />
      <h1 className="text-2xl font-semibold">Access Denied</h1>
      <p className="text-muted-foreground">You don&apos;t have permission to access this page.</p>
      <Button variant="primary" onPress={() => navigate('/dashboard')}>
        Back to Dashboard
      </Button>
    </div>
  );
}
