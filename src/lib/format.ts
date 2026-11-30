export type Lang = "en" | "bn";

// Bangladesh groups digits in lakh/crore style (1,25,000) in both languages.
const locale = (lang: Lang) => (lang === "bn" ? "bn-BD" : "en-IN");

export function formatNumber(value: number, lang: Lang): string {
  return new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 0 }).format(value);
}

export function formatMoney(value: number, lang: Lang): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}৳${formatNumber(Math.abs(value), lang)}`;
}

export function formatCompactMoney(value: number, lang: Lang): string {
  const body = new Intl.NumberFormat(locale(lang), {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
  return `৳${body}`;
}

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function formatDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(toDate(iso));
}

export function formatWeekday(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(toDate(iso));
}
