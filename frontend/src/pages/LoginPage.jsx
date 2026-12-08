import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// LoginPage – the first page a user sees at route "/"
// For Task 1, we simulate a login with hardcoded credentials so we can
// test routing and AuthContext without a real backend.
// In Task 2/3, the form will POST to /api/v1/auth/login.

function LoginPage() {
  const { login, token } = useAuth();
  const navigate = useNavigate();

  // Controlled form state
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  // If already logged in, skip the login page
  if (token) {
    navigate('/my-appointments');
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();   // prevent browser from refreshing the page
    setError('');
    setLoading(true);

    try {
      // -----------------------------------------------------------------
      // TEMPORARY: simulate backend login with hardcoded demo accounts.
      // Replace this block with a real fetch() call in Task 2/3.
      // -----------------------------------------------------------------
      const demoAccounts = [
        { email: 'patient@demo.com', password: 'pass123', role: 'patient',
          name: 'Demo Patient', _id: 'p1' },
        { email: 'doctor@demo.com',  password: 'pass123', role: 'doctor',
          name: 'Dr. Demo',    _id: 'd1' },
      ];

      const found = demoAccounts.find(
        (a) => a.email === email && a.password === password
      );

      if (!found) {
        throw new Error('Invalid email or password');
      }

      // Simulate a JWT token string
      const fakeToken = `demo-token-${found.role}-${Date.now()}`;

      // Store auth state via AuthContext
      login({ name: found.name, _id: found._id }, fakeToken, found.role);

      // Redirect based on role
      if (found.role === 'doctor') {
        navigate('/doctor');
      } else {
        navigate('/my-appointments');
      }
      // -----------------------------------------------------------------
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Header */}
        <div className="auth-header">
          <h1>🏥 MediSlot</h1>
          <p>Clinic Appointment Booking System</p>
        </div>

        {/* Login form */}
        <form onSubmit={handleSubmit} className="auth-form">
          <h2>Sign In</h2>

          {/* Show error message if login fails */}
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        {/* Demo credentials hint */}
        <div className="demo-hint">
          <p><strong>Demo credentials:</strong></p>
          <p>Patient → patient@demo.com / pass123</p>
          <p>Doctor  → doctor@demo.com  / pass123</p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
