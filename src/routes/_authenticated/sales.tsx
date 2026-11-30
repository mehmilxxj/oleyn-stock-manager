import { createFileRoute } from "@tanstack/react-router";
import { CircleDollarSign, HandCoins, Plus, Receipt } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { CardLine, DataTable, type Column } from "@/components/app/data-table";
import { FilterChips } from "@/components/app/filter-chips";
import { PageHeader } from "@/components/app/page-header";
import { QuickFormDialog } from "@/components/app/quick-form";
import { SearchInput } from "@/components/app/search-input";
import { StatCard } from "@/components/app/stat-card";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { matches, validateListSearch, type ListSearch } from "@/lib/list-search";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/sales")({
  validateSearch: validateListSearch,
  head: () => pageHead("Sales Invoices", "Sales invoices with paid and due amounts."),
  component: SalesPage,
});

type Invoice = {
  id: string;
  no: string;
  customer: string;
  date: string;
  items: number;
  total: number;
  paid: number;
  due: number;
};

type Customer = {
  id: string;
  name: string;
};

type Product = {
  id: string;
  name: string;
  stock: number;
  price: number;
};

const PAY_TONE = {
  paid: "success",
  partial: "warning",
  due: "danger",
} as const;

function SalesPage() {
  const { t, money, num, date } = useI18n();
  const { businessId } = useRole();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const pending = useRef<{
    signature: string;
    key: string;
  } | null>(null);

  const { q = "", filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();

  const setSearch = (patch: ListSearch) =>
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, ...patch }),
      replace: true,
    });

  const loadData = useCallback(async () => {
    if (!businessId) return;

    setLoading(true);
    setError("");

    try {
      const [inv, cust, prod, items] = await Promise.all([
        supabase
          .from("invoice_balances")
          .select("*")
          .eq("business_id", businessId)
          .order("created_at", { ascending: false }),

        supabase
          .from("customers")
          .select("id, name")
          .eq("business_id", businessId)
          .order("name"),

        supabase
          .from("product_stock")
          .select("*")
          .eq("business_id", businessId)
          .order("name"),

        supabase
          .from("sales_invoice_items")
          .select("invoice_id")
          .eq("business_id", businessId),
      ]);

      for (const result of [inv, cust, prod, items]) {
        if (result.error) {
          throw new Error(result.error.message);
        }
      }

      const customerMap = new Map(
        (cust.data ?? []).map((c) => [c.id, c.name])
      );

      const itemCounts = new Map<string, number>();

      for (const item of items.data ?? []) {
        itemCounts.set(
          item.invoice_id,
          (itemCounts.get(item.invoice_id) ?? 0) + 1
        );
      }

      setCustomers(cust.data ?? []);

      setProducts(
        (prod.data ?? [])
          .filter((p) => p.product_id)
          .map((p) => ({
            id: p.product_id!,
            name: p.name ?? "",
            stock: Number(p.current_stock ?? 0),
            price: Number(p.selling_price ?? 0),
          }))
      );

      setInvoices(
        (inv.data ?? [])
          .filter((i) => i.invoice_id)
          .map((i) => ({
            id: i.invoice_id!,
            no: i.invoice_number ?? "",
            customer: customerMap.get(i.customer_id ?? "") ?? "Walk-in customer",
            date: i.created_at ?? "",
            items: itemCounts.get(i.invoice_id!) ?? 0,
            total: Number(i.total_amount ?? 0),
            paid: Number(i.paid_amount ?? 0),
            due: Number(i.outstanding_amount ?? 0),
          }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load invoices."
      );
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function createInvoice(values: Record<string, string>) {
    const quantity = Number(values.qty);
    const price = Number(values.price);
    const received = Number(values.received || 0);

    if (!values.customer || !values.product) {
      throw new Error("Select a customer and product.");
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error("Quantity must be greater than zero.");
    }

    if (!Number.isFinite(price) || price <= 0) {
      throw new Error("Enter a valid selling price.");
    }

    const total = Math.round(quantity * price * 100) / 100;

    if (
      !Number.isFinite(received) ||
      received < 0 ||
      received > total
    ) {
      throw new Error("Payment must be between zero and the invoice total.");
    }

    const signature = JSON.stringify(values);

    if (pending.current?.signature !== signature) {
      pending.current = {
        signature,
        key: crypto.randomUUID(),
      };
    }

    const { error } = await supabase.rpc(
      "create_sales_invoice",
      {
        p_customer_id: values.customer,
        p_items: [
          {
            product_id: values.product,
            quantity,
            unit_price: price,
          },
        ],
        p_initial_payment: received,
        p_idempotency_key: pending.current.key,
        p_payment_method: values.method || "cash",
      }
    );

    if (error) throw new Error(error.message);

    pending.current = null;
    await loadData();
  }

  const statusOf = (i: Invoice) =>
    i.due <= 0
      ? "paid"
      : i.paid > 0
        ? "partial"
        : "due";

  const count = (status: string) =>
    invoices.filter((i) => statusOf(i) === status).length;

  const rows = invoices.filter(
    (i) =>
      (filter === "all" || statusOf(i) === filter) &&
      matches(q, i.no, i.customer)
  );

  const total = invoices.reduce(
    (sum, i) => sum + i.total, 0
  );

  const collected = invoices.reduce(
    (sum, i) => sum + i.paid, 0
  );

  const outstanding = invoices.reduce(
    (sum, i) => sum + i.due, 0
  );

  const badge = (i: Invoice) => {
    const s = statusOf(i);

    return (
      <StatusBadge tone={PAY_TONE[s]}>
        {t(`pay.${s}`)}
      </StatusBadge>
    );
  };

  const columns: Column<Invoice>[] = [
    {
      id: "no",
      header: t("sales.number"),
      cell: (i) => (
        <span title={i.no} className="font-semibold">
          {i.no.slice(0, 12)}
        </span>
      ),
    },
    {
      id: "date",
      header: t("common.date"),
      cell: (i) => date(i.date.slice(0, 10)),
    },
    {
      id: "customer",
      header: t("common.customer"),
      cell: (i) => i.customer,
    },
    {
      id: "items",
      header: t("common.items"),
      align: "right",
      cell: (i) => num(i.items),
    },
    {
      id: "total",
      header: t("common.total"),
      align: "right",
      cell: (i) => (
        <span className="font-semibold">
          {money(i.total)}
        </span>
      ),
    },
    {
      id: "paid",
      header: t("common.paid"),
      align: "right",
      cell: (i) => money(i.paid),
    },
    {
      id: "due",
      header: t("common.due"),
      align: "right",
      cell: (i) => (
        <span className={i.due > 0 ? "font-semibold text-destructive" : "text-muted-foreground"}>
          {money(i.due)}
        </span>
      ),
    },
    {
      id: "status",
      header: t("common.status"),
      cell: badge,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("sales.title")}
        description={t("sales.subtitle")}
        actions={
          <QuickFormDialog
            trigger={
              <Button
                size="touch"
                disabled={!customers.length || !products.length}
              >
                <Plus /> {t("sales.add")}
              </Button>
            }
            title={t("sales.add")}
            description="Create a sale and automatically deduct stock."
            onSubmit={createInvoice}
            fields={[
              {
                name: "customer",
                label: t("common.customer"),
                type: "select",
                wide: true,
                required: true,
                options: customers.map((c) => ({
                  value: c.id,
                  label: c.name,
                })),
              },
              {
                name: "product",
                label: t("common.product"),
                type: "select",
                wide: true,
                required: true,
                options: products.map((p) => ({
                  value: p.id,
                  label: `${p.name} — Stock: ${p.stock} — ${money(p.price)}`,
                })),
              },
              {
                name: "qty",
                label: t("common.quantity"),
                type: "number",
                min: 0.001,
                required: true,
              },
              {
                name: "price",
                label: `${t("sales.unitPrice")} (৳)`,
                type: "number",
                min: 0.01,
                required: true,
              },
              {
                name: "received",
                label: `${t("sales.receivedNow")} (৳)`,
                type: "number",
                min: 0,
                defaultValue: "0",
              },
              {
                name: "method",
                label: "Payment method",
                type: "select",
                options: [
                  { value: "cash", label: "Cash" },
                ],
              },
            ]}
          />
        }
      />

      {error && (
        <div className="mb-4 rounded-lg border p-4">
          <p role="alert" className="text-destructive">
            {error}
          </p>
          <Button
            variant="outline"
            className="mt-2"
            onClick={() => void loadData()}
          >
            Retry
          </Button>
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <StatCard
          label="Total sales"
          value={money(total)}
          icon={Receipt}
          tone="info"
        />
        <StatCard
          label={t("sales.collected")}
          value={money(collected)}
          icon={HandCoins}
          tone="success"
        />
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            label={t("sales.outstanding")}
            value={money(outstanding)}
            icon={CircleDollarSign}
            tone="warning"
          />
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          initialValue={q}
          placeholder={t("sales.searchPlaceholder")}
          onChange={(value) =>
            setSearch({ q: value || undefined })
          }
        />

        <FilterChips
          label={t("common.status")}
          value={filter}
          onChange={(value) =>
            setSearch({
              filter: value === "all" ? undefined : value,
            })
          }
          options={[
            {
              value: "all",
              label: t("common.all"),
              count: invoices.length,
            },
            {
              value: "paid",
              label: t("pay.paid"),
              count: count("paid"),
            },
            {
              value: "partial",
              label: t("pay.partial"),
              count: count("partial"),
            },
            {
              value: "due",
              label: t("pay.due"),
              count: count("due"),
            },
          ]}
        />
      </div>

      {loading ? (
        <p className="py-10 text-center text-muted-foreground">
          Loading invoices...
        </p>
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(i) => i.id}
          renderCard={(i) => (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {i.customer}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {i.no.slice(0, 12)} · {date(i.date.slice(0, 10))}
                  </p>
                </div>
                {badge(i)}
              </div>

              <CardLine label={t("common.total")}>
                {money(i.total)}
              </CardLine>

              <CardLine label={t("common.paid")}>
                {money(i.paid)}
              </CardLine>

              <CardLine label={t("common.due")}>
                <span className={i.due > 0 ? "text-destructive" : undefined}>
                  {money(i.due)}
                </span>
              </CardLine>
            </div>
          )}
        />
      )}
    </>
  );
}