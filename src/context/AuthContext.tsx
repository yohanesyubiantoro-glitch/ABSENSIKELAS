import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../services/api';
import { UserRole } from '../types';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  status: string;
  profile?: any;
}

interface CredentialsInfo {
  hasConfig: boolean;
  isGoogleConnected: boolean;
  email: string;
  sheetId: string;
  activeDriver: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isSetupCompleted: boolean;
  credentialsInfo: CredentialsInfo | null;
  login: (identifier: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  registerStudent: (data: any) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  checkSetupStatus: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('auth_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSetupCompleted, setIsSetupCompleted] = useState<boolean>(true);
  const [credentialsInfo, setCredentialsInfo] = useState<CredentialsInfo | null>(null);

  const checkSetupStatus = async (): Promise<boolean> => {
    try {
      const res = await api.get('/api/setup/status');
      if (res.success && res.data) {
        setIsSetupCompleted(res.data.isSetupCompleted);
        setCredentialsInfo(res.data.credentials);
        return res.data.isSetupCompleted;
      }
    } catch {
      // ignore
    }
    return true;
  };

  const refreshUser = async () => {
    const savedToken = localStorage.getItem('auth_token');
    if (!savedToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.get('/api/auth/me');
      if (res.success && res.data) {
        setUser(res.data);
      } else {
        localStorage.removeItem('auth_token');
        setUser(null);
        setToken(null);
      }
    } catch {
      localStorage.removeItem('auth_token');
      setUser(null);
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      await checkSetupStatus();
      await refreshUser();
    };
    init();
  }, []);

  const login = async (identifier: string, pass: string) => {
    setIsLoading(true);
    const res = await api.post('/api/auth/login', { identifier, password: pass });
    setIsLoading(false);

    if (res.success && res.data) {
      const { token: receivedToken, user: receivedUser } = res.data;
      localStorage.setItem('auth_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      return { success: true };
    }

    return { success: false, error: res.error || 'Gagal login. Periksa username dan password Anda.' };
  };

  const registerStudent = async (data: any) => {
    setIsLoading(true);
    const res = await api.post('/api/auth/register', data);
    setIsLoading(false);

    if (res.success && res.data) {
      const { token: receivedToken, user: receivedUser } = res.data;
      localStorage.setItem('auth_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      return { success: true };
    }

    return { success: false, error: res.error || 'Gagal mendaftar.' };
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout', {});
    } catch {
      // ignore
    } finally {
      localStorage.removeItem('auth_token');
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isSetupCompleted,
        credentialsInfo,
        login,
        registerStudent,
        logout,
        refreshUser,
        checkSetupStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
