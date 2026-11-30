import { Outlet, createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/app/app-shell";

// Layout for every signed-in page. There is no guard yet: add the session check
// here (beforeLoad) when sign-in is connected.
export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
