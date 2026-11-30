import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, HandCoins, Phone, Plus, Users, Wallet } from "lucide-react";

import { ProgressRow } from "@/components/app/bar-chart";
import { CardLine, DataTable, type Column } from "@/components/app/data-table";
import { FilterChips } from "@/components/app/filter-chips";
import { PageHeader } from "@/components/app/page-header";
import { QuickFormDialog } from "@/components/app/quick-form";
import { SearchInput } from "@/components/app/search-input";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { TODAY, customerStatus, customers, type Customer } from "@/data/mock";
import { useI18n } from "@/lib/i18n";
import { matches, validateListSearch, type ListSearch } from "@/lib/list-search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/customers")({
  validateSearch: validateListSearch,
  head: () => pageHead("Customers & Dues", "Customer dues, credit limits and payments."),
  component: CustomersPage,
});

const TONE = { clear: "success", due: "warning", over: "danger" } as const;
const BAR = { clear: "bg-success", due: "bg-primary", over: "bg-destructive" } as const;

function CustomersPage() {
  const { t, money, num, pick, date } = useI18n();
  const { q = "", filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const setSearch = (patch: ListSearch) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const count = (status: string) => customers.filter((c) => customerStatus(c) === status).length;
  const rows = customers
    .filter(
      (c) =>
        (filter === "all" || customerStatus(c) === filter) &&
        matches(q, c.shop, c.shopBn, c.owner, c.ownerBn, c.area, c.areaBn, c.phone),
    )
    .sort((a, b) => b.due - a.due);

  const totalDues = customers.reduce((sum, c) => sum + c.due, 0);
  const percent = (c: Customer) => Math.round((c.due / c.creditLimit) * 100);

  const badge = (c: Customer) => {
    const s = customerStatus(c);
    return <StatusBadge tone={TONE[s]}>{t(`cust.${s}`)}</StatusBadge>;
  };

  const receive = (c: Customer, full: boolean) => (
    <QuickFormDialog
      trigger={
        <Button
          variant="outline"
          size={full ? "touch" : "default"}
          className={full ? "w-full" : undefined}
          disabled={c.due <= 0}
        >
          <HandCoins /> {t("customers.receive")}
        </Button>
      }
      title={`${t("customers.receive")} — ${pick(c.shop, c.shopBn)}`}
      description={`${t("customers.receiveDescription")} ${t("customers.currentDue")}: ${money(c.due)}`}
      fields={[
        { name: "amount", label: `${t("common.amount")} (৳)`, type: "number", placeholder: "0" },
        { name: "date", label: t("common.date"), type: "date", defaultValue: TODAY },
        {
          name: "method",
          label: t("customers.method"),
          type: "select",
          wide: true,
          options: [
            { value: "cash", label: t("customers.cash") },
            { value: "bkash", label: t("customers.bkash") },
            { value: "nagad", label: t("customers.nagad") },
            { value: "bank", label: t("customers.bank") },
          ],
        },
        { name: "note", label: `${t("common.note")} (${t("common.optional")})`, wide: true },
      ]}
    />
  );

  const columns: Column<Customer>[] = [
    {
      id: "shop",
      header: t("customers.shop"),
      cell: (c) => (
        <div>
          <p className="font-semibold text-foreground">{pick(c.shop, c.shopBn)}</p>
          <p className="text-xs text-muted-foreground">
            {pick(c.owner, c.ownerBn)} · {pick(c.area, c.areaBn)}
          </p>
        </div>
      ),
    },
    { id: "phone", header: t("common.phone"), cell: (c) => <span className="whitespace-nowrap">{c.phone}</span> },
    { id: "last", header: t("customers.lastPayment"), cell: (c) => <span className="whitespace-nowrap">{date(c.lastPayment)}</span> },
    {
      id: "due",
      header: t("customers.currentDue"),
      cell: (c) => (
        <div className="min-w-40">
          <ProgressRow
            label={`${num(percent(c))}% ${t("customers.ofLimit")}`}
            value={money(c.due)}
            percent={percent(c)}
            barClassName={BAR[customerStatus(c)]}
          />
        </div>
      ),
    },
    { id: "limit", header: t("customers.creditLimit"), align: "right", cell: (c) => money(c.creditLimit) },
    { id: "status", header: t("common.status"), cell: badge },
    { id: "action", header: "", align: "right", cell: (c) => receive(c, false) },
  ];

  return (
    <>
      <PageHeader
        title={t("customers.title")}
        description={t("customers.subtitle")}
        actions={
          <QuickFormDialog
            trigger={
              <Button size="touch" className="w-full sm:w-auto">
                <Plus /> {t("customers.add")}
              </Button>
            }
            title={t("customers.add")}
            description={t("customers.addDescription")}
            fields={[
              { name: "shop", label: t("customers.shop"), wide: true },
              { name: "owner", label: t("customers.owner") },
              { name: "phone", label: t("common.phone"), type: "tel", placeholder: "01XXXXXXXXX" },
              { name: "area", label: t("customers.area") },
              { name: "limit", label: `${t("customers.creditLimit")} (৳)`, type: "number", placeholder: "0" },
            ]}
          />
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <div className="col-span-2 lg:col-span-1">
          <StatCard label={t("dash.totalDues")} value={money(totalDues)} icon={Wallet} tone="warning" />
        </div>
        <StatCard
          label={t("customers.withDues")}
          value={`${num(customers.length - count("clear"))} / ${num(customers.length)}`}
          icon={Users}
          tone="info"
        />
        <StatCard label={t("customers.overLimit")} value={num(count("over"))} icon={AlertTriangle} tone="danger" />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          initialValue={q}
          placeholder={t("customers.searchPlaceholder")}
          onChange={(value) => setSearch({ q: value || undefined })}
        />
        <FilterChips
          label={t("common.status")}
          value={filter}
          onChange={(value) => setSearch({ filter: value === "all" ? undefined : value })}
          options={[
            { value: "all", label: t("common.all"), count: customers.length },
            { value: "due", label: t("cust.due"), count: count("due") },
            { value: "over", label: t("cust.over"), count: count("over") },
            { value: "clear", label: t("cust.clear"), count: count("clear") },
          ]}
        />
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(c) => c.id}
        renderCard={(c) => (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-foreground">{pick(c.shop, c.shopBn)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {pick(c.owner, c.ownerBn)} · {pick(c.area, c.areaBn)}
                </p>
              </div>
              {badge(c)}
            </div>
            <ProgressRow
              label={`${num(percent(c))}% ${t("customers.ofLimit")}`}
              value={money(c.due)}
              percent={percent(c)}
              barClassName={BAR[customerStatus(c)]}
            />
            <CardLine label={t("customers.creditLimit")}>{money(c.creditLimit)}</CardLine>
            <CardLine label={t("customers.lastPayment")}>{date(c.lastPayment)}</CardLine>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 pt-1">
              <Button asChild variant="outline" size="touch" className="px-4">
                <a href={`tel:${c.phone.replace(/-/g, "")}`} aria-label={`${t("common.phone")} ${c.phone}`}>
                  <Phone />
                </a>
              </Button>
              {receive(c, true)}
            </div>
          </div>
        )}
      />
    </>
  );
}
