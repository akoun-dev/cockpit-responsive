import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import type { UserProfile, ScreenId } from '@/types';

interface UseAuthReturn {
  user: UserProfile | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

function mapProfile(profile: {
  id: string;
  full_name: string;
  email: string;
  role: string;
  direction: string | null;
  screens_access: string[];
  created_at: string;
}): UserProfile {
  return {
    id: profile.id,
    fullName: profile.full_name,
    email: profile.email,
    role: profile.role as UserProfile['role'],
    direction: profile.direction,
    screensAccess: (profile.screens_access || ['accueil']) as ScreenId[],
    createdAt: profile.created_at,
  };
}

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

export function useAuth(): UseAuthReturn {
  const { user, setUser } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);

  const loadProfile = useCallback(
    async (userId: string) => {
      const { data } = await supabase
        .from('users_profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (data) {
        setUser(mapProfile(data));
      }
    },
    [setUser]
  );

  useEffect(() => {
    const init = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        await loadProfile(session.user.id);
      }
      setIsLoading(false);
    };
    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        loadProfile(session.user.id);
      }
      if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadProfile, setUser]);

  // ── SEC-10: Inactivity timeout (30 min) ──
  useEffect(() => {
    if (!user) return;

    let timer: ReturnType<typeof setTimeout>;

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        await supabase.auth.signOut();
        setUser(null);
      }, INACTIVITY_TIMEOUT_MS);
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, resetTimer));
    };
  }, [user, setUser]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: 'Identifiants incorrects. Veuillez réessayer.' };
      await loadProfile(data.user.id);
      return { error: null };
    },
    [loadProfile]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, [setUser]);

  return { user, isLoading, signIn, signOut };
}
