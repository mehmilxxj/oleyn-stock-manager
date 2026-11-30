import { createFileRoute } from "@tanstack/react-router";
import { CircleDollarSign, HandCoins, Plus, Receipt } from "lucide-react";

import { CardLine, DataTable, type Column } from "@/components/app/data-table";
import { FilterChips } from "@/components/app/filter-chips";
import { PageHeader } from "@/components/app/page-header";
import { QuickFormDialog } from "@/components/app/quick-form";
import { SearchInput } from "@/components/app/search-input";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { TODAY, customerById, customers, invoices, paymentStatus, products, type Invoice } from "@/data/mock";
import { useI18n } from "@/lib/i18n";
import { matches, validateListSearch, type ListSearch } from "@/lib/list-search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/sales")({
  validateSearch: validateListSearch,
  head: () => pageHead("Sales Invoices", "Sales invoices with paid and due amounts."),
  component: SalesPage,
});

const PAY_TONE = { paid: "success", partial: "warning", due: "danger" } as const;

function SalesPage() {
  const { t, money, num, pick, date } = useI18n();
  const { q = "", filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const setSearch = (patch: ListSearch) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const shop = (invoice: Invoice) => {
    const customer = customerById(invoice.customerId);
    return customer ? pick(customer.shop, customer.shopBn) : "—";
  };
  const statusOf = (invoice: Invoice) => paymentStatus(invoice.total, invoice.paid);
  const count = (status: string) => invoices.filter((i) => statusOf(i) === status).length;

  const rows = invoices.filter((invoice) => {
    const customer = customerById(invoice.customerId);
    return (
      (filter === "all" || statusOf(invoice) === filter) &&
      matches(q, invoice.no, customer?.shop ?? "", customer?.shopBn ?? "")
    );
  });

  const total = invoices.reduce((sum, i) => sum + i.total, 0);
  const collected = invoices.reduce((sum, i) => sum + i.paid, 0);

  const badge = (invoice: Invoice) => {
    const s = statusOf(invoice);
    return <StatusBadge tone={PAY_TONE[s]}>{t(`pay.${s}`)}</StatusBadge>;
  };
  const due = (invoice: Invoice) => invoice.total - invoice.paid;

  const columns: Column<Invoice>[] = [
    { id: "no", header: t("sales.number"), cell: (i) => <span className="font-semibold text-foreground">{i.no}</span> },
    { id: "date", header: t("common.date"), cell: (i) => date(i.date) },
    { id: "customer", header: t("common.customer"), cell: shop },
    { id: "items", header: t("common.items"), align: "right", cell: (i) => num(i.items) },
    { id: "total", header: t("common.total"), align: "right", cell: (i) => <span className="font-semibold">{money(i.total)}</span> },
    { id: "paid", header: t("common.paid"), align: "right", cell: (i) => money(i.paid) },
    {
      id: "due",
      header: t("common.due"),
      align: "right",
      cell: (i) => <span className={due(i) > 0 ? "font-semibold text-destructive" : "text-muted-foreground"}>{money(due(i))}</span>,
    },
    { id: "status", header: t("common.status"), cell: badge },
  ];

  return (
    <>
      <PageHeader
        title={t("sales.title")}
        description={t("sales.subtitle")}
        actions={
          <QuickFormDialog
            trigger={
              <Button size="touch" className="w-full sm:w-auto">
                <Plus /> {t("sales.add")}
              </Button>
            }
            title={t("sales.add")}
            description={t("sales.addDescription")}
            fields={[
              {
                name: "customer",
                label: t("common.customer"),
                type: "select",
                wide: true,
                options: customers.map((c) => ({ value: c.id, label: pick(c.shop, c.shopBn) })),
              },
              {
                name: "product",
                label: t("common.product"),
                type: "select",
                wide: true,
                options: products.map((p) => ({ value: p.id, label: pick(p.name, p.nameBn) })),
              },
              { name: "qty", label: t("common.quantity"), type: "number", placeholder: "0" },
              { name: "price", label: `${t("sales.unitPrice")} (৳)`, type: "number", placeholder: "0" },
              { name: "received", label: `${t("sales.receivedNow")} (৳)`, type: "number", placeholder: "0" },
              { name: "date", label: t("common.date"), type: "date", defaultValue: TODAY },
            ]}
          />
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <StatCard label={t("sales.monthTotal")} value={money(total)} icon={Receipt} tone="info" />
        <StatCard label={t("sales.collected")} value={money(collected)} icon={HandCoins} tone="success" />
        <div className="col-span-2 lg:col-span-1">
          <StatCard label={t("sales.outstanding")} value={money(total - collected)} icon={CircleDollarSign} tone="warning" />
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          initialValue={q}
          placeholder={t("sales.searchPlaceholder")}
          onChange={(value) => setSearch({ q: value || undefined })}
        />
        <FilterChips
          label={t("common.status")}
          value={filter}
          onChange={(value) => setSearch({ filter: value === "all" ? undefined : value })}
          options={[
            { value: "all", label: t("common.all"), count: invoices.length },
            { value: "paid", label: t("pay.paid"), count: count("paid") },
            { value: "partial", label: t("pay.partial"), count: count("partial") },
            { value: "due", label: t("pay.due"), count: count("due") },
          ]}
        />
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(i) => i.id}
        renderCard={(i) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-foreground">{shop(i)}</p>
                <p className="text-xs text-muted-foreground">
                  {i.no} · {date(i.date)} · {num(i.items)} {t("common.itemsCount")}
                </p>
              </div>
              {badge(i)}
            </div>
            <CardLine label={t("common.total")}>{money(i.total)}</CardLine>
            <CardLine label={t("common.paid")}>{money(i.paid)}</CardLine>
            <CardLine label={t("common.due")}>
              <span className={due(i) > 0 ? "text-destructive" : undefined}>{money(due(i))}</span>
            </CardLine>
          </div>
        )}
      />
    </>
  );
}
