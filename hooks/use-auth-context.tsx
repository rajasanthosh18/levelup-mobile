import type { Session } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';

export type AuthData = {
  session: Session | null;
  isLoading: boolean;
  isLoggedIn: boolean;
  __fromProvider?: boolean;
};

export const AuthContext = createContext<AuthData>({
  session: null,
  isLoading: true,
  isLoggedIn: false,
  __fromProvider: false,
});

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (context.__fromProvider !== true) {
    throw new Error('useAuthContext must be used within AuthProvider');
  }
  return context;
};
