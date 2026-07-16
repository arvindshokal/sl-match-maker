import { Navigate, Outlet } from 'react-router-dom';
import { Spinner } from './Loader';
import { useAuthStore } from '../store/authStore';

export function ProtectedRoute({ roles }) {
  const { user, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-primary">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    const fallback = user.role === 'superadmin' ? '/superadmin' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
