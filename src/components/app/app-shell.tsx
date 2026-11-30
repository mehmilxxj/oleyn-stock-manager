import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useI18n } from "@/lib/i18n";
import { navForRole } from "@/lib/nav";
import { useRole } from "@/lib/role";
import { cn } from "@/lib/utils";

import { LanguageToggle } from "./language-toggle";
import { LogoMark } from "./logo";

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { role } = useRole();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const navigate = useNavigate();

async function handleSignOut() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    toast.error("Unable to sign out. Please try again.");
    return;
  }

  setMoreOpen(false);
  await navigate({ to: "/login", replace: true });
}

  const items = navForRole(role);
  const primary = items.filter((item) => item.primary);
  const secondary = items.filter((item) => !item.primary);
  const isActive = (to: string) => pathname === to || pathname.startsWith(`${to}/`);
  const moreActive = secondary.some((item) => isActive(item.to));

  return (
    <div className="min-h-screen bg-background lg:flex">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        <div className="flex h-16 items-center gap-3 px-5">
          <LogoMark className="rounded-[10px] ring-1 ring-sidebar-border" />
          {!collapsed ? (
            <span className="truncate text-lg font-bold text-sidebar-accent-foreground">
              {t("app.name")}
            </span>
          ) : null}
        </div>
        <nav aria-label={t("nav.menu")} className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
          {items.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                title={collapsed ? t(item.label) : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                  collapsed && "justify-center px-0",
                )}
              >
                {active ? (
                  <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-sidebar-primary" aria-hidden="true" />
                ) : null}
                <item.icon className="size-5 shrink-0" aria-hidden="true" />
                {collapsed ? <span className="sr-only">{t(item.label)}</span> : <span className="truncate">{t(item.label)}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1 border-t border-sidebar-border p-3">
         <button
  type="button"
  onClick={handleSignOut}
  title={collapsed ? t("nav.signOut") : undefined}
  className={cn(
    "flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
    collapsed && "justify-center px-0",
  )}
>
  <LogOut className="size-5 shrink-0" aria-hidden="true" />
  {collapsed ? <span className="sr-only">{t("nav.signOut")}</span> : t("nav.signOut")}
</button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background px-4 lg:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
            <LogoMark className="size-8" />
            <span className="truncate text-lg font-bold text-foreground">{t("app.name")}</span>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
            className="hidden size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground lg:grid"
          >
            {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
          </button>
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <span className="hidden rounded-full bg-warning/15 px-2.5 py-1 text-xs font-semibold text-warning sm:inline">
              {t("app.sample")}
            </span>
            <LanguageToggle />
            <div className="hidden items-center gap-2.5 sm:flex">
              <span className="grid size-9 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                MK
              </span>
              <span className="text-sm font-medium text-muted-foreground">{t(`role.${role}`)}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pb-28 pt-5 lg:px-8 lg:pb-12 lg:pt-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label={t("nav.menu")}
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {primary.map((item) => {
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className={cn("size-6", active && "stroke-[2.4]")} aria-hidden="true" />
              <span className="max-w-full truncate">{t(item.short)}</span>
            </Link>
          );
        })}
        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium",
                moreActive ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Menu className="size-6" aria-hidden="true" />
              <span>{t("nav.more")}</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-2xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <SheetHeader className="text-left">
              <SheetTitle>{t("nav.more")}</SheetTitle>
              <SheetDescription className="sr-only">{t("nav.menu")}</SheetDescription>
            </SheetHeader>
            <div className="mt-4 grid gap-1">
              {secondary.map((item) => {
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-14 items-center gap-3 rounded-xl px-3 text-base font-medium",
                      active ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-muted",
                    )}
                  >
                    <item.icon className="size-5 shrink-0" aria-hidden="true" />
                    {t(item.label)}
                  </Link>
                );
              })}
              <button
  type="button"
  onClick={handleSignOut}
  className="flex h-14 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-base font-medium text-destructive hover:bg-muted"
>
  <LogOut className="size-5 shrink-0" aria-hidden="true" />
  {t("nav.signOut")}
</button>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  );
}
