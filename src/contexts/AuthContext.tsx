import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session, AuthChangeEvent } from "@supabase/supabase-js";
import type { Profile, AppRole } from "@/lib/types";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  roles: AppRole[];
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * If the DB trigger `handle_new_user` has not run yet (or failed), create profile + default role
 * from auth user + metadata (same fields as signup: full_name, selected_charity_id, charity_percentage).
 */
async function ensureProfileAndUserRole(user: User): Promise<void> {
  const meta = user.user_metadata ?? {};
  const charityIdRaw = meta.selected_charity_id as string | undefined;
  const charityId = charityIdRaw && charityIdRaw.length > 0 ? charityIdRaw : null;
  const pctRaw = meta.charity_percentage;
  const charityPct =
    typeof pctRaw === "number" && !Number.isNaN(pctRaw)
      ? Math.min(100, Math.max(10, pctRaw))
      : typeof pctRaw === "string" && pctRaw !== ""
        ? Math.min(100, Math.max(10, Number(pctRaw) || 10))
        : 10;

  const { error: profileError } = await supabase.from("profiles").upsert(
    {
      user_id: user.id,
      email: user.email ?? null,
      full_name: (meta.full_name as string) || null,
      selected_charity_id: charityId,
      charity_percentage: charityPct,
    },
    { onConflict: "user_id" }
  );
  if (profileError) {
    console.error("[Auth] ensureProfile upsert:", profileError.message);
  }

  const { error: roleError } = await supabase.from("user_roles").upsert(
    { user_id: user.id, role: "user" },
    { onConflict: "user_id,role" }
  );
  if (roleError) {
    console.error("[Auth] ensure user role:", roleError.message);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (authUser: User) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", authUser.id)
      .maybeSingle();

    if (error) {
      console.error("[Auth] fetchProfile:", error.message);
      setProfile(null);
      return;
    }

    if (data) {
      setProfile(data);
      return;
    }

    await ensureProfileAndUserRole(authUser);
    const { data: after, error: afterErr } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", authUser.id)
      .maybeSingle();
    if (afterErr) {
      console.error("[Auth] fetchProfile after ensure:", afterErr.message);
      setProfile(null);
      return;
    }
    setProfile(after ?? null);
  }, []);

  const fetchRoles = useCallback(async (userId: string) => {
    const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
    if (error) {
      console.error("[Auth] fetchRoles:", error.message);
      setRoles([]);
      return;
    }
    setRoles((data?.map((r) => r.role) ?? []) as AppRole[]);
  }, []);

  const loadUserData = useCallback(
    async (authUser: User | null) => {
      if (!authUser) {
        setProfile(null);
        setRoles([]);
        return;
      }
      await Promise.all([fetchProfile(authUser), fetchRoles(authUser.id)]);
    },
    [fetchProfile, fetchRoles]
  );

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadUserData(user);
    }
  }, [user, loadUserData]);

  useEffect(() => {
    let mounted = true;

    const applySessionOnly = (next: Session | null) => {
      if (!mounted) return;
      setSession(next);
      setUser(next?.user ?? null);
      if (next?.user) {
        setLoading(false);
      }
    };

    const syncUserFromSession = async (nextSession: Session | null) => {
      try {
        if (nextSession?.user) {
          await loadUserData(nextSession.user);
        } else {
          setProfile(null);
          setRoles([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    setLoading(true);

    void supabase.auth.getSession().then(({ data: { session: initial } }) => {
      if (!mounted) return;
      applySessionOnly(initial);
      void syncUserFromSession(initial);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event: AuthChangeEvent, nextSession) => {
      if (event === "INITIAL_SESSION") {
        return;
      }
      if (event === "TOKEN_REFRESHED") {
        applySessionOnly(nextSession);
        return;
      }
      applySessionOnly(nextSession);
      setLoading(true);
      await syncUserFromSession(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserData]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setRoles([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        roles,
        isAdmin: roles.includes("admin"),
        loading,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
