import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// ProtectedRoute – guards pages that require authentication and/or a specific role.
// Props:
//   children     – page component to render when access is allowed
//   requiredRole – optional string or array; if set, the user's role must match
//
// Redirect rules:
//   • Not logged in           → /  (login page)
//   • Admin visiting /doctor  → /admin
//   • Admin visiting /book or /my-appointments → /admin
//   • Doctor visiting /admin  → /doctor
//   • Patient visiting /doctor or /admin → /my-appointments

function homeFor(role) {
  if (role === 'admin')  return '/admin';
  if (role === 'doctor') return '/doctor';
  return '/my-appointments';
}

function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  // Not authenticated → login page
  if (!token) return <Navigate to="/" replace />;

  // A required role was specified and the logged-in user has a different role
  if (requiredRole) {
    const allowed = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!allowed.includes(role)) {
      return <Navigate to={homeFor(role)} replace />;
    }
  }

  return children;
}

export default ProtectedRoute;
