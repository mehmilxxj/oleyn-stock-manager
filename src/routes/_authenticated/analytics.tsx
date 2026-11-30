import { createFileRoute } from "@tanstack/react-router";
import { Percent, Receipt, TrendingUp, Wallet } from "lucide-react";

import { BarChart, ProgressRow } from "@/components/app/bar-chart";
import { PageHeader } from "@/components/app/page-header";
import { SectionCard } from "@/components/app/section-card";
import { StatCard } from "@/components/app/stat-card";
import { duesAgeing, invoices, monthly, productById, products, topProducts, type Category } from "@/data/mock";
import { useI18n } from "@/lib/i18n";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => pageHead("Analytics", "Sales, profit and customer dues trends."),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { t, money, compactMoney, num, pick } = useI18n();

  const current = monthly.at(-1);
  const previous = monthly.at(-2);
  const sales = current?.sales ?? 0;
  const profit = sales - (current?.purchases ?? 0);
  const margin = sales ? Math.round((profit / sales) * 100) : 0;
  const growth = previous?.sales ? Math.round(((sales - previous.sales) / previous.sales) * 100) : 0;
  const avgInvoice = Math.round(invoices.reduce((sum, i) => sum + i.total, 0) / invoices.length);

  const topMax = Math.max(1, ...topProducts.map((p) => p.revenue));
  const duesTotal = duesAgeing.days0 + duesAgeing.days30 + duesAgeing.days60;

  const byCategory = new Map<Category, number>();
  for (const product of products) {
    byCategory.set(product.category, (byCategory.get(product.category) ?? 0) + product.stock * product.cost);
  }
  const categories = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const categoryMax = Math.max(1, ...categories.map(([, value]) => value));

  return (
    <>
      <PageHeader title={t("analytics.title")} description={t("analytics.subtitle")} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard
          label={t("analytics.revenue")}
          value={money(sales)}
          hint={`${growth >= 0 ? "+" : "−"}${num(Math.abs(growth))}% ${t("analytics.vsLast")}`}
          icon={TrendingUp}
          tone="success"
        />
        <StatCard label={t("analytics.profit")} value={money(profit)} icon={Wallet} tone="info" />
        <StatCard label={t("analytics.margin")} value={`${num(margin)}%`} icon={Percent} tone="info" />
        <StatCard label={t("analytics.avgInvoice")} value={money(avgInvoice)} icon={Receipt} tone="neutral" />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <SectionCard title={t("analytics.salesVsPurchases")} className="lg:col-span-2">
          <BarChart
            data={monthly.map((m) => ({ label: pick(m.month, m.monthBn), values: [m.sales, m.purchases] }))}
            series={[
              { label: t("analytics.sales"), className: "bg-primary" },
              { label: t("analytics.purchases"), className: "bg-chart-3/60" },
            ]}
            formatValue={compactMoney}
          />
        </SectionCard>

        <SectionCard title={t("analytics.duesAgeing")}>
          <div className="space-y-4">
            <ProgressRow
              label={t("analytics.days0")}
              value={money(duesAgeing.days0)}
              percent={(duesAgeing.days0 / duesTotal) * 100}
              barClassName="bg-success"
            />
            <ProgressRow
              label={t("analytics.days30")}
              value={money(duesAgeing.days30)}
              percent={(duesAgeing.days30 / duesTotal) * 100}
              barClassName="bg-warning"
            />
            <ProgressRow
              label={t("analytics.days60")}
              value={money(duesAgeing.days60)}
              percent={(duesAgeing.days60 / duesTotal) * 100}
              barClassName="bg-destructive"
            />
            <div className="flex items-baseline justify-between border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">{t("dash.totalDues")}</span>
              <span className="text-lg font-bold text-foreground tabular-nums">{money(duesTotal)}</span>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SectionCard
          title={t("analytics.topProducts")}
          action={<span className="text-sm text-muted-foreground">{t("analytics.thisMonth")}</span>}
        >
          <div className="space-y-4">
            {topProducts.map((item) => {
              const product = productById(item.productId);
              return (
                <ProgressRow
                  key={item.productId}
                  label={product ? pick(product.name, product.nameBn) : item.productId}
                  value={money(item.revenue)}
                  percent={(item.revenue / topMax) * 100}
                />
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title={t("analytics.categoryShare")}>
          <div className="space-y-4">
            {categories.map(([category, value]) => (
              <ProgressRow
                key={category}
                label={t(`cat.${category}`)}
                value={money(value)}
                percent={(value / categoryMax) * 100}
                barClassName="bg-chart-3"
              />
            ))}
          </div>
        </SectionCard>
      </div>
    </>
  );
}
