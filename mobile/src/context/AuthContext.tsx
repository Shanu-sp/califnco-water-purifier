import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/src/config/firebase';
import { registerForPushNotificationsSafe } from '@/src/services/notifications';
import { UserProfile } from '@/src/types';

interface RegisterCustomerInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  referredBy?: string;
}

interface RegisterDealerInput extends RegisterCustomerInput {
  businessName: string;
  gstNumber?: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isApprovedDealer: boolean;
  isPendingDealer: boolean;
  isRejectedDealer: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  registerCustomer: (input: RegisterCustomerInput) => Promise<void>;
  registerDealer: (input: RegisterDealerInput) => Promise<void>;
  updateUserProfile: (patch: Partial<Pick<UserProfile, 'name' | 'phone' | 'address' | 'expoPushToken'>>) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({} as AuthContextValue);

function generateReferralCode(name: string): string {
  const prefix = name.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase() || 'AQUA';
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${suffix}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      const userRef = doc(db, 'users', user.uid);
      unsubProfile = onSnapshot(
        userRef,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setProfile(data);
            if (!data.expoPushToken) {
              registerForPushNotificationsSafe().then((token) => {
                if (token) {
                  updateDoc(userRef, { expoPushToken: token }).catch(() => {});
                }
              });
            }
          } else {
            setProfile(null);
          }
          setLoading(false);
        },
        () => {
          setLoading(false);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerCustomer = async (input: RegisterCustomerInput) => {
    const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
    await updateProfile(cred.user, { displayName: input.name.trim() });

    const newProfile: UserProfile = {
      uid: cred.user.uid,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      role: 'customer',
      dealerStatus: 'none',
      referralCode: generateReferralCode(input.name),
      ...(input.referredBy?.trim() ? { referredBy: input.referredBy.trim().toUpperCase() } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'users', cred.user.uid), newProfile);
  };

  const registerDealer = async (input: RegisterDealerInput) => {
    const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
    await updateProfile(cred.user, { displayName: input.name.trim() });

    const newProfile: UserProfile = {
      uid: cred.user.uid,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      role: 'dealer',
      dealerStatus: 'pending',
      businessName: input.businessName.trim(),
      ...(input.gstNumber?.trim() ? { gstNumber: input.gstNumber.trim().toUpperCase() } : {}),
      referralCode: generateReferralCode(input.businessName),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'users', cred.user.uid), newProfile);
  };

  const updateUserProfile = async (
    patch: Partial<Pick<UserProfile, 'name' | 'phone' | 'address' | 'expoPushToken'>>
  ) => {
    if (!firebaseUser) throw new Error('Not authenticated');
    await updateDoc(doc(db, 'users', firebaseUser.uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const isApprovedDealer = profile?.role === 'dealer' && profile?.dealerStatus === 'approved';
  const isPendingDealer = profile?.role === 'dealer' && profile?.dealerStatus === 'pending';
  const isRejectedDealer = profile?.role === 'dealer' && profile?.dealerStatus === 'rejected';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        isApprovedDealer,
        isPendingDealer,
        isRejectedDealer,
        signIn,
        registerCustomer,
        registerDealer,
        updateUserProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
