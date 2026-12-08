import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, Calendar, LogOut, Stethoscope, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logout();
    navigate('/');
  }

  const isActive = (path) => location.pathname === path;

  // Build initials from user name or role
  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : role === 'doctor' ? 'DR' : 'PT';

  const displayName = user?.name || (role === 'doctor' ? 'Doctor' : 'Patient');

  return (
    <nav className="navbar">
      {/* Brand */}
      <div className="navbar-brand">
        <Link to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'}>
          <div className="brand-icon">
            <Activity size={18} color="#fff" strokeWidth={2.5} />
          </div>
          MediSlot
        </Link>
      </div>

      {/* Links + user controls – only when authenticated */}
      {token && (
        <div className="navbar-links">
          {/* Patient nav */}
          {role !== 'doctor' && (
            <>
              <Link
                to="/my-appointments"
                className={`nav-link${isActive('/my-appointments') ? ' active' : ''}`}
              >
                <Calendar size={15} />
                My Appointments
              </Link>
              <Link
                to="/book"
                className={`nav-link${isActive('/book') ? ' active' : ''}`}
              >
                <Stethoscope size={15} />
                Book Appointment
              </Link>
            </>
          )}

          {/* Doctor nav */}
          {role === 'doctor' && (
            <Link
              to="/doctor"
              className={`nav-link${isActive('/doctor') ? ' active' : ''}`}
            >
              <Stethoscope size={15} />
              Doctor Panel
            </Link>
          )}

          <div className="nav-divider" />

          {/* User badge */}
          <div className="nav-user-badge">
            <div className="nav-avatar">{initials}</div>
            <span className="nav-user-name">{displayName}</span>
          </div>

          {/* Logout */}
          <button onClick={handleLogout} className="btn-logout">
            <LogOut size={14} />
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}

export default NavBar;
