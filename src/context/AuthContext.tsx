import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthResponse, AuthUser, BootstrapStatusResponse } from '../types/auth';
import { apiRequest, setAuthToken } from '../services/api';

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  requiresBootstrap: boolean;
  hasEnvPasscode: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (fullName: string, email: string, password: string) => Promise<AuthUser>;
  bootstrapAdmin: (fullName: string, email: string, password: string, passcode?: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshBootstrapStatus: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [requiresBootstrap, setRequiresBootstrap] = useState<boolean>(false);
  const [hasEnvPasscode, setHasEnvPasscode] = useState<boolean>(false);

  const refreshBootstrapStatus = useCallback(async () => {
    try {
      const status = await apiRequest<BootstrapStatusResponse>('/api/auth/bootstrap-status');
      setRequiresBootstrap(status.requiresBootstrap);
      setHasEnvPasscode(status.hasEnvPasscode);
    } catch {
      // Keep default false if unreachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrapStatus();
  }, [refreshBootstrapStatus]);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const res = await apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (fullName: string, email: string, password: string): Promise<AuthUser> => {
    const res = await apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const bootstrapAdmin = async (
    fullName: string,
    email: string,
    password: string,
    passcode?: string
  ): Promise<AuthUser> => {
    const res = await apiRequest<AuthResponse>('/api/auth/bootstrap-admin', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password, passcode }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    setRequiresBootstrap(false);
    return res.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setUser(null);
  };

  const refreshMe = async (): Promise<void> => {
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/auth/me');
      setUser(res.user);
    } catch {
      setAuthToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        requiresBootstrap,
        hasEnvPasscode,
        login,
        register,
        bootstrapAdmin,
        logout,
        refreshBootstrapStatus,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
