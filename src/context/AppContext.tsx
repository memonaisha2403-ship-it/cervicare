import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import type {
  AuthUserProfile,
  FaqItem,
  ServiceItem,
  SiteSettingsMap,
  TestimonialItem,
} from '../types.ts';

interface AppContextValue {
  path: string;
  navigate: (to: string) => void;
  services: ServiceItem[];
  faqs: FaqItem[];
  settings: SiteSettingsMap;
  testimonials: TestimonialItem[];
  contentLoading: boolean;
  contentError: string | null;
  refreshContent: () => Promise<void>;
  firebaseUser: User | null;
  profile: AuthUserProfile | null;
  authLoading: boolean;
  authError: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [path, setPath] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    return window.location.pathname || '/';
  });

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [settings, setSettings] = useState<SiteSettingsMap>({});
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [contentLoading, setContentLoading] = useState(true);
  const [contentError, setContentError] = useState<string | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthUserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const navigate = useCallback((to: string) => {
    const clean = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setPath(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshContent = useCallback(async () => {
    setContentLoading(true);
    setContentError(null);
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) {
        throw new Error('Could not load site content.');
      }
      const data = await res.json();
      setServices(Array.isArray(data.services) ? data.services : []);
      setFaqs(Array.isArray(data.faqs) ? data.faqs : []);
      setSettings(data.settings || {});
      setTestimonials(Array.isArray(data.testimonials) ? data.testimonials : []);
    } catch (err) {
      setContentError(err instanceof Error ? err.message : 'Unable to load platform data.');
    } finally {
      setContentLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshContent();
  }, [refreshContent]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      return;
    }
    try {
      const res = await authFetch('/api/me');
      if (res.ok) {
        const data = await res.json();
        setProfile(data.user || null);
      } else {
        setProfile(null);
      }
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const token = await user.getIdToken();
          const res = await fetch('/api/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            setProfile(data.user || null);
          } else {
            setProfile(null);
          }
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      setAuthError(message);
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    await logOut();
    setProfile(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        path,
        navigate,
        services,
        faqs,
        settings,
        testimonials,
        contentLoading,
        contentError,
        refreshContent,
        firebaseUser,
        profile,
        authLoading,
        authError,
        loginWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
