import { createFileRoute } from "@tanstack/react-router";
import { Activity, Receipt, TrendingUp, Wallet } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { BarChart, ProgressRow } from "@/components/app/bar-chart";
import { PageHeader } from "@/components/app/page-header";
import { SectionCard } from "@/components/app/section-card";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => pageHead("Analytics", "Business performance and product usage."),
  component: AnalyticsPage,
});

type Invoice = {
  id: string;
  date: string;
  total: number;
  due: number;
};

type Purchase = {
  date: string;
  total: number;
};

type Event = {
  id: string;
  name: string;
  user: string;
  date: string;
  demo: boolean;
};

type SaleItem = {
  invoiceId: string;
  productId: string;
  revenue: number;
};

const EVENT_LABELS: Record<string, string> = {
  product_created: "Product created",
  customer_created: "Customer created",
  purchase_created: "Purchase created",
  invoice_created: "Sales invoice created",
  credit_sale_created: "Credit sale created",
  payment_recorded: "Payment recorded",
  stock_adjusted: "Stock adjusted",
  ai_memo_extracted: "AI memo extracted",
};

function monthKey(value: string | Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
  }).format(new Date(value));
}

function AnalyticsPage() {
  const { t, money, compactMoney, num } = useI18n();
  const { role, businessId } = useRole();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [items, setItems] = useState<SaleItem[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [includeDemo, setIncludeDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    if (!businessId || role !== "owner") return;

    setLoading(true);
    setError("");

    try {
      const [inv, pur, evt, saleItems, prod] = await Promise.all([
        supabase
          .from("invoice_balances")
          .select("*")
          .eq("business_id", businessId),

        supabase
          .from("purchases")
          .select("created_at, total_amount")
          .eq("business_id", businessId),

        supabase
          .from("analytics_events")
          .select("id, event_name, user_id, is_demo, created_at")
          .eq("business_id", businessId)
          .order("created_at", { ascending: false }),

        supabase
          .from("sales_invoice_items")
          .select("invoice_id, product_id, line_total")
          .eq("business_id", businessId),

        supabase
          .from("products")
          .select("id, name")
          .eq("business_id", businessId),
      ]);

      for (const result of [inv, pur, evt, saleItems, prod]) {
        if (result.error) {
          throw new Error(result.error.message);
        }
      }

      setInvoices(
        (inv.data ?? [])
          .filter((i) => i.invoice_id && i.created_at)
          .map((i) => ({
            id: i.invoice_id!,
            date: i.created_at!,
            total: Number(i.total_amount ?? 0),
            due: Number(i.outstanding_amount ?? 0),
          }))
      );

      setPurchases(
        (pur.data ?? []).map((p) => ({
          date: p.created_at,
          total: Number(p.total_amount),
        }))
      );

      setEvents(
        (evt.data ?? []).map((e) => ({
          id: e.id,
          name: e.event_name,
          user: e.user_id ?? "",
          date: e.created_at,
          demo: e.is_demo,
        }))
      );

      setItems(
        (saleItems.data ?? []).map((i) => ({
          invoiceId: i.invoice_id,
          productId: i.product_id,
          revenue: Number(i.line_total),
        }))
      );

      setNames(
        Object.fromEntries(
          (prod.data ?? []).map((p) => [p.id, p.name])
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load analytics."
      );
    } finally {
      setLoading(false);
    }
  }, [businessId, role]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const now = new Date();
  const currentMonth = monthKey(now);

  const monthInvoices = invoices.filter(
    (i) => monthKey(i.date) === currentMonth
  );

  const sales = monthInvoices.reduce(
    (sum, i) => sum + i.total,
    0
  );

  const purchaseTotal = purchases
    .filter((p) => monthKey(p.date) === currentMonth)
    .reduce((sum, p) => sum + p.total, 0);

  const avgInvoice = monthInvoices.length
    ? sales / monthInvoices.length
    : 0;

  const totalDue = invoices.reduce(
    (sum, i) => sum + i.due,
    0
  );

  const monthly = Array.from({ length: 6 }, (_, index) => {
    const localNow = new Date(
      Date.now() + 6 * 60 * 60 * 1000
    );

    const month = new Date(
      Date.UTC(
        localNow.getUTCFullYear(),
        localNow.getUTCMonth() - (5 - index),
        15
      )
    );

    const key = monthKey(month);

    return {
      label: month.toLocaleDateString("en-GB", {
        month: "short",
        timeZone: "Asia/Dhaka",
      }),
      values: [
        invoices
          .filter((i) => monthKey(i.date) === key)
          .reduce((sum, i) => sum + i.total, 0),

        purchases
          .filter((p) => monthKey(p.date) === key)
          .reduce((sum, p) => sum + p.total, 0),
      ],
    };
  });

  const ageing = [0, 0, 0];

  for (const invoice of invoices) {
    if (invoice.due <= 0) continue;

    const age = Math.max(
      0,
      Math.floor(
        (now.getTime() - new Date(invoice.date).getTime()) /
          86400000
      )
    );

    const bucket = age < 30 ? 0 : age < 60 ? 1 : 2;

    ageing[bucket] += invoice.due;
  }

  const monthInvoiceIds = new Set(
    monthInvoices.map((i) => i.id)
  );

  const revenueMap = new Map<string, number>();

  for (const item of items) {
    if (!monthInvoiceIds.has(item.invoiceId)) continue;

    revenueMap.set(
      item.productId,
      (revenueMap.get(item.productId) ?? 0) + item.revenue
    );
  }

  const topProducts = [...revenueMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topMax = Math.max(
    1,
    ...topProducts.map(([, value]) => value)
  );

  const visibleEvents = events.filter(
    (e) => includeDemo || !e.demo
  );

  const eventCounts = new Map<string, number>();

  for (const event of visibleEvents) {
    eventCounts.set(
      event.name,
      (eventCounts.get(event.name) ?? 0) + 1
    );
  }

  const eventTypes = [
    ...new Set([
      ...Object.keys(EVENT_LABELS).filter(
        (name) => name !== "ai_memo_extracted"
      ),
      ...events.map((e) => e.name),
    ]),
  ];

  const eventRows = eventTypes
    .map((name) => ({
      name,
      count: eventCounts.get(name) ?? 0,
    }))
    .sort((a, b) => b.count - a.count);

  const maxEvent = Math.max(
    1,
    ...eventRows.map((e) => e.count)
  );

  const activeUsers = new Set(
    visibleEvents.map((e) => e.user).filter(Boolean)
  ).size;

  const demoCount = events.filter((e) => e.demo).length;

  const formatDate = (value: string) =>
    new Date(value).toLocaleString("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  if (role !== "owner") {
    return (
      <p className="p-4 text-destructive">
        Analytics is available to owners only.
      </p>
    );
  }

  return (
    <>
      <PageHeader
        title={t("analytics.title")}
        description="Live business performance and product usage."
        actions={
          <Button
            variant="outline"
            onClick={() => void loadData()}
          >
            Refresh
          </Button>
        }
      />

      {loading ? (
        <p className="py-10 text-center text-muted-foreground">
          Loading live analytics...
        </p>
      ) : error ? (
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
      ) : (
        <>
          <h2 className="mb-3 text-lg font-semibold">
            Business performance
          </h2>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard
              label="Sales this month"
              value={money(sales)}
              icon={TrendingUp}
              tone="success"
            />

            <StatCard
              label="Purchases this month"
              value={money(purchaseTotal)}
              icon={Receipt}
              tone="info"
            />

            <StatCard
              label="Outstanding dues"
              value={money(totalDue)}
              icon={Wallet}
              tone="warning"
            />

            <StatCard
              label="Average invoice this month"
              value={money(avgInvoice)}
              icon={Receipt}
              tone="neutral"
            />
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <SectionCard
              title={t("analytics.salesVsPurchases")}
              className="lg:col-span-2"
            >
              <BarChart
                data={monthly}
                series={[
                  {
                    label: t("analytics.sales"),
                    className: "bg-primary",
                  },
                  {
                    label: t("analytics.purchases"),
                    className: "bg-chart-3/60",
                  },
                ]}
                formatValue={compactMoney}
              />

              <p className="mt-3 text-xs text-muted-foreground">
                Sales and purchases are transaction totals,
                not a measure of profit.
              </p>
            </SectionCard>

            <SectionCard title="Outstanding dues by invoice age">
              <div className="space-y-4">
                {ageing.map((value, index) => (
                  <ProgressRow
                    key={index}
                    label={
                      ["0–29 days", "30–59 days", "60+ days"][index]
                    }
                    value={money(value)}
                    percent={
                      totalDue ? (value / totalDue) * 100 : 0
                    }
                    barClassName={
                      ["bg-success", "bg-warning", "bg-destructive"][index]
                    }
                  />
                ))}

                <div className="flex justify-between border-t pt-3">
                  <span>Total outstanding</span>
                  <span className="font-bold">
                    {money(totalDue)}
                  </span>
                </div>
              </div>
            </SectionCard>
          </div>

          <div className="mt-4">
            <SectionCard title="Top products by sales this month">
              {topProducts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No sales recorded this month.
                </p>
              ) : (
                <div className="space-y-4">
                  {topProducts.map(([id, value]) => (
                    <ProgressRow
                      key={id}
                      label={names[id] ?? id}
                      value={money(value)}
                      percent={(value / topMax) * 100}
                    />
                  ))}
                </div>
              )}
            </SectionCard>
          </div>

          <section className="mt-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">
                  Product usage analytics
                </h2>

                <p className="text-sm text-muted-foreground">
                  Real events recorded by the application backend.
                </p>
              </div>

              <Button
                variant={includeDemo ? "default" : "outline"}
                onClick={() => setIncludeDemo(!includeDemo)}
              >
                {includeDemo
                  ? "Hide seeded demo events"
                  : "Include seeded demo events"}
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard
                label="Recorded events"
                value={num(visibleEvents.length)}
                icon={Activity}
                tone="info"
              />

              <StatCard
                label="Event types observed"
                value={num(eventCounts.size)}
                icon={Activity}
                tone="success"
              />

              <StatCard
                label="Users with recorded events"
                value={num(activeUsers)}
                icon={Activity}
                tone="neutral"
              />

              <StatCard
                label="Seeded demo events"
                value={num(demoCount)}
                icon={Activity}
                tone="neutral"
              />
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              {includeDemo
                ? "Showing seeded demo and subsequent recorded activity."
                : "Seeded events excluded. Current activity includes MVP testing."}
              {" "}These are cumulative event counts, not retention or activation rates.
            </p>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <SectionCard title="Events by type">
                <div className="space-y-4">
                  {eventRows.map((event) => (
                    <ProgressRow
                      key={event.name}
                      label={
                        EVENT_LABELS[event.name] ?? event.name
                      }
                      value={num(event.count)}
                      percent={(event.count / maxEvent) * 100}
                    />
                  ))}
                </div>
              </SectionCard>

              <SectionCard title="Core workflow activity">
                <div className="space-y-4">
                  {[
                    "product_created",
                    "purchase_created",
                    "invoice_created",
                    "credit_sale_created",
                    "payment_recorded",
                  ].map((name) => (
                    <div
                      key={name}
                      className="flex items-center justify-between gap-3 border-b pb-3"
                    >
                      <span className="text-sm">
                        {EVENT_LABELS[name]}
                      </span>

                      <span className="font-semibold tabular-nums">
                        {num(eventCounts.get(name) ?? 0)}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-xs text-muted-foreground">
                  Use these counts to verify workflow adoption.
                  They do not represent a sequential conversion funnel.
                </p>
              </SectionCard>
            </div>

            <div className="mt-4">
              <SectionCard title="Recent event activity">
                {visibleEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No recorded events.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {visibleEvents.slice(0, 20).map((event) => (
                      <li
                        key={event.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">
                            {EVENT_LABELS[event.name] ?? event.name}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {formatDate(event.date)}
                            {" · "}
                            User: {event.user.slice(0, 8) || "—"}
                          </p>
                        </div>

                        <StatusBadge
                          tone={event.demo ? "warning" : "success"}
                        >
                          {event.demo ? "Seeded" : "Recorded"}
                        </StatusBadge>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
            </div>
          </section>
        </>
      )}
    </>
  );
}