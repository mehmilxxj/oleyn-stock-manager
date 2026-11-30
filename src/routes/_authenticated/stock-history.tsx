import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { CardLine, DataTable, type Column } from "@/components/app/data-table";
import { FilterChips } from "@/components/app/filter-chips";
import { PageHeader } from "@/components/app/page-header";
import { QuickFormDialog } from "@/components/app/quick-form";
import { SearchInput } from "@/components/app/search-input";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { matches, validateListSearch, type ListSearch } from "@/lib/list-search";
import { useRole } from "@/lib/role";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/stock-history")({
  validateSearch: validateListSearch,
  head: () => pageHead("Stock History", "Traceable inventory movements and adjustments."),
  component: StockHistoryPage,
});

type Movement = {
  id: string;
  productId: string;
  product: string;
  unit: string;
  type: "in" | "out" | "adjust";
  movementType: string;
  qty: number;
  balance: number;
  reason: string;
  reference: string;
  by: string;
  date: string;
};

type Product = {
  id: string;
  name: string;
  unit: string;
  stock: number;
};

const TONE = {
  in: "success",
  out: "info",
  adjust: "warning",
} as const;

const ICON = {
  in: ArrowDownLeft,
  out: ArrowUpRight,
  adjust: SlidersHorizontal,
} as const;

function StockHistoryPage() {
  const { t, num } = useI18n();
  const { role, businessId } = useRole();

  const [movements, setMovements] = useState<Movement[]>([]);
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
      const [prod, profiles] = await Promise.all([
        supabase
          .from("product_stock")
          .select("product_id, name, unit, current_stock")
          .eq("business_id", businessId),

        supabase
          .from("profiles")
          .select("id, full_name, role")
          .eq("business_id", businessId),
      ]);

      if (prod.error) throw new Error(prod.error.message);

      const productRows: Product[] = (prod.data ?? [])
        .filter((p) => p.product_id)
        .map((p) => ({
          id: p.product_id!,
          name: p.name ?? "",
          unit: p.unit ?? "",
          stock: Number(p.current_stock ?? 0),
        }));

      const productMap = new Map(
        productRows.map((p) => [p.id, p])
      );

      const profileMap = new Map(
        (profiles.data ?? []).map((p) => [
          p.id,
          p.full_name || p.role,
        ])
      );

      const balances = new Map<string, number>();
      const history: Movement[] = [];

      let offset = 0;
      const pageSize = 500;

      while (true) {
        const { data, error } = await supabase
          .from("stock_movements")
          .select("*")
          .eq("business_id", businessId)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(offset, offset + pageSize - 1);

        if (error) throw new Error(error.message);

        for (const m of data ?? []) {
          const product = productMap.get(m.product_id);
          const qty = Number(m.quantity_delta);
          const balance =
            (balances.get(m.product_id) ?? 0) + qty;

          balances.set(m.product_id, balance);

          const type =
            m.movement_type === "purchase" ||
            m.movement_type === "opening_stock"
              ? "in"
              : m.movement_type === "sale"
                ? "out"
                : "adjust";

          history.push({
            id: m.id,
            productId: m.product_id,
            product: product?.name ?? m.product_id,
            unit: product?.unit ?? "",
            type,
            movementType: m.movement_type,
            qty,
            balance,
            reason: m.reason ?? "",
            reference: m.reference_id ?? "",
            by: profileMap.get(m.created_by) ?? m.created_by,
            date: m.created_at,
          });
        }

        if (!data || data.length < pageSize) break;

        offset += pageSize;
      }

      setProducts(productRows);
      setMovements(history.reverse());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load stock history."
      );
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function adjustStock(values: Record<string, string>) {
    if (role !== "owner") {
      throw new Error("Only owners can adjust stock.");
    }

    const quantity = Number(values.qty);
    const reason = (values.reason ?? "").trim();

    if (!values.product) {
      throw new Error("Select a product.");
    }

    if (!Number.isFinite(quantity) || quantity === 0) {
      throw new Error("Enter a non-zero quantity change.");
    }

    if (!reason) {
      throw new Error("An adjustment reason is required.");
    }

    const signature = JSON.stringify({
      product: values.product,
      quantity,
      reason,
    });

    if (pending.current?.signature !== signature) {
      pending.current = {
        signature,
        key: crypto.randomUUID(),
      };
    }

    const { error } = await supabase.rpc("adjust_stock", {
      p_product_id: values.product,
      p_quantity_delta: quantity,
      p_reason: reason,
      p_idempotency_key: pending.current.key,
    });

    if (error) throw new Error(error.message);

    pending.current = null;
    await loadData();
  }

  const formatDate = (value: string) =>
    new Date(value).toLocaleString("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  const change = (m: Movement) => (
    <span
      className={cn(
        "font-semibold tabular-nums",
        m.qty > 0 ? "text-success" : "text-foreground"
      )}
    >
      {m.qty > 0 ? "+" : "−"}
      {num(Math.abs(m.qty))} {m.unit}
    </span>
  );

  const badge = (m: Movement) => {
    const Icon = ICON[m.type];

    return (
      <StatusBadge tone={TONE[m.type]}>
        <Icon className="size-3.5" aria-hidden="true" />
        {m.movementType === "opening_stock"
          ? "Opening stock"
          : m.movementType === "purchase"
            ? "Purchase"
            : m.movementType === "sale"
              ? "Sale"
              : "Adjustment"}
      </StatusBadge>
    );
  };

  const count = (type: string) =>
    movements.filter((m) => m.type === type).length;

  const rows = movements.filter(
    (m) =>
      (filter === "all" || m.type === filter) &&
      matches(
        q,
        m.product,
        m.reason,
        m.reference,
        m.by
      )
  );

  const columns: Column<Movement>[] = [
    {
      id: "date",
      header: "Date & time",
      cell: (m) => (
        <span className="whitespace-nowrap text-xs">
          {formatDate(m.date)}
        </span>
      ),
    },
    {
      id: "product",
      header: t("common.product"),
      cell: (m) => (
        <span className="font-semibold">
          {m.product}
        </span>
      ),
    },
    {
      id: "type",
      header: t("history.type"),
      cell: badge,
    },
    {
      id: "change",
      header: t("history.change"),
      align: "right",
      cell: change,
    },
    {
      id: "balance",
      header: t("history.balance"),
      align: "right",
      cell: (m) => num(m.balance),
    },
    {
      id: "reason",
      header: t("history.reason"),
      cell: (m) => m.reason || "—",
    },
    {
      id: "ref",
      header: t("history.reference"),
      cell: (m) => (
        <span
          title={m.reference}
          className="text-xs"
        >
          {m.reference
            ? m.reference.slice(0, 8)
            : "—"}
        </span>
      ),
    },
    {
      id: "by",
      header: t("history.by"),
      cell: (m) => (
        <span className="break-all text-xs">
          {m.by || "—"}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("history.title")}
        description="Trace every stock change, including who, when, why and quantity."
        actions={
          role === "owner" ? (
            <QuickFormDialog
              trigger={
                <Button
                  variant="outline"
                  size="touch"
                  className="w-full sm:w-auto"
                  disabled={!products.length}
                >
                  <SlidersHorizontal />
                  {t("history.adjust")}
                </Button>
              }
              title={t("history.adjust")}
              description="Enter a positive quantity to add stock or a negative quantity to remove stock."
              onSubmit={adjustStock}
              fields={[
                {
                  name: "product",
                  label: t("common.product"),
                  type: "select",
                  wide: true,
                  required: true,
                  options: products.map((p) => ({
                    value: p.id,
                    label: `${p.name} — Stock: ${p.stock}`,
                  })),
                },
                {
                  name: "qty",
                  label: "Quantity change (+/−)",
                  type: "number",
                  placeholder: "-5",
                  required: true,
                  wide: true,
                },
                {
                  name: "reason",
                  label: t("history.reason"),
                  placeholder: "Damaged goods",
                  required: true,
                  wide: true,
                },
              ]}
            />
          ) : undefined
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

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          initialValue={q}
          placeholder={t("history.searchPlaceholder")}
          onChange={(value) =>
            setSearch({ q: value || undefined })
          }
        />

        <FilterChips
          label={t("history.type")}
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
              count: movements.length,
            },
            {
              value: "in",
              label: t("move.in"),
              count: count("in"),
            },
            {
              value: "out",
              label: t("move.out"),
              count: count("out"),
            },
            {
              value: "adjust",
              label: t("move.adjust"),
              count: count("adjust"),
            },
          ]}
        />
      </div>

      {loading ? (
        <p className="py-10 text-center text-muted-foreground">
          Loading stock history...
        </p>
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(m) => m.id}
          renderCard={(m) => (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold">
                    {m.product}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(m.date)}
                  </p>
                </div>
                {badge(m)}
              </div>

              <CardLine label={t("history.change")}>
                {change(m)}
              </CardLine>

              <CardLine label={t("history.balance")}>
                {num(m.balance)} {m.unit}
              </CardLine>

              <CardLine label={t("history.reason")}>
                {m.reason || "—"}
              </CardLine>

              <CardLine label={t("history.by")}>
                <span className="break-all text-xs">
                  {m.by || "—"}
                </span>
              </CardLine>

              <CardLine label={t("history.reference")}>
                {m.reference
                  ? m.reference.slice(0, 8)
                  : "—"}
              </CardLine>
            </div>
          )}
        />
      )}
    </>
  );
}