import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import type { UserRole } from '../../types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requiredRole 
}) => {
  const { isAuthenticated, user, isLoading } = useAuthStore();
  const location = useLocation();

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // Check role-based access
  if (requiredRole && user.role !== requiredRole) {
    // Redirect to appropriate dashboard based on user's actual role
    return <Navigate to={`/${user.role}`} replace />;
  }

  // Additional guard: if a retailer logs in but their application is still pending,
  // restrict them to the retailer dashboard only. Prevent access to other retailer
  // routes (like register, citizens, transactions) until approved.
  if (requiredRole === 'retailer' && (user as any)?.applicationStatus === 'pending') {
    const path = location.pathname || '';
    const allowed = ['/retailer', '/retailer/', '/retailer/dashboard'];
    if (!allowed.includes(path)) {
      return <Navigate to="/retailer/dashboard" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;