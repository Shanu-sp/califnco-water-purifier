import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { UserProfile } from '../types';

interface AdminAuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue>({} as AdminAuthContextValue);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'users', fbUser.uid));
        if (!snap.exists() || snap.data()?.role !== 'admin') {
          await signOut(auth);
          setUser(null);
          setProfile(null);
          setAuthError('Access denied: Admin privileges required.');
        } else {
          setUser(fbUser);
          setProfile(snap.data() as UserProfile);
          setAuthError('');
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Authorization check failed.');
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return unsub;
  }, []);

  const login = async (email: string, password: string) => {
    setAuthError('');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const snap = await getDoc(doc(db, 'users', cred.user.uid));
    if (!snap.exists() || snap.data()?.role !== 'admin') {
      await signOut(auth);
      throw new Error('Access denied: This account does not have admin role.');
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AdminAuthContext.Provider value={{ user, profile, loading, authError, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
