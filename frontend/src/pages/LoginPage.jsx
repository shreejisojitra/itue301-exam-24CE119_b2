import { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import {
  Activity, Mail, Lock, ArrowRight,
  Calendar, Shield, Clock, CheckCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL;

function LoginPage() {
  const { login, token, role } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  // Show a success banner if redirected here after registration
  const justRegistered = new URLSearchParams(location.search).get('registered') === '1';

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  // Already logged-in – redirect immediately
  if (token) {
    if (role === 'admin')       return <Navigate to="/admin"            replace />;
    if (role === 'doctor')      return <Navigate to="/doctor"           replace />;
    return                             <Navigate to="/my-appointments"  replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Invalid email or password. Please try again.');
      }

      login(data.user, data.token, data.user.role);

      // Redirect each role to their own dashboard
      if (data.user.role === 'admin')       navigate('/admin');
      else if (data.user.role === 'doctor') navigate('/doctor');
      else                                  navigate('/my-appointments');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-layout">

      {/* ── Left hero panel ── */}
      <div className="login-hero">
        <div className="login-hero-logo">
          <div className="login-hero-logo-icon">
            <Activity size={24} color="#fff" strokeWidth={2.5} />
          </div>
          <span>MediSlot</span>
        </div>

        <h2>Your health,<br />our priority.</h2>
        <p>
          Book appointments with trusted specialists, track your visit status
          in real time, and manage your healthcare — all in one place.
        </p>

        <div className="login-hero-features">
          <div className="hero-feature">
            <div className="hero-feature-icon"><Calendar size={16} /></div>
            Instant appointment scheduling
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon"><Clock size={16} /></div>
            Real-time queue tracking
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon"><Shield size={16} /></div>
            Secure & private health records
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon"><CheckCircle size={16} /></div>
            Video &amp; in-person consultations
          </div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="login-panel">
        <div className="login-form-container">

          <div className="login-form-header">
            <h1>Welcome back</h1>
            <p>Sign in to access your appointments and health records.</p>
          </div>

          {/* Success banner if arriving from registration */}
          {justRegistered && (
            <div className="alert alert-success">
              <CheckCircle size={15} style={{ flexShrink: 0 }} />
              Account created! Sign in to continue.
            </div>
          )}

          {error && (
            <div className="alert alert-error">
              <Shield size={15} style={{ flexShrink: 0 }} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email Address</label>
              <div className="form-control-icon">
                <Mail size={15} className="input-icon" />
                <input
                  id="email"
                  type="email"
                  className="form-control"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <div className="form-control-icon">
                <Lock size={15} className="input-icon" />
                <input
                  id="password"
                  type="password"
                  className="form-control"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary-navy"
              disabled={loading}
              style={{ marginTop: '0.5rem' }}
            >
              {loading ? (
                <>
                  <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                  Signing in…
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="demo-credentials">
            <h4>Demo Credentials</h4>
            <div className="demo-credential-item">
              <span className="demo-credential-role demo-role-patient">Patient</span>
              <span className="demo-credential-text">patient@demo.com / pass123</span>
            </div>
            <div className="demo-credential-item">
              <span className="demo-credential-role demo-role-doctor">Doctor</span>
              <span className="demo-credential-text">doctor@demo.com / pass123</span>
            </div>
            <div className="demo-credential-item">
              <span className="demo-credential-role demo-role-admin">Admin</span>
              <span className="demo-credential-text">admin@demo.com / pass123</span>
            </div>
          </div>

          {/* Register link */}
          <div className="register-signin-link">
            New to MediSlot?{' '}
            <Link to="/register">Create an account</Link>
          </div>

        </div>
      </div>
    </div>
  );
}

export default LoginPage;
