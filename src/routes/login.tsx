import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Boxes, HandCoins, ScanLine } from "lucide-react";

import { LanguageToggle } from "@/components/app/language-toggle";
import { LogoMark } from "@/components/app/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  head: () =>
    pageHead("Sign in", "Sign in to Oleyn Stock to manage stock, sales and customer dues."),
  component: LoginPage,
});

function LoginPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
const [error, setError] = useState("");

async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  setError("");
  setLoading(true);

  const formData = new FormData(event.currentTarget);
  const email = String(formData.get("email")).trim();
  const password = String(formData.get("password"));

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError("Sign-in failed. Please check your email and password.");
      return;
    }

    await navigate({ to: "/dashboard" });
  } catch {
    setError("Unable to sign in. Please try again.");
  } finally {
    setLoading(false);
  }
}
  const points = [
    { icon: Boxes, text: t("login.point1") },
    { icon: HandCoins, text: t("login.point2") },
    { icon: ScanLine, text: t("login.point3") },
  ];

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3">
          <LogoMark className="size-10 rounded-xl ring-1 ring-sidebar-border" />
          <span className="text-xl font-bold text-sidebar-accent-foreground">{t("app.name")}</span>
        </div>
        <div>
          <h2 className="max-w-md text-4xl font-bold leading-tight text-sidebar-accent-foreground">
            {t("login.heroTitle")}
          </h2>
          <ul className="mt-8 space-y-4">
            {points.map((point) => (
              <li key={point.text} className="flex items-center gap-3 text-lg">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sidebar-accent text-sidebar-primary">
                  <point.icon className="size-5" aria-hidden="true" />
                </span>
                {point.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm opacity-70">{t("app.tagline")}</p>
      </aside>

      <main className="flex flex-col px-5 py-5 sm:px-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:invisible">
            <LogoMark className="size-9" />
            <span className="text-lg font-bold text-foreground">{t("app.name")}</span>
          </div>
          <LanguageToggle />
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">{t("login.title")}</h1>
          <p className="mt-2 text-base text-muted-foreground">{t("login.subtitle")}</p>

          <form
            className="mt-8 grid gap-5"
            onSubmit={handleLogin}
          >
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-base">
                {t("login.identifier")}
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={t("login.identifierPlaceholder")}
                className="h-12 text-base md:text-base"
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-base">
                  {t("login.password")}
                </Label>
                <span className="text-sm font-medium text-primary">{t("login.forgot")}</span>
              </div>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="h-12 text-base md:text-base"
              />
            </div>
            {error && (
  <p role="alert" className="text-sm text-destructive">
    {error}
  </p>
)}

<Button
  type="submit"
  size="touch"
  disabled={loading}
  className="mt-1 h-13 w-full text-lg font-semibold"
>
  {loading ? "Signing in..." : t("login.submit")}
</Button>
          </form>

         
        </div>
      </main>
    </div>
  );
}
