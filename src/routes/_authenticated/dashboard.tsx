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
import { useCallback, useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { BarChart } from "@/components/app/bar-chart";
import { PageHeader } from "@/components/app/page-header";
import { SectionCard } from "@/components/app/section-card";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Dashboard", "Today's sales, customer dues and stock at a glance."),
  component: DashboardPage,
});

const PAY_TONE = {
  paid: "success",
  partial: "warning",
  due: "danger",
} as const;

type Invoice = {
  id: string;
  no: string;
  customerId: string;
  date: string;
  total: number;
  paid: number;
  due: number;
};

type Customer = {
  id: string;
  name: string;
  address: string;
  due: number;
};

type Product = {
  id: string;
  name: string;
  unit: string;
  stock: number;
  cost: number;
  threshold: number;
};

function localDay(value: string | Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function DashboardPage() {
  const { t, money, compactMoney, num, weekday } = useI18n();
  const { role, businessId } = useRole();
  const isOwner = role === "owner";

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    if (!businessId) return;

    setLoading(true);
    setError("");

    try {
      const [inv, cust, stock, master] = await Promise.all([
        supabase
          .from("invoice_balances")
          .select("*")
          .eq("business_id", businessId)
          .order("created_at", { ascending: false }),

        supabase
          .from("customer_balances")
          .select("*")
          .eq("business_id", businessId),

        supabase
          .from("product_stock")
          .select("*")
          .eq("business_id", businessId),

        supabase
          .from("products")
          .select("id, low_stock_threshold, is_active")
          .eq("business_id", businessId),
      ]);

      for (const result of [inv, cust, stock, master]) {
        if (result.error) {
          throw new Error(result.error.message);
        }
      }

      const costMap = new Map<string, number>();

      if (isOwner) {
        const { data, error } = await supabase
          .from("product_costs")
          .select("product_id, purchase_cost")
          .eq("business_id", businessId);

        if (error) throw new Error(error.message);

        for (const p of data ?? []) {
          costMap.set(p.product_id, Number(p.purchase_cost));
        }
      }

      const masterMap = new Map(
        (master.data ?? []).map((p) => [p.id, p])
      );

      setInvoices(
        (inv.data ?? [])
          .filter((i) => i.invoice_id)
          .map((i) => ({
            id: i.invoice_id!,
            no: i.invoice_number ?? "",
            customerId: i.customer_id ?? "",
            date: i.created_at ?? "",
            total: Number(i.total_amount ?? 0),
            paid: Number(i.paid_amount ?? 0),
            due: Number(i.outstanding_amount ?? 0),
          }))
      );

      setCustomers(
        (cust.data ?? [])
          .filter((c) => c.customer_id)
          .map((c) => ({
            id: c.customer_id!,
            name: c.name ?? "",
            address: c.address ?? "",
            due: Number(c.total_due ?? 0),
          }))
      );

      setProducts(
        (stock.data ?? [])
          .filter(
            (p) =>
              p.product_id &&
              masterMap.get(p.product_id)?.is_active
          )
          .map((p) => ({
            id: p.product_id!,
            name: p.name ?? "",
            unit: p.unit ?? "",
            stock: Number(p.current_stock ?? 0),
            cost: costMap.get(p.product_id!) ?? 0,
            threshold: Number(
              masterMap.get(p.product_id!)?.low_stock_threshold ?? 0
            ),
          }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, [businessId, isOwner]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const today = localDay(new Date());

  const todayInvoices = invoices.filter(
    (i) => i.date && localDay(i.date) === today
  );

  const todaySales = todayInvoices.reduce(
    (sum, i) => sum + i.total,
    0
  );

  const totalDues = customers.reduce(
    (sum, c) => sum + c.due,
    0
  );

  const owing = customers.filter((c) => c.due > 0);

  const stockValue = products.reduce(
    (sum, p) => sum + p.stock * p.cost,
    0
  );

  const lowStock = products.filter(
    (p) => p.stock <= p.threshold
  );

  const topDues = [...owing]
    .sort((a, b) => b.due - a.due)
    .slice(0, 4);

  const salesLast7Days = Array.from(
    { length: 7 },
    (_, index) => {
      const day = localDay(
        new Date(Date.now() - (6 - index) * 86400000)
      );

      return {
        date: day,
        total: invoices
          .filter((i) => i.date && localDay(i.date) === day)
          .reduce((sum, i) => sum + i.total, 0),
      };
    }
  );

  const weekTotal = salesLast7Days.reduce(
    (sum, d) => sum + d.total,
    0
  );

  const actions = [
    {
      to: "/sales",
      label: t("dash.newInvoice"),
      icon: FilePlus2,
      show: true,
    },
    {
      to: "/customers",
      label: t("dash.receivePayment"),
      icon: HandCoins,
      show: true,
    },
    {
      to: "/purchases",
      label: t("dash.addPurchase"),
      icon: Truck,
      show: isOwner,
    },
    {
      to: "/products",
      label: t("dash.addProduct"),
      icon: PackagePlus,
      show: isOwner,
    },
  ] as const;

  if (loading) {
    return (
      <>
        <PageHeader
          title="Dashboard"
          description={t("dash.subtitle")}
        />
        <p className="py-10 text-center text-muted-foreground">
          Loading live dashboard...
        </p>
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader
          title="Dashboard"
          description={t("dash.subtitle")}
        />
        <div className="rounded-lg border p-4">
          <p role="alert" className="text-destructive">
            {error}
          </p>
          <Button
            variant="outline"
            className="mt-3"
            onClick={() => void loadData()}
          >
            Retry
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={t("dash.subtitle")}
        actions={
          <Button
            variant="outline"
            onClick={() => void loadData()}
          >
            Refresh
          </Button>
        }
      />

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

        {isOwner && (
          <StatCard
            label={t("dash.stockValue")}
            value={money(stockValue)}
            hint={t("dash.atCost")}
            icon={Banknote}
            tone="info"
          />
        )}

        <StatCard
          label={t("dash.lowStock")}
          value={num(lowStock.length)}
          hint={t("dash.needReorder")}
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      <section
        aria-label={t("dash.quickActions")}
        className="mt-5"
      >
        <h2 className="mb-3 text-base font-semibold">
          {t("dash.quickActions")}
        </h2>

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
                <action.icon
                  className="size-6 shrink-0"
                  aria-hidden="true"
                />
                <span className="min-w-0 leading-tight">
                  {action.label}
                </span>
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
              <span className="font-semibold text-foreground tabular-nums">
                {money(weekTotal)}
              </span>
            </span>
          }
        >
          <BarChart
            data={salesLast7Days.map((day) => ({
              label: weekday(day.date),
              values: [day.total],
            }))}
            series={[
              {
                label: t("analytics.sales"),
                className: "bg-primary",
              },
            ]}
            formatValue={compactMoney}
          />
        </SectionCard>

        {isOwner && (
          <SectionCard title={t("dash.aiTitle")}>
            <div className="flex h-full flex-col">
              <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <ScanLine className="size-7" />
              </span>

              <p className="mt-4 text-base leading-relaxed">
                {t("dash.aiDescription")}
              </p>

              <Link
                to="/purchases"
                className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-base font-semibold text-primary-foreground shadow-card"
              >
                <ScanLine className="size-5" />
                {t("dash.aiButton")}
              </Link>

              <p className="mt-3 text-xs text-muted-foreground">
                AI scanner integration pending. Manual purchase entry is available.
              </p>
            </div>
          </SectionCard>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <SectionCard
          title={t("dash.recentInvoices")}
          action={
            <Link
              to="/sales"
              className="text-sm font-semibold text-primary hover:underline"
            >
              {t("common.viewAll")}
            </Link>
          }
        >
          {invoices.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No invoices yet.
            </p>
          )}

          <ul className="divide-y divide-border">
            {invoices.slice(0, 5).map((invoice) => {
              const customer = customers.find(
                (c) => c.id === invoice.customerId
              );

              const status =
                invoice.due <= 0
                  ? "paid"
                  : invoice.paid > 0
                    ? "partial"
                    : "due";

              return (
                <li
                  key={invoice.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {customer?.name ?? "Customer"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {invoice.no.slice(0, 12)}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums">
                      {money(invoice.total)}
                    </p>
                    <StatusBadge
                      tone={PAY_TONE[status]}
                      className="mt-1 px-2 py-0.5"
                    >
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
              className="text-sm font-semibold text-primary hover:underline"
            >
              {t("common.viewAll")}
            </Link>
          }
        >
          {lowStock.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No low-stock products.
            </p>
          )}

          <ul className="divide-y divide-border">
            {lowStock.map((product) => {
              const status =
                product.stock <= 0 ? "out" : "low";

              return (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {product.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {num(product.stock)} {product.unit}{" "}
                      {t("dash.left")}
                    </p>
                  </div>

                  <StatusBadge
                    tone={status === "out" ? "danger" : "warning"}
                  >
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
            <Link
              to="/customers"
              className="text-sm font-semibold text-primary hover:underline"
            >
              {t("common.viewAll")}
            </Link>
          }
        >
          {topDues.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No outstanding customer dues.
            </p>
          )}

          <ul className="divide-y divide-border">
            {topDues.map((customer) => (
              <li
                key={customer.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {customer.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {customer.address || "—"}
                  </p>
                </div>

                <p className="shrink-0 text-sm font-bold tabular-nums">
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