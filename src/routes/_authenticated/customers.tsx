import { createFileRoute } from "@tanstack/react-router";
import { CircleCheck, HandCoins, Phone, Plus, Users, Wallet } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/customers")({
  validateSearch: validateListSearch,
  head: () => pageHead("Customers & Dues", "Customer balances and payment collection."),
  component: CustomersPage,
});

type Customer = {
  id: string;
  name: string;
  phone: string;
  address: string;
  due: number;
  totalSales: number;
  totalPaid: number;
  lastPayment: string;
};

type Invoice = {
  id: string;
  customerId: string;
  number: string;
  due: number;
};

type Payment = {
  id: string;
  invoiceId: string;
  amount: number;
  method: string;
  date: string;
};

const TONE = {
  clear: "success",
  due: "warning",
} as const;

function CustomersPage() {
  const { t, money, num, date } = useI18n();
  const { businessId } = useRole();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showHistory, setShowHistory] = useState(false);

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
      const [cust, inv, pay] = await Promise.all([
        supabase
          .from("customer_balances")
          .select("*")
          .eq("business_id", businessId),

        supabase
          .from("invoice_balances")
          .select("*")
          .eq("business_id", businessId)
          .order("created_at", { ascending: true }),

        supabase
          .from("payments")
          .select("id, invoice_id, amount, payment_method, created_at")
          .eq("business_id", businessId)
          .order("created_at", { ascending: false }),
      ]);

      for (const result of [cust, inv, pay]) {
        if (result.error) {
          throw new Error(result.error.message);
        }
      }

      const invoiceRows: Invoice[] = (inv.data ?? [])
        .filter((i) => i.invoice_id)
        .map((i) => ({
          id: i.invoice_id!,
          customerId: i.customer_id ?? "",
          number: i.invoice_number ?? i.invoice_id!,
          due: Number(i.outstanding_amount ?? 0),
        }));

      const invoiceMap = new Map(
        invoiceRows.map((i) => [i.id, i.customerId])
      );

      const latestPayment = new Map<string, string>();

      for (const p of pay.data ?? []) {
        const customerId = invoiceMap.get(p.invoice_id);

        if (customerId && !latestPayment.has(customerId)) {
          latestPayment.set(customerId, p.created_at);
        }
      }

      setInvoices(invoiceRows);

      setPayments(
        (pay.data ?? []).map((p) => ({
          id: p.id,
          invoiceId: p.invoice_id,
          amount: Number(p.amount),
          method: p.payment_method,
          date: p.created_at,
        }))
      );

      setCustomers(
        (cust.data ?? [])
          .filter((c) => c.customer_id)
          .map((c) => ({
            id: c.customer_id!,
            name: c.name ?? "",
            phone: c.phone ?? "",
            address: c.address ?? "",
            due: Number(c.total_due ?? 0),
            totalSales: Number(c.total_sales ?? 0),
            totalPaid: Number(c.total_paid ?? 0),
            lastPayment: latestPayment.get(c.customer_id!) ?? "",
          }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function createCustomer(values: Record<string, string>) {
    const name = (values.name ?? "").trim();

    if (!name) {
      throw new Error("Customer name is required.");
    }

    const { error } = await supabase.rpc("create_customer", {
      p_name: name,
      p_phone: (values.phone ?? "").trim(),
      p_address: (values.address ?? "").trim(),
    });

    if (error) throw new Error(error.message);

    await loadData();
  }

  async function recordPayment(
    customer: Customer,
    values: Record<string, string>
  ) {
    const invoice = invoices.find(
      (i) =>
        i.id === values.invoice &&
        i.customerId === customer.id
    );

    const amount = Number(values.amount);

    if (!invoice) {
      throw new Error("Select an outstanding invoice.");
    }

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001
    ) {
      throw new Error("Enter a positive payment with at most two decimal places.");
    }

    if (amount > invoice.due) {
      throw new Error("Payment exceeds outstanding invoice balance.");
    }

    const signature = JSON.stringify({
      customer: customer.id,
      invoice: invoice.id,
      amount,
      method: "cash",
    });

    if (pending.current?.signature !== signature) {
      pending.current = {
        signature,
        key: crypto.randomUUID(),
      };
    }

    const { error } = await supabase.rpc("record_payment", {
      p_invoice_id: invoice.id,
      p_amount: amount,
      p_payment_method: "cash",
      p_idempotency_key: pending.current.key,
    });

    if (error) throw new Error(error.message);

    pending.current = null;
    await loadData();
  }

  const statusOf = (c: Customer) =>
    c.due > 0 ? "due" : "clear";

  const count = (status: string) =>
    customers.filter((c) => statusOf(c) === status).length;

  const rows = customers
    .filter(
      (c) =>
        (filter === "all" || statusOf(c) === filter) &&
        matches(q, c.name, c.phone, c.address)
    )
    .sort((a, b) => b.due - a.due);

  const totalDues = customers.reduce(
    (sum, c) => sum + c.due,
    0
  );

  const badge = (c: Customer) => {
    const s = statusOf(c);

    return (
      <StatusBadge tone={TONE[s]}>
        {t(`cust.${s}`)}
      </StatusBadge>
    );
  };

  const receive = (c: Customer, full: boolean) => {
    const outstanding = invoices.filter(
      (i) => i.customerId === c.id && i.due > 0
    );

    return (
      <QuickFormDialog
        trigger={
          <Button
            variant="outline"
            size={full ? "touch" : "default"}
            className={full ? "w-full" : undefined}
            disabled={outstanding.length === 0}
          >
            <HandCoins /> {t("customers.receive")}
          </Button>
        }
        title={`${t("customers.receive")} — ${c.name}`}
        description={`Current customer due: ${money(c.due)}. Select an invoice to receive payment.`}
        onSubmit={(values) => recordPayment(c, values)}
        fields={[
          {
            name: "invoice",
            label: "Outstanding invoice",
            type: "select",
            wide: true,
            required: true,
            options: outstanding.map((i) => ({
              value: i.id,
              label: `${i.number} — Due: ${money(i.due)}`,
            })),
          },
          {
            name: "amount",
            label: `${t("common.amount")} (৳)`,
            type: "number",
            min: 0.01,
            required: true,
            placeholder: "0",
          },
          {
            name: "method",
            label: t("customers.method"),
            type: "select",
            wide: true,
            options: [
              { value: "cash", label: t("customers.cash") },
            ],
          },
        ]}
      />
    );
  };

  const columns: Column<Customer>[] = [
    {
      id: "name",
      header: t("customers.shop"),
      cell: (c) => (
        <div>
          <p className="font-semibold text-foreground">
            {c.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {c.address || "—"}
          </p>
        </div>
      ),
    },
    {
      id: "phone",
      header: t("common.phone"),
      cell: (c) => c.phone || "—",
    },
    {
      id: "last",
      header: t("customers.lastPayment"),
      cell: (c) =>
        c.lastPayment
          ? date(c.lastPayment.slice(0, 10))
          : "—",
    },
    {
      id: "sales",
      header: "Total sales",
      align: "right",
      cell: (c) => money(c.totalSales),
    },
    {
      id: "due",
      header: t("customers.currentDue"),
      align: "right",
      cell: (c) => (
        <span className={c.due > 0 ? "font-semibold text-destructive" : "text-muted-foreground"}>
          {money(c.due)}
        </span>
      ),
    },
    {
      id: "status",
      header: t("common.status"),
      cell: badge,
    },
    {
      id: "action",
      header: "",
      align: "right",
      cell: (c) => receive(c, false),
    },
  ];

  const paymentColumns: Column<Payment>[] = [
    {
      id: "date",
      header: t("common.date"),
      cell: (p) => date(p.date.slice(0, 10)),
    },
    {
      id: "invoice",
      header: "Invoice",
      cell: (p) =>
        invoices.find((i) => i.id === p.invoiceId)?.number ?? "—",
    },
    {
      id: "customer",
      header: t("common.customer"),
      cell: (p) => {
        const invoice = invoices.find((i) => i.id === p.invoiceId);

        return customers.find((c) => c.id === invoice?.customerId)?.name ?? "—";
      },
    },
    {
      id: "amount",
      header: t("common.amount"),
      align: "right",
      cell: (p) => money(p.amount),
    },
    {
      id: "method",
      header: t("customers.method"),
      cell: (p) => p.method,
    },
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
            description="Add a customer to your digital khata."
            onSubmit={createCustomer}
            fields={[
              {
                name: "name",
                label: t("customers.shop"),
                wide: true,
                required: true,
              },
              {
                name: "phone",
                label: t("common.phone"),
                type: "tel",
                placeholder: "01XXXXXXXXX",
              },
              {
                name: "address",
                label: "Address",
                wide: true,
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
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            label={t("dash.totalDues")}
            value={money(totalDues)}
            icon={Wallet}
            tone="warning"
          />
        </div>

        <StatCard
          label={t("customers.withDues")}
          value={`${num(count("due"))} / ${num(customers.length)}`}
          icon={Users}
          tone="info"
        />

        <StatCard
          label={t("customers.noDues")}
          value={num(count("clear"))}
          icon={CircleCheck}
          tone="success"
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Button
          variant={showHistory ? "outline" : "default"}
          onClick={() => setShowHistory(false)}
        >
          Customers
        </Button>

        <Button
          variant={showHistory ? "default" : "outline"}
          onClick={() => setShowHistory(true)}
        >
          <HandCoins /> Payment history
        </Button>
      </div>

      {loading ? (
        <p className="py-10 text-center text-muted-foreground">
          Loading customers...
        </p>
      ) : showHistory ? (
        <DataTable
          rows={payments}
          columns={paymentColumns}
          rowKey={(p) => p.id}
          renderCard={(p) => (
            <div className="space-y-2">
              <p className="font-semibold">
                {money(p.amount)}
              </p>

              <CardLine label="Invoice">
                {invoices.find((i) => i.id === p.invoiceId)?.number ?? "—"}
              </CardLine>

              <CardLine label={t("common.date")}>
                {date(p.date.slice(0, 10))}
              </CardLine>

              <CardLine label={t("customers.method")}>
                {p.method}
              </CardLine>
            </div>
          )}
        />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              initialValue={q}
              placeholder={t("customers.searchPlaceholder")}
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
                  count: customers.length,
                },
                {
                  value: "due",
                  label: t("cust.due"),
                  count: count("due"),
                },
                {
                  value: "clear",
                  label: t("cust.clear"),
                  count: count("clear"),
                },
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
                    <p className="truncate text-base font-semibold">
                      {c.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {c.address || "—"}
                    </p>
                  </div>

                  {badge(c)}
                </div>

                <CardLine label={t("customers.currentDue")}>
                  <span className="text-base font-bold">
                    {money(c.due)}
                  </span>
                </CardLine>

                <CardLine label="Total sales">
                  {money(c.totalSales)}
                </CardLine>

                <CardLine label={t("common.paid")}>
                  {money(c.totalPaid)}
                </CardLine>

                <CardLine label={t("customers.lastPayment")}>
                  {c.lastPayment
                    ? date(c.lastPayment.slice(0, 10))
                    : "—"}
                </CardLine>

                <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 pt-1">
                  {c.phone && (
                    <Button
                      asChild
                      variant="outline"
                      size="touch"
                      className="px-4"
                    >
                      <a href={`tel:${c.phone.replace(/-/g, "")}`}>
                        <Phone />
                      </a>
                    </Button>
                  )}

                  {receive(c, true)}
                </div>
              </div>
            )}
          />
        </>
      )}
    </>
  );
}