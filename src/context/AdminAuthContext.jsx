import { useCallback, useEffect, useState } from 'react';
import {
  checkAdminUser,
  signOutAdmin,
} from '../services/adminAuthService';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import { AdminAuthContext } from './contexts';

export function AdminAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState(null);

  const verifyAdmin = useCallback(async (currentUser) => {
    if (!currentUser) {
      setAdminUser(null);
      return;
    }
    try {
      const record = await checkAdminUser(currentUser.id);
      if (!record) {
        setAuthError('Access denied. Your account is not an authorized administrator.');
        setAdminUser(null);
        await supabase.auth.signOut();
        setSession(null);
        setUser(null);
      } else {
        setAuthError(null);
        setAdminUser(record);
      }
    } catch (err) {
      console.error('Admin verification failed:', err);
      setAuthError(err.message || 'Failed to verify administrator permissions.');
      setAdminUser(null);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!mounted) return;
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      if (initialSession?.user) {
        await verifyAdmin(initialSession.user);
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        verifyAdmin(nextSession.user);
      } else {
        setAdminUser(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [verifyAdmin]);

  const logout = useCallback(async () => {
    await signOutAdmin();
    setSession(null);
    setUser(null);
    setAdminUser(null);
    setAuthError(null);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        session,
        user,
        adminUser,
        loading,
        authError,
        isAdminAuthenticated: Boolean(user && adminUser),
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}
