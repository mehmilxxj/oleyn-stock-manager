import { createFileRoute, redirect } from "@tanstack/react-router";

import { pageHead } from "@/lib/seo";

// Sign-in is not connected yet, so the app always opens on the login screen.
export const Route = createFileRoute("/")({
  head: () =>
    pageHead("Welcome", "Inventory and customer credit management for wholesalers in Bangladesh."),
  beforeLoad: () => {
    throw redirect({ to: "/login" });
  },
});
