import { createContext, useCallback, useEffect, useState } from 'react';
import { loginUser, registerUser } from '../api/auth.js';
import { setAuthToken, setUnauthorizedHandler } from '../api/client.js';
import { useToast } from '../hooks/useToast.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const { showToast } = useToast();

  const logout = useCallback((reason) => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    if (reason === 'expired') {
      showToast('Your session expired. Please sign in again.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout('expired');
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password });
    setAuthToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const data = await registerUser({ name, email, password });
    setAuthToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
