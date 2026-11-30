import { createFileRoute } from "@tanstack/react-router";
import { CircleDollarSign, HandCoins, Plus, Truck } from "lucide-react";

import { CardLine, DataTable, type Column } from "@/components/app/data-table";
import { FilterChips } from "@/components/app/filter-chips";
import { PageHeader } from "@/components/app/page-header";
import { QuickFormDialog } from "@/components/app/quick-form";
import { SearchInput } from "@/components/app/search-input";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { TODAY, paymentStatus, products, purchases, type Purchase } from "@/data/mock";
import { useI18n } from "@/lib/i18n";
import { matches, validateListSearch, type ListSearch } from "@/lib/list-search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/purchases")({
  validateSearch: validateListSearch,
  head: () => pageHead("Purchases", "Goods bought from suppliers and what is still owed."),
  component: PurchasesPage,
});

const PAY_TONE = { paid: "success", partial: "warning", due: "danger" } as const;

function PurchasesPage() {
  const { t, money, num, pick, date } = useI18n();
  const { q = "", filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const setSearch = (patch: ListSearch) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const statusOf = (p: Purchase) => paymentStatus(p.total, p.paid);
  const count = (status: string) => purchases.filter((p) => statusOf(p) === status).length;
  const rows = purchases.filter(
    (p) => (filter === "all" || statusOf(p) === filter) && matches(q, p.no, p.supplier, p.supplierBn),
  );

  const total = purchases.reduce((sum, p) => sum + p.total, 0);
  const paid = purchases.reduce((sum, p) => sum + p.paid, 0);
  const due = (p: Purchase) => p.total - p.paid;
  const badge = (p: Purchase) => {
    const s = statusOf(p);
    return <StatusBadge tone={PAY_TONE[s]}>{t(`pay.${s}`)}</StatusBadge>;
  };

  const columns: Column<Purchase>[] = [
    { id: "no", header: t("purchases.number"), cell: (p) => <span className="font-semibold text-foreground">{p.no}</span> },
    { id: "date", header: t("common.date"), cell: (p) => date(p.date) },
    { id: "supplier", header: t("purchases.supplier"), cell: (p) => pick(p.supplier, p.supplierBn) },
    { id: "items", header: t("common.items"), align: "right", cell: (p) => num(p.items) },
    { id: "total", header: t("common.total"), align: "right", cell: (p) => <span className="font-semibold">{money(p.total)}</span> },
    { id: "paid", header: t("common.paid"), align: "right", cell: (p) => money(p.paid) },
    {
      id: "due",
      header: t("common.due"),
      align: "right",
      cell: (p) => <span className={due(p) > 0 ? "font-semibold text-destructive" : "text-muted-foreground"}>{money(due(p))}</span>,
    },
    { id: "status", header: t("common.status"), cell: badge },
  ];

  return (
    <>
      <PageHeader
        title={t("purchases.title")}
        description={t("purchases.subtitle")}
        actions={
          <QuickFormDialog
            trigger={
              <Button size="touch" className="w-full sm:w-auto">
                <Plus /> {t("purchases.add")}
              </Button>
            }
            title={t("purchases.add")}
            description={t("purchases.addDescription")}
            fields={[
              { name: "supplier", label: t("purchases.supplier"), wide: true },
              {
                name: "product",
                label: t("common.product"),
                type: "select",
                wide: true,
                options: products.map((p) => ({ value: p.id, label: pick(p.name, p.nameBn) })),
              },
              { name: "qty", label: t("common.quantity"), type: "number", placeholder: "0" },
              { name: "cost", label: `${t("purchases.unitCost")} (৳)`, type: "number", placeholder: "0" },
              { name: "paid", label: `${t("purchases.paidNow")} (৳)`, type: "number", placeholder: "0" },
              { name: "date", label: t("common.date"), type: "date", defaultValue: TODAY },
            ]}
          />
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <StatCard label={t("purchases.monthTotal")} value={money(total)} icon={Truck} tone="info" />
        <StatCard label={t("purchases.paidTotal")} value={money(paid)} icon={HandCoins} tone="success" />
        <div className="col-span-2 lg:col-span-1">
          <StatCard label={t("purchases.payable")} value={money(total - paid)} icon={CircleDollarSign} tone="warning" />
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          initialValue={q}
          placeholder={t("purchases.searchPlaceholder")}
          onChange={(value) => setSearch({ q: value || undefined })}
        />
        <FilterChips
          label={t("common.status")}
          value={filter}
          onChange={(value) => setSearch({ filter: value === "all" ? undefined : value })}
          options={[
            { value: "all", label: t("common.all"), count: purchases.length },
            { value: "paid", label: t("pay.paid"), count: count("paid") },
            { value: "partial", label: t("pay.partial"), count: count("partial") },
            { value: "due", label: t("pay.due"), count: count("due") },
          ]}
        />
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(p) => p.id}
        renderCard={(p) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-foreground">{pick(p.supplier, p.supplierBn)}</p>
                <p className="text-xs text-muted-foreground">
                  {p.no} · {date(p.date)} · {num(p.items)} {t("common.itemsCount")}
                </p>
              </div>
              {badge(p)}
            </div>
            <CardLine label={t("common.total")}>{money(p.total)}</CardLine>
            <CardLine label={t("common.paid")}>{money(p.paid)}</CardLine>
            <CardLine label={t("common.due")}>
              <span className={due(p) > 0 ? "text-destructive" : undefined}>{money(due(p))}</span>
            </CardLine>
          </div>
        )}
      />
    </>
  );
}
