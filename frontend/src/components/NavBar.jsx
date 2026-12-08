import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, Calendar, LogOut, Stethoscope,
  Users, LayoutDashboard, ClipboardList, Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  function handleLogout() {
    logout();
    navigate('/');
  }

  const isActive = (path) => location.pathname === path;

  // Build initials from user name or role fallback
  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : role === 'doctor' ? 'DR' : role === 'admin' ? 'AD' : 'PT';

  const displayName = user?.name || (role === 'doctor' ? 'Doctor' : role === 'admin' ? 'Admin' : 'Patient');

  // Role badge colour
  const roleBadgeClass =
    role === 'admin'  ? 'role-badge-admin' :
    role === 'doctor' ? 'role-badge-doctor' :
                        'role-badge-patient';

  return (
    <nav className="navbar">
      {/* ── Brand ── */}
      <div className="navbar-brand">
        <Link to={
          !token ? '/' :
          role === 'admin'  ? '/admin' :
          role === 'doctor' ? '/doctor' :
          '/my-appointments'
        }>
          <div className="brand-icon">
            <Activity size={18} color="#fff" strokeWidth={2.5} />
          </div>
          MediSlot
        </Link>
      </div>

      {/* ── Links + user controls – only when authenticated ── */}
      {token && (
        <div className="navbar-links">

          {/* ── Patient navigation ── */}
          {role === 'patient' && (
            <>
              <Link to="/my-appointments" className={`nav-link${isActive('/my-appointments') ? ' active' : ''}`}>
                <Calendar size={15} />
                My Appointments
              </Link>
              <Link to="/book" className={`nav-link${isActive('/book') ? ' active' : ''}`}>
                <Stethoscope size={15} />
                Book Appointment
              </Link>
            </>
          )}

          {/* ── Doctor navigation ── */}
          {role === 'doctor' && (
            <Link to="/doctor" className={`nav-link${isActive('/doctor') ? ' active' : ''}`}>
              <LayoutDashboard size={15} />
              Doctor Dashboard
            </Link>
          )}

          {/* ── Admin navigation ── */}
          {role === 'admin' && (
            <>
              <Link to="/admin" className={`nav-link${isActive('/admin') ? ' active' : ''}`}>
                <LayoutDashboard size={15} />
                Dashboard
              </Link>
              <Link to="/admin" className={`nav-link${isActive('/admin') && location.search === '?tab=doctors' ? ' active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/admin?tab=doctors'); }}>
                <Stethoscope size={15} />
                Doctors
              </Link>
              <Link to="/admin" className={`nav-link${isActive('/admin') && location.search === '?tab=patients' ? ' active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/admin?tab=patients'); }}>
                <Users size={15} />
                Patients
              </Link>
              <Link to="/admin" className={`nav-link${isActive('/admin') && location.search === '?tab=appointments' ? ' active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/admin?tab=appointments'); }}>
                <ClipboardList size={15} />
                Appointments
              </Link>
            </>
          )}

          <div className="nav-divider" />

          {/* ── User badge with role pill ── */}
          <div className="nav-user-badge">
            <div className="nav-avatar">{initials}</div>
            <span className="nav-user-name">{displayName}</span>
            <span className={`nav-role-pill ${roleBadgeClass}`}>{role}</span>
          </div>

          {/* ── Logout ── */}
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
