'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import type { AuthResponse, UserSummary } from './types';

interface OtpChallenge {
  requestId: string;
  expiresInSeconds: number;
  resendInSeconds: number;
}

interface AuthContextValue {
  user: UserSummary | null;
  loading: boolean;
  isWorker: boolean;
  requestOtp: (phone: string) => Promise<OtpChallenge>;
  verifyOtp: (requestId: string, phone: string, code: string) => Promise<UserSummary>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);

  async function refreshMe(): Promise<void> {
    if (!api.hasSession()) {
      setUser(null);
      return;
    }
    try {
      setUser(await api.get<UserSummary>('/me'));
    } catch {
      setUser(null);
    }
  }

  useEffect(() => {
    void refreshMe().finally(() => setLoading(false));
  }, []);

  const requestOtp = (phone: string) => api.post<OtpChallenge>('/auth/otp/request', { phone });

  const verifyOtp = async (requestId: string, phone: string, code: string): Promise<UserSummary> => {
    const res = await api.post<AuthResponse>('/auth/otp/verify', { requestId, phone, code });
    api.setTokens(res.accessToken, res.refreshToken);
    setUser(res.user);
    return res.user;
  };

  const logout = async (): Promise<void> => {
    const refresh = typeof window !== 'undefined' ? localStorage.getItem('sp_refresh') : null;
    try {
      if (refresh) await api.post('/auth/logout', { refreshToken: refresh });
    } catch {
      /* ignore */
    }
    api.clearTokens();
    setUser(null);
  };

  const value: AuthContextValue = {
    user,
    loading,
    isWorker: Boolean(user?.roles.includes('Worker')),
    requestOtp,
    verifyOtp,
    logout,
    refreshMe,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
