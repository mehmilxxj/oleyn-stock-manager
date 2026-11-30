import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, SlidersHorizontal } from "lucide-react";

import { CardLine, DataTable, type Column } from "@/components/app/data-table";
import { FilterChips } from "@/components/app/filter-chips";
import { PageHeader } from "@/components/app/page-header";
import { QuickFormDialog } from "@/components/app/quick-form";
import { SearchInput } from "@/components/app/search-input";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { movements, productById, products, type Movement } from "@/data/mock";
import { useI18n } from "@/lib/i18n";
import { matches, validateListSearch, type ListSearch } from "@/lib/list-search";
import { useRole } from "@/lib/role";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/stock-history")({
  validateSearch: validateListSearch,
  head: () => pageHead("Stock History", "Every stock movement: goods in, goods out and adjustments."),
  component: StockHistoryPage,
});

const TONE = { in: "success", out: "info", adjust: "warning" } as const;
const ICON = { in: ArrowDownLeft, out: ArrowUpRight, adjust: SlidersHorizontal } as const;

function StockHistoryPage() {
  const { t, num, pick, date } = useI18n();
  const { role } = useRole();
  const { q = "", filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const setSearch = (patch: ListSearch) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const name = (m: Movement) => {
    const product = productById(m.productId);
    return product ? pick(product.name, product.nameBn) : "—";
  };
  const unit = (m: Movement) => {
    const product = productById(m.productId);
    return product ? t(`unit.${product.unit}`) : "";
  };
  const ref = (m: Movement) => (m.ref === "damaged" ? t("history.damaged") : m.ref);
  const change = (m: Movement) => (
    <span className={cn("font-semibold tabular-nums", m.qty > 0 ? "text-success" : "text-foreground")}>
      {m.qty > 0 ? "+" : "−"}
      {num(Math.abs(m.qty))} {unit(m)}
    </span>
  );
  const badge = (m: Movement) => {
    const Icon = ICON[m.type];
    return (
      <StatusBadge tone={TONE[m.type]}>
        <Icon className="size-3.5" aria-hidden="true" />
        {t(`move.${m.type}`)}
      </StatusBadge>
    );
  };

  const count = (type: string) => movements.filter((m) => m.type === type).length;
  const rows = movements.filter((m) => {
    const product = productById(m.productId);
    return (
      (filter === "all" || m.type === filter) &&
      matches(q, product?.name ?? "", product?.nameBn ?? "", m.ref)
    );
  });

  const columns: Column<Movement>[] = [
    { id: "date", header: t("common.date"), cell: (m) => <span className="whitespace-nowrap">{date(m.date)}</span> },
    { id: "product", header: t("common.product"), cell: (m) => <span className="font-semibold text-foreground">{name(m)}</span> },
    { id: "type", header: t("history.type"), cell: badge },
    { id: "change", header: t("history.change"), align: "right", cell: change },
    { id: "balance", header: t("history.balance"), align: "right", cell: (m) => num(m.balance) },
    { id: "ref", header: t("history.reference"), cell: ref },
    { id: "by", header: t("history.by"), cell: (m) => pick(m.by, m.byBn) },
  ];

  return (
    <>
      <PageHeader
        title={t("history.title")}
        description={t("history.subtitle")}
        actions={
          role === "owner" ? (
            <QuickFormDialog
              trigger={
                <Button variant="outline" size="touch" className="w-full sm:w-auto">
                  <SlidersHorizontal /> {t("history.adjust")}
                </Button>
              }
              title={t("history.adjust")}
              description={t("history.adjustDescription")}
              fields={[
                {
                  name: "product",
                  label: t("common.product"),
                  type: "select",
                  wide: true,
                  options: products.map((p) => ({ value: p.id, label: pick(p.name, p.nameBn) })),
                },
                { name: "qty", label: t("history.newQty"), type: "number", placeholder: "-5", wide: true },
                { name: "reason", label: t("history.reason"), placeholder: t("history.damaged"), wide: true },
              ]}
            />
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          initialValue={q}
          placeholder={t("history.searchPlaceholder")}
          onChange={(value) => setSearch({ q: value || undefined })}
        />
        <FilterChips
          label={t("history.type")}
          value={filter}
          onChange={(value) => setSearch({ filter: value === "all" ? undefined : value })}
          options={[
            { value: "all", label: t("common.all"), count: movements.length },
            { value: "in", label: t("move.in"), count: count("in") },
            { value: "out", label: t("move.out"), count: count("out") },
            { value: "adjust", label: t("move.adjust"), count: count("adjust") },
          ]}
        />
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(m) => m.id}
        renderCard={(m) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-semibold text-foreground">{name(m)}</p>
                <p className="text-xs text-muted-foreground">
                  {date(m.date)} · {ref(m)} · {pick(m.by, m.byBn)}
                </p>
              </div>
              {badge(m)}
            </div>
            <CardLine label={t("history.change")}>{change(m)}</CardLine>
            <CardLine label={t("history.balance")}>
              {num(m.balance)} {unit(m)}
            </CardLine>
          </div>
        )}
      />
    </>
  );
}
