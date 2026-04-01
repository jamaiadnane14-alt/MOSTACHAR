import { getBrowserClient } from './supabase-browser';
import type { User } from '@supabase/supabase-js';

export type { User };

export interface UserProfile {
  id:         string;
  email:      string | null;
  full_name:  string;
  business_context: string | null;
  firm_name?: string | null;
  phone:      string | null;
  city:       string | null;
  id_number:  string | null;
  profession: string | null;
  preferred_language: 'fr' | 'ar' | null;
  primary_legal_need: string | null;
  role:       'admin' | 'client';
  plan:       'free' | 'pro' | 'enterprise';
  created_at: string;
}

export interface RegistrationProfileData {
  fullName: string;
  businessContext?: string;
  firmName?: string;
  phone?: string;
  city?: string;
  idNumber?: string;
  preferredLanguage?: 'fr' | 'ar';
  primaryLegalNeed?: string;
}

// ── Auth ─────────────────────────────────────────────────────────
export async function signIn(email: string, password: string) {
  const { data, error } = await getBrowserClient().auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUp(email: string, password: string, profileData: RegistrationProfileData) {
  const sb = getBrowserClient();
  const fullName = profileData.fullName.trim();
  const businessContext = (profileData.businessContext ?? profileData.firmName)?.trim() || null;

  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        business_context: businessContext,
        firm_name: businessContext,
        phone: profileData.phone?.trim() || null,
        city: profileData.city?.trim() || null,
        id_number: profileData.idNumber?.trim() || null,
        preferred_language: profileData.preferredLanguage || null,
        primary_legal_need: profileData.primaryLegalNeed?.trim() || null,
      },
    },
  });
  if (error) throw error;

  // Create profile row immediately
  if (data.user) {
    await sb.from('profiles').insert({
      email,
      id:        data.user.id,
      full_name: fullName,
      business_context: businessContext,
      phone: profileData.phone?.trim() || null,
      city: profileData.city?.trim() || null,
      id_number: profileData.idNumber?.trim() || null,
      preferred_language: profileData.preferredLanguage || null,
      primary_legal_need: profileData.primaryLegalNeed?.trim() || null,
      role:      'client',
      plan:      'free',
    });
  }
  return data;
}

export async function signOut() {
  await getBrowserClient().auth.signOut();
}

export async function getUser(): Promise<User | null> {
  const { data } = await getBrowserClient().auth.getUser();
  return data.user;
}

// ── Profile ──────────────────────────────────────────────────────
export async function getProfile(userId: string): Promise<UserProfile | null> {
  const { data } = await getBrowserClient()
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return data as UserProfile | null;
}

export async function updateProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, 'full_name' | 'business_context' | 'phone' | 'city' | 'preferred_language' | 'primary_legal_need'>>
) {
  await getBrowserClient().from('profiles').update(updates).eq('id', userId);
}
