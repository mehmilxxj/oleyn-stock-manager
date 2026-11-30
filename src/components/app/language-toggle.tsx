import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "en", label: "EN", name: "English" },
  { value: "bn", label: "বাং", name: "বাংলা" },
] as const;

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t("common.language")}
      className={cn("inline-flex rounded-lg border border-border bg-muted p-0.5", className)}
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-label={option.name}
          aria-pressed={lang === option.value}
          onClick={() => setLang(option.value)}
          className={cn(
            "min-w-11 cursor-pointer rounded-md px-2.5 py-1.5 text-sm font-semibold transition-colors",
            lang === option.value
              ? "bg-background text-primary shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
