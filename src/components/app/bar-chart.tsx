import { cn } from "@/lib/utils";

type Series = { label: string; className: string };

// Plain CSS bars: no chart library, so it stays light on low-cost phones.
export function BarChart({
  data,
  series,
  formatValue,
}: {
  data: { label: string; values: number[] }[];
  series: Series[];
  formatValue: (value: number) => string;
}) {
  const max = Math.max(1, ...data.flatMap((d) => d.values));
  return (
    <div>
      {series.length > 1 ? (
        <div className="mb-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-sm", s.className)} aria-hidden="true" />
              {s.label}
            </span>
          ))}
        </div>
      ) : null}
      <ul className="flex h-48 items-stretch gap-2 sm:gap-3">
        {data.map((d) => (
          <li key={d.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span className="truncate text-[11px] font-medium text-muted-foreground tabular-nums">
              {formatValue(d.values[0] ?? 0)}
            </span>
            <div className="flex w-full flex-1 items-end justify-center gap-1">
              {d.values.map((value, index) => (
                <div
                  key={series[index]?.label ?? index}
                  title={`${series[index]?.label ?? ""} ${formatValue(value)}`.trim()}
                  className={cn("w-full max-w-9 rounded-t-md", series[index]?.className)}
                  style={{ height: `${Math.max(2, (value / max) * 100)}%` }}
                />
              ))}
            </div>
            <span className="truncate text-xs text-muted-foreground">{d.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProgressRow({
  label,
  value,
  percent,
  barClassName = "bg-primary",
}: {
  label: string;
  value: string;
  percent: number;
  barClassName?: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium text-foreground">{label}</span>
        <span className="shrink-0 font-semibold text-foreground tabular-nums">{value}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", barClassName)}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  );
}
