import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  db,
  formatFriendlyError,
  googleProvider,
  testConnection,
} from '../lib/firebase';
import { ADMIN_EMAIL, type UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string;
  signInWithGoogle: () => Promise<User | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');

  const loadUserMeta = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    const emailMatchAdmin =
      firebaseUser.email?.toLowerCase() === ADMIN_EMAIL && firebaseUser.emailVerified;
    try {
      const [userSnap, adminSnap] = await Promise.all([
        getDoc(doc(db, 'users', firebaseUser.uid)),
        emailMatchAdmin ? Promise.resolve(null) : getDoc(doc(db, 'admins', firebaseUser.uid)).catch(() => null),
      ]);
      setProfile(userSnap.exists() ? (userSnap.data() as UserProfile) : null);
      setIsAdmin(emailMatchAdmin || Boolean(adminSnap && adminSnap.exists()));
    } catch {
      setProfile(null);
      setIsAdmin(emailMatchAdmin);
    }
  }, []);

  useEffect(() => {
    testConnection().catch(() => {});
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      await loadUserMeta(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadUserMeta]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await loadUserMeta(result.user);
      return result.user;
    } catch (err) {
      setAuthError(formatFriendlyError(err));
      return null;
    }
  }, [loadUserMeta]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadUserMeta(auth.currentUser);
  }, [loadUserMeta]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        authError,
        signInWithGoogle,
        signOut,
        refreshProfile,
        clearAuthError: () => setAuthError(''),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
