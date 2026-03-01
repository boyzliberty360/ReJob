import { createContext, useContext, useState, useEffect, useCallback, memo } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user || null);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => subscription?.unsubscribe();
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const value = {
    user,
    loading,
    signOut,
    isEmployer: user?.user_metadata?.role === 'employer',
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Memoized user info hook to prevent unnecessary re-renders
export function useUserInfo() {
  const { user } = useAuth();
  
  const userInfo = useCallback(() => ({
    name: user?.user_metadata?.name || user?.email?.split('@')[0] || '',
    email: user?.email || '',
    company: user?.user_metadata?.company || '',
    role: user?.user_metadata?.role || 'user',
    contact: user?.user_metadata?.contact || ''
  }), [user]);

  return userInfo;
}

export default AuthContext;
