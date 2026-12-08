import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// NavBar renders at the top of every page.
// It uses React Router's <Link> so navigation never causes a full page reload.
function NavBar() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();           // clear auth state and localStorage
    navigate('/');      // redirect to login page
  }

  return (
    <nav className="navbar">
      {/* Brand / logo */}
      <div className="navbar-brand">
        <Link to="/">🏥 MediSlot</Link>
      </div>

      {/* Navigation links – only shown when logged in */}
      <div className="navbar-links">
        {token && (
          <>
            {/* Every logged-in user can see their appointments */}
            <Link to="/my-appointments">My Appointments</Link>

            {/* Book link is shown for patients (not doctors) */}
            {role !== 'doctor' && (
              <Link to="/book">Book Appointment</Link>
            )}

            {/* Doctor panel link is shown only for doctors */}
            {role === 'doctor' && (
              <Link to="/doctor">Doctor Panel</Link>
            )}

            {/* Logout button */}
            <button onClick={handleLogout} className="btn-logout">
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default NavBar;
