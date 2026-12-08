import { createContext, useContext, useState } from 'react';

// 1. Create the context object
const AuthContext = createContext(null);

// 2. Provider component – wraps the whole app so every component can read auth state
export function AuthProvider({ children }) {
  // State holds the logged-in user info, the JWT token, and the user's role
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [role, setRole] = useState(localStorage.getItem('role') || null);

  // login() is called after a successful API login response
  // It receives the user object, token string, and role string
  function login(userData, tokenStr, roleStr) {
    setUser(userData);
    setToken(tokenStr);
    setRole(roleStr);
    // Persist to localStorage so the user stays logged in on page refresh
    localStorage.setItem('token', tokenStr);
    localStorage.setItem('role', roleStr);
  }

  // logout() clears everything
  function logout() {
    setUser(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem('token');
    localStorage.removeItem('role');
  }

  // The value object is what every child component receives via useAuth()
  const value = { user, token, role, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// 3. Custom hook – any component calls useAuth() instead of useContext(AuthContext)
export function useAuth() {
  return useContext(AuthContext);
}
