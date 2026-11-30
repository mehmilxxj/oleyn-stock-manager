import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Role = "owner" | "salesperson";

type RoleState = {
  role: Role;
  loading: boolean;
  businessId: string | null;
  fullName: string;
  setRole: (role: Role) => void;
};

const RoleContext = createContext<RoleState | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setActualRole] = useState<Role>("salesperson");
  const [loading, setLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");

  useEffect(() => {
    let active = true;
    let requestId = 0;

    async function loadProfile(userId: string | null) {
      const currentRequest = ++requestId;

      setLoading(true);
      setActualRole("salesperson");
      setBusinessId(null);
      setFullName("");

      try {
        if (!userId) return;

        const { data, error } = await supabase
          .from("profiles")
          .select("role, business_id, full_name")
          .eq("id", userId)
          .single();

        if (!active || currentRequest !== requestId) return;

        if (error || !data) {
          console.error("Unable to load profile", error);
          return;
        }

        if (data.role !== "owner" && data.role !== "salesperson") {
          return;
        }

        setActualRole(data.role);
        setBusinessId(data.business_id);
        setFullName(data.full_name);
      } catch (error) {
        console.error("Profile loading failed", error);
      } finally {
        if (active && currentRequest === requestId) {
          setLoading(false);
        }
      }
    }

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setTimeout(() => {
          if (active) {
            void loadProfile(session?.user.id ?? null);
          }
        }, 0);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <RoleContext.Provider
      value={{
        role,
        loading,
        businessId,
        fullName,
        setRole: () => {},
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleState {
  const ctx = useContext(RoleContext);

  if (!ctx) {
    throw new Error("useRole must be used inside RoleProvider");
  }

  return ctx;
}