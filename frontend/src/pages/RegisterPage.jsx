import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, Mail, Lock, User, Phone,
  ArrowRight, Stethoscope, UserRound,
  CheckCircle, Shield, AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL;

function RegisterPage() {
  const { login, token } = useAuth();
  const navigate = useNavigate();

  // Form fields
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [phone,    setPhone]    = useState('');
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [role,     setRole]     = useState('patient'); // 'patient' | 'doctor'

  // Feedback
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);

  // Already logged in → skip registration
  if (token) {
    navigate('/my-appointments');
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // Client-side validation
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Backend currently only accepts 'patient'; doctor accounts require admin setup.
        // We still send the role so the backend can support it in the future.
        body: JSON.stringify({ name, email, password, phone, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Registration failed. Please try again.');
      }

      // Auto-login: immediately POST to /login with the same credentials
      const loginRes = await fetch(`${API}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const loginData = await loginRes.json();

      if (loginRes.ok && loginData.token) {
        login(loginData.user, loginData.token, loginData.user.role);
        navigate(loginData.user.role === 'doctor' ? '/doctor' : '/my-appointments');
      } else {
        // Registration succeeded but auto-login failed → redirect to login
        navigate('/?registered=1');
      }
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

        <h2>Join MediSlot<br />in minutes.</h2>
        <p>
          Create your account and start booking appointments with
          trusted specialists — from your home or in person.
        </p>

        <div className="login-hero-features">
          <div className="hero-feature">
            <div className="hero-feature-icon">
              <UserRound size={16} />
            </div>
            Patient &amp; Doctor accounts
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon">
              <CheckCircle size={16} />
            </div>
            Instant access after sign-up
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon">
              <Shield size={16} />
            </div>
            Secure, private &amp; encrypted
          </div>
          <div className="hero-feature">
            <div className="hero-feature-icon">
              <Stethoscope size={16} />
            </div>
            Trusted healthcare specialists
          </div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="login-panel" style={{ overflowY: 'auto' }}>
        <div className="login-form-container">

          <div className="login-form-header">
            <h1>Create account</h1>
            <p>Fill in the details below to get started.</p>
          </div>

          {/* Error */}
          {error && (
            <div className="alert alert-error">
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* ── Role selector ── */}
            <div className="form-group">
              <label className="form-label">I am registering as</label>
              <div className="role-selector">
                <button
                  type="button"
                  className={`role-btn${role === 'patient' ? ' role-btn-active' : ''}`}
                  onClick={() => setRole('patient')}
                >
                  <div className="role-btn-icon">
                    <UserRound size={20} />
                  </div>
                  <div>
                    <div className="role-btn-label">Patient</div>
                    <div className="role-btn-desc">Book &amp; manage appointments</div>
                  </div>
                  {role === 'patient' && (
                    <CheckCircle size={16} className="role-btn-check" />
                  )}
                </button>

                <button
                  type="button"
                  className={`role-btn${role === 'doctor' ? ' role-btn-active' : ''}`}
                  onClick={() => setRole('doctor')}
                >
                  <div className="role-btn-icon">
                    <Stethoscope size={20} />
                  </div>
                  <div>
                    <div className="role-btn-label">Doctor</div>
                    <div className="role-btn-desc">Manage your patient queue</div>
                  </div>
                  {role === 'doctor' && (
                    <CheckCircle size={16} className="role-btn-check" />
                  )}
                </button>
              </div>

              {role === 'doctor' && (
                <div className="role-doctor-note">
                  <Shield size={13} />
                  Doctor accounts require admin approval before the Doctor Panel is activated.
                </div>
              )}
            </div>

            {/* Full name */}
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Full Name</label>
              <div className="form-control-icon">
                <User size={15} className="input-icon" />
                <input
                  id="reg-name"
                  type="text"
                  className="form-control"
                  placeholder={role === 'doctor' ? 'Dr. First Last' : 'First Last'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </div>
            </div>

            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email Address</label>
              <div className="form-control-icon">
                <Mail size={15} className="input-icon" />
                <input
                  id="reg-email"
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

            {/* Phone */}
            <div className="form-group">
              <label className="form-label" htmlFor="reg-phone">Phone Number</label>
              <div className="form-control-icon">
                <Phone size={15} className="input-icon" />
                <input
                  id="reg-phone"
                  type="tel"
                  className="form-control"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  required
                  inputMode="numeric"
                  autoComplete="tel"
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">Password</label>
              <div className="form-control-icon">
                <Lock size={15} className="input-icon" />
                <input
                  id="reg-password"
                  type="password"
                  className="form-control"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />
              </div>
            </div>

            {/* Confirm password */}
            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
              <div className="form-control-icon">
                <Lock size={15} className="input-icon" />
                <input
                  id="reg-confirm"
                  type="password"
                  className="form-control"
                  placeholder="Re-enter your password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  autoComplete="new-password"
                />
              </div>
              {/* Live match indicator */}
              {confirm.length > 0 && (
                <div style={{
                  marginTop: '0.35rem',
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  color: password === confirm ? 'var(--success)' : 'var(--error)',
                  fontWeight: 500,
                }}>
                  {password === confirm
                    ? <><CheckCircle size={12} /> Passwords match</>
                    : <><AlertCircle size={12} /> Passwords do not match</>
                  }
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn-primary-navy"
              disabled={loading}
              style={{ marginTop: '0.25rem' }}
            >
              {loading ? (
                <>
                  <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                  Creating account…
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Sign-in link */}
          <div className="register-signin-link">
            Already have an account?{' '}
            <Link to="/">Sign in</Link>
          </div>

        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
