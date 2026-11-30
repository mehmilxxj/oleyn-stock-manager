import {
  Outlet,
  createFileRoute,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/app/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { useRole } from "@/lib/role";
import { navForRole } from "@/lib/nav";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const { role, loading, businessId } = useRole();
  const [authenticated, setAuthenticated] = useState(false);

  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const allowed = navForRole(role).some(
    (item) =>
      pathname === item.to ||
      pathname.startsWith(`${item.to}/`)
  );

  useEffect(() => {
    let active = true;

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;

        setAuthenticated(Boolean(session));

        if (!session) {
          void navigate({ to: "/login", replace: true });
        }
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  useEffect(() => {
    if (authenticated && !loading && businessId && !allowed) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [authenticated, loading, businessId, allowed, navigate]);

  if (!authenticated || loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <p className="text-muted-foreground">
          Checking account...
        </p>
      </div>
    );
  }

  if (!businessId) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="text-center">
          <p>Unable to load your business profile.</p>
          <button
            className="mt-4 text-primary underline"
            onClick={() => void supabase.auth.signOut()}
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (!allowed) return null;

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
