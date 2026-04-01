'use client';
import { useState, useEffect } from 'react';
import { getBrowserClient } from '@/lib/supabase-browser';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { getProfile, type User, type UserProfile } from '@/lib/auth';

export interface AuthState {
  user:        User | null;
  profile:     UserProfile | null;
  loading:     boolean;
}

export function useAuth(): AuthState {
  const [user,    setUser]    = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sb = getBrowserClient();

    // Initial session check
    sb.auth.getUser().then((result: { data: { user: User | null } }) => {
      const { data } = result;
      setUser(data.user);
      if (data.user) {
        getProfile(data.user.id).then(setProfile);
      }
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = sb.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        getProfile(u.id).then(setProfile);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return { user, profile, loading };
}
