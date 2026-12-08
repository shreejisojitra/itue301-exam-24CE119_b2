import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// ProtectedRoute wraps any page that requires a logged-in user.
// Props:
//   children  – the page component to render if access is allowed
//   requiredRole – optional; if provided, the user's role must match (e.g. 'doctor')
function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  // No token → user is not logged in → send to login page
  if (!token) {
    return <Navigate to="/" replace />;
  }

  // A required role was specified but the logged-in user has a different role
  if (requiredRole && role !== requiredRole) {
    // Patients/admins trying to reach /doctor are sent to their appointments page
    return <Navigate to="/my-appointments" replace />;
  }

  // All checks passed – render the actual page
  return children;
}

export default ProtectedRoute;
