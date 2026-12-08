import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';

export function ProtectedRoute({ children, requireAdmin = false, memberOnly = false }) {
  const { isAuthenticated, isAdmin, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying your Christmas invitation..." />;
  }

  if (!isAuthenticated || (profile?.account_status && profile.account_status !== 'active')) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  if (memberOnly && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
