import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('rr_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('rr_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('rr_token')));

  const persistAuth = useCallback((nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    if (nextToken) {
      localStorage.setItem('rr_token', nextToken);
    }
    if (nextUser) {
      localStorage.setItem('rr_user', JSON.stringify(nextUser));
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('rr_token');
    localStorage.removeItem('rr_user');
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('rr_token')) {
      setLoading(false);
      return;
    }
    try {
      const freshUser = await authService.getProfile();
      setUser(freshUser);
      localStorage.setItem('rr_user', JSON.stringify(freshUser));
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (credentials) => {
    const { user: loggedInUser, token: jwtToken } = await authService.login(credentials);
    persistAuth(loggedInUser, jwtToken);
    return loggedInUser;
  };

  const register = async (payload) => {
    const { user: registeredUser, token: jwtToken } = await authService.register(payload);
    persistAuth(registeredUser, jwtToken);
    return registeredUser;
  };

  const updateLocalUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('rr_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'Admin',
        login,
        register,
        logout,
        refreshProfile,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
