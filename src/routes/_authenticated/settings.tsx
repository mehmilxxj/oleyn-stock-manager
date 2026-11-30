import { Link, createFileRoute } from "@tanstack/react-router";
import { LogOut, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { LanguageToggle } from "@/components/app/language-toggle";
import { PageHeader } from "@/components/app/page-header";
import { QuickFormDialog } from "@/components/app/quick-form";
import { SectionCard } from "@/components/app/section-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { business, team } from "@/data/mock";
import { useI18n } from "@/lib/i18n";
import { useRole, type Role } from "@/lib/role";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => pageHead("Settings", "Business profile, language and app preferences."),
  component: SettingsPage,
});

const ROLES: Role[] = ["owner", "salesperson"];

function SettingsPage() {
  const { t, pick, lang } = useI18n();
  const { role, setRole } = useRole();
  const isOwner = role === "owner";

  return (
    <>
      <PageHeader title={t("settings.title")} description={t("settings.subtitle")} />

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title={t("settings.business")} className="lg:row-span-2">
          {/* Remount on language change so the sample values follow the language. */}
          <form
            key={lang}
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              toast.info(t("common.demoSaved"));
            }}
          >
            <div className="grid gap-1.5">
              <Label htmlFor="business-name">{t("settings.businessName")}</Label>
              <Input id="business-name" className="h-11" disabled={!isOwner} defaultValue={pick(business.name, business.nameBn)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="owner-name">{t("settings.ownerName")}</Label>
              <Input id="owner-name" className="h-11" disabled={!isOwner} defaultValue={pick(business.owner, business.ownerBn)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="business-phone">{t("common.phone")}</Label>
              <Input id="business-phone" type="tel" className="h-11" disabled={!isOwner} defaultValue={business.phone} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="business-address">{t("settings.address")}</Label>
              <Input id="business-address" className="h-11" disabled={!isOwner} defaultValue={pick(business.address, business.addressBn)} />
            </div>
            {isOwner ? (
              <Button type="submit" size="touch" className="sm:justify-self-start">
                {t("settings.saveChanges")}
              </Button>
            ) : null}
          </form>
        </SectionCard>

        <SectionCard title={t("common.language")}>
          <div className="flex items-center justify-between gap-4">
            <p className="min-w-0 text-sm text-muted-foreground">{t("settings.languageHint")}</p>
            <LanguageToggle className="shrink-0" />
          </div>
        </SectionCard>

        <SectionCard title={t("settings.roleTitle")}>
          <p className="mb-3 text-sm text-muted-foreground">{t("settings.roleHint")}</p>
          <div role="group" aria-label={t("settings.roleTitle")} className="grid grid-cols-2 gap-2">
            {ROLES.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={role === option}
                onClick={() => setRole(option)}
                className={cn(
                  "h-12 cursor-pointer rounded-lg border text-base font-semibold transition-colors",
                  role === option
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-accent",
                )}
              >
                {t(`role.${option}`)}
              </button>
            ))}
          </div>
        </SectionCard>

        <SectionCard title={t("settings.alerts")}>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="alert-stock" className="grid min-w-0 gap-1 font-normal">
                <span className="text-base font-medium text-foreground">{t("settings.lowStockAlert")}</span>
                <span className="text-sm text-muted-foreground">{t("settings.lowStockAlertHint")}</span>
              </Label>
              <Switch id="alert-stock" defaultChecked className="shrink-0" />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="alert-dues" className="grid min-w-0 gap-1 font-normal">
                <span className="text-base font-medium text-foreground">{t("settings.dueReminder")}</span>
                <span className="text-sm text-muted-foreground">{t("settings.dueReminderHint")}</span>
              </Label>
              <Switch id="alert-dues" defaultChecked className="shrink-0" />
            </div>
          </div>
        </SectionCard>

        {isOwner ? (
          <SectionCard title={t("settings.team")}>
            <p className="mb-3 text-sm text-muted-foreground">{t("settings.teamHint")}</p>
            <ul className="divide-y divide-border">
              {team.map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                  <div className="min-w-0">
                    <p className="truncate text-base font-medium text-foreground">{pick(member.name, member.nameBn)}</p>
                    <p className="text-sm text-muted-foreground">{member.phone}</p>
                  </div>
                  <StatusBadge tone={member.role === "owner" ? "info" : "neutral"}>{t(`role.${member.role}`)}</StatusBadge>
                </li>
              ))}
            </ul>
            <QuickFormDialog
              trigger={
                <Button variant="outline" size="touch" className="mt-2 w-full">
                  <UserPlus /> {t("settings.invite")}
                </Button>
              }
              title={t("settings.invite")}
              description={t("settings.teamHint")}
              fields={[
                { name: "name", label: t("common.name"), wide: true },
                { name: "phone", label: t("common.phone"), type: "tel", placeholder: "01XXXXXXXXX", wide: true },
                {
                  name: "role",
                  label: t("common.role"),
                  type: "select",
                  wide: true,
                  defaultValue: "salesperson",
                  options: ROLES.map((r) => ({ value: r, label: t(`role.${r}`) })),
                },
              ]}
            />
          </SectionCard>
        ) : null}

        <SectionCard title={t("settings.account")}>
          <Button asChild variant="outline" size="touch" className="w-full text-destructive hover:text-destructive">
            <Link to="/login">
              <LogOut /> {t("nav.signOut")}
            </Link>
          </Button>
        </SectionCard>
      </div>
    </>
  );
}
