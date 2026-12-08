import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

// A real JWT has three base64url segments and starts with "ey".
// Old fake demo tokens looked like "demo-token-patient-…" and must be purged.
function isRealJWT(token) {
  if (!token) return false;
  const parts = token.split('.');
  return parts.length === 3 && token.startsWith('ey');
}

function loadFromStorage() {
  const token           = localStorage.getItem('token');
  const role            = localStorage.getItem('role');
  const doctorProfileId = localStorage.getItem('doctorProfileId') || null;
  const storedUser      = localStorage.getItem('user');

  if (!isRealJWT(token)) {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('doctorProfileId');
    localStorage.removeItem('user');
    return { token: null, role: null, doctorProfileId: null, user: null };
  }

  let user = null;
  try {
    if (storedUser) user = JSON.parse(storedUser);
  } catch {
    user = null;
  }

  return { token, role, doctorProfileId, user };
}

export function AuthProvider({ children }) {
  const stored = loadFromStorage();

  const [user,            setUser]            = useState(stored.user);
  const [token,           setToken]           = useState(stored.token);
  const [role,            setRole]            = useState(stored.role);
  const [doctorProfileId, setDoctorProfileId] = useState(stored.doctorProfileId);

  function login(userData, tokenStr, roleStr) {
    const dpId = userData.doctorProfileId || null;
    setUser(userData);
    setToken(tokenStr);
    setRole(roleStr);
    setDoctorProfileId(dpId);
    localStorage.setItem('token',  tokenStr);
    localStorage.setItem('role',   roleStr);
    localStorage.setItem('user',   JSON.stringify(userData));
    if (dpId) localStorage.setItem('doctorProfileId', dpId);
    else      localStorage.removeItem('doctorProfileId');
  }

  function logout() {
    setUser(null);
    setToken(null);
    setRole(null);
    setDoctorProfileId(null);
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('doctorProfileId');
    localStorage.removeItem('user');
  }

  return (
    <AuthContext.Provider value={{ user, token, role, doctorProfileId, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
