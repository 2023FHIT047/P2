import React, { createContext, useContext, useEffect, useState } from 'react';
import { Profile, UserRole } from '../types';
import { supabase } from '../integrations/supabase/client';

interface AuthContextType {
  user: any | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  role: UserRole | null;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  setPrototypeRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Valid UUID format for prototype identities
const ROLE_EMAILS: Record<UserRole, string> = {
  admin: 'admin@crisislink.prototype',
  coordinator: 'coordinator@crisislink.prototype',
  volunteer: 'volunteer@crisislink.prototype',
  resource_manager: 'manager@crisislink.prototype',
  community: 'citizen@crisislink.prototype'
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeRole, setActiveRole] = useState<UserRole>(() => {
    return (localStorage.getItem('prototype_role') as UserRole) || 'admin';
  });
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (role: UserRole) => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', ROLE_EMAILS[role])
      .single();
    
    if (data) {
      setProfile(data as Profile);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProfile(activeRole);
    localStorage.setItem('prototype_role', activeRole);
  }, [activeRole]);

  const setPrototypeRole = (role: UserRole) => {
    setActiveRole(role);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!profile) return;
    const { error } = await supabase.from('profiles').update(updates).eq('id', profile.id);
    if (!error) {
      setProfile(prev => prev ? { ...prev, ...updates } : null);
    }
  };

  const signOut = async () => {
    setActiveRole('community');
  };

  return (
    <AuthContext.Provider value={{ 
      user: profile ? { id: profile.id, email: profile.email } : null, 
      profile, 
      loading, 
      signOut, 
      role: activeRole, 
      updateProfile,
      setPrototypeRole
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
