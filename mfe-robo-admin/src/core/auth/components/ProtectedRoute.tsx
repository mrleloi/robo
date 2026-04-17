import { useEffect } from 'react';

import { Navigate, Outlet, useLocation } from 'react-router';

import { useHasPermission } from '../hooks/useHasPermission';
import { useAuthStore } from '../store/useAuthStore';

interface ProtectedRouteProps {
  readonly permission?: string;
}

export function ProtectedRoute({ permission }: ProtectedRouteProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const location = useLocation();
  const hasPermission = useHasPermission(permission ?? '');

  useEffect(() => {
    if (!isAuthenticated && !isLoading) {
      restoreSession();
    }
  }, [isAuthenticated, isLoading, restoreSession]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (permission && !hasPermission) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
