import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  Banknote,
  FilePlus2,
  HandCoins,
  PackagePlus,
  ScanLine,
  TrendingUp,
  Truck,
  Wallet,
} from "lucide-react";

import { BarChart } from "@/components/app/bar-chart";
import { PageHeader } from "@/components/app/page-header";
import { SectionCard } from "@/components/app/section-card";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import {
  TODAY,
  customerById,
  customers,
  invoices,
  paymentStatus,
  products,
  salesLast7Days,
  stockStatus,
} from "@/data/mock";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Dashboard", "Today's sales, customer dues and stock at a glance."),
  component: DashboardPage,
});

const PAY_TONE = { paid: "success", partial: "warning", due: "danger" } as const;

function DashboardPage() {
  const { t, money, compactMoney, num, pick, weekday } = useI18n();
  const { role } = useRole();
  const isOwner = role === "owner";

  const todayInvoices = invoices.filter((invoice) => invoice.date === TODAY);
  const todaySales = todayInvoices.reduce((sum, invoice) => sum + invoice.total, 0);
  const totalDues = customers.reduce((sum, customer) => sum + customer.due, 0);
  const owing = customers.filter((customer) => customer.due > 0);
  const stockValue = products.reduce((sum, product) => sum + product.stock * product.cost, 0);
  const lowStock = products.filter((product) => stockStatus(product) !== "ok");
  const weekTotal = salesLast7Days.reduce((sum, day) => sum + day.total, 0);
  const topDues = [...owing].sort((a, b) => b.due - a.due).slice(0, 4);

  const actions = [
    { to: "/sales", label: t("dash.newInvoice"), icon: FilePlus2, show: true },
    { to: "/customers", label: t("dash.receivePayment"), icon: HandCoins, show: true },
    { to: "/purchases", label: t("dash.addPurchase"), icon: Truck, show: isOwner },
    { to: "/products", label: t("dash.addProduct"), icon: PackagePlus, show: true },
  ] as const;

  return (
    <>
      <PageHeader title={t("dash.greeting")} description={t("dash.subtitle")} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard
          label={t("dash.todaySales")}
          value={money(todaySales)}
          hint={`${num(todayInvoices.length)} ${t("dash.todayInvoices")}`}
          icon={TrendingUp}
          tone="success"
        />
        <StatCard
          label={t("dash.totalDues")}
          value={money(totalDues)}
          hint={`${num(owing.length)} ${t("dash.customersOwing")}`}
          icon={Wallet}
          tone="warning"
        />
        {isOwner ? (
          <StatCard
            label={t("dash.stockValue")}
            value={money(stockValue)}
            hint={t("dash.atCost")}
            icon={Banknote}
            tone="info"
          />
        ) : null}
        <StatCard
          label={t("dash.lowStock")}
          value={num(lowStock.length)}
          hint={t("dash.needReorder")}
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      <section aria-label={t("dash.quickActions")} className="mt-5">
        <h2 className="mb-3 text-base font-semibold text-foreground">{t("dash.quickActions")}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {actions
            .filter((action) => action.show)
            .map((action, index) => (
              <Link
                key={action.to}
                to={action.to}
                className={
                  index === 0
                    ? "flex min-h-16 items-center gap-3 rounded-xl bg-primary px-4 py-3 text-base font-semibold text-primary-foreground shadow-card transition-colors hover:bg-primary/90"
                    : "flex min-h-16 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-base font-semibold text-foreground shadow-card transition-colors hover:bg-accent"
                }
              >
                <action.icon className="size-6 shrink-0" aria-hidden="true" />
                <span className="min-w-0 leading-tight">{action.label}</span>
              </Link>
            ))}
        </div>
      </section>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <SectionCard
          title={t("dash.salesWeek")}
          className={isOwner ? "lg:col-span-2" : "lg:col-span-3"}
          action={
            <span className="text-sm text-muted-foreground">
              {t("dash.weekTotal")}:{" "}
              <span className="font-semibold text-foreground tabular-nums">{money(weekTotal)}</span>
            </span>
          }
        >
          <BarChart
            data={salesLast7Days.map((day) => ({ label: weekday(day.date), values: [day.total] }))}
            series={[{ label: t("analytics.sales"), className: "bg-primary" }]}
            formatValue={compactMoney}
          />
        </SectionCard>

        {/* Purchases are owner-only, so the memo scanner is too. */}
        {isOwner ? (
          <SectionCard title={t("dash.aiTitle")}>
            <div className="flex h-full flex-col">
              <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <ScanLine className="size-7" aria-hidden="true" />
              </span>
              <p className="mt-4 text-base leading-relaxed text-foreground">{t("dash.aiDescription")}</p>
              <Link
                to="/purchases"
                className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-base font-semibold text-primary-foreground shadow-card transition-colors hover:bg-primary/90"
              >
                <ScanLine className="size-5" aria-hidden="true" />
                {t("dash.aiButton")}
              </Link>
              <p className="mt-3 text-xs text-muted-foreground">{t("dash.aiNote")}</p>
            </div>
          </SectionCard>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <SectionCard
          title={t("dash.recentInvoices")}
          action={
            <Link to="/sales" className="text-sm font-semibold text-primary hover:underline">
              {t("common.viewAll")}
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {invoices.slice(0, 5).map((invoice) => {
              const customer = customerById(invoice.customerId);
              const status = paymentStatus(invoice.total, invoice.paid);
              return (
                <li key={invoice.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {customer ? pick(customer.shop, customer.shopBn) : invoice.no}
                    </p>
                    <p className="text-xs text-muted-foreground">{invoice.no}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-foreground tabular-nums">{money(invoice.total)}</p>
                    <StatusBadge tone={PAY_TONE[status]} className="mt-1 px-2 py-0.5">
                      {t(`pay.${status}`)}
                    </StatusBadge>
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>

        <SectionCard
          title={t("dash.lowStockTitle")}
          action={
            <Link
              to="/products"
              search={{ filter: "low" }}
              className="text-sm font-semibold text-primary hover:underline"
            >
              {t("common.viewAll")}
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {lowStock.map((product) => {
              const status = stockStatus(product);
              return (
                <li key={product.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {pick(product.name, product.nameBn)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {num(product.stock)} {t(`unit.${product.unit}`)} {t("dash.left")}
                    </p>
                  </div>
                  <StatusBadge tone={status === "out" ? "danger" : "warning"}>
                    {t(`stock.${status}`)}
                  </StatusBadge>
                </li>
              );
            })}
          </ul>
        </SectionCard>

        <SectionCard
          title={t("dash.topDues")}
          action={
            <Link to="/customers" className="text-sm font-semibold text-primary hover:underline">
              {t("common.viewAll")}
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {topDues.map((customer) => (
              <li key={customer.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {pick(customer.shop, customer.shopBn)}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {pick(customer.area, customer.areaBn)}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-bold text-foreground tabular-nums">
                  {money(customer.due)}
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </>
  );
}
