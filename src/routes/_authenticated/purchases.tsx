import { createFileRoute } from "@tanstack/react-router";
import { Plus, Truck, Package } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { CardLine, DataTable, type Column } from "@/components/app/data-table";
import { PageHeader } from "@/components/app/page-header";
import { QuickFormDialog } from "@/components/app/quick-form";
import { SearchInput } from "@/components/app/search-input";
import { StatCard } from "@/components/app/stat-card";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { matches, validateListSearch } from "@/lib/list-search";
import { pageHead } from "@/lib/seo";
import { MemoScanner } from "@/components/app/memo-scanner";

export const Route = createFileRoute("/_authenticated/purchases")({
  validateSearch: validateListSearch,
  head: () => pageHead("Purchases", "Goods bought from suppliers."),
  component: PurchasesPage,
});

type Purchase = {
  id: string;
  no: string;
  supplier: string;
  date: string;
  total: number;
  items: number;
  source: string;
};

type Option = {
  id: string;
  name: string;
};

function PurchasesPage() {
  const { t, money, num, date } = useI18n();
  const { businessId, role } = useRole();

  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [products, setProducts] = useState<Option[]>([]);
  const [suppliers, setSuppliers] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");

  const pending = useRef<{
    signature: string;
    key: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    if (!businessId || role !== "owner") return;

    setLoading(true);
    setError("");

    try {
      const [p, s, pr, items] = await Promise.all([
        supabase
          .from("purchases")
          .select("*")
          .eq("business_id", businessId)
          .order("created_at", { ascending: false }),

        supabase
          .from("suppliers")
          .select("id, name")
          .eq("business_id", businessId)
          .order("name"),

        supabase
          .from("products")
          .select("id, name")
          .eq("business_id", businessId)
          .eq("is_active", true)
          .order("name"),

        supabase
          .from("purchase_items")
          .select("purchase_id")
          .eq("business_id", businessId),
      ]);

      for (const result of [p, s, pr, items]) {
        if (result.error) {
          throw new Error(result.error.message);
        }
      }

      const supplierMap = new Map(
        (s.data ?? []).map((x) => [x.id, x.name])
      );

      const itemCounts = new Map<string, number>();

      for (const item of items.data ?? []) {
        itemCounts.set(
          item.purchase_id,
          (itemCounts.get(item.purchase_id) ?? 0) + 1
        );
      }

      setSuppliers(s.data ?? []);
      setProducts(pr.data ?? []);

      setPurchases(
        (p.data ?? []).map((x) => ({
          id: x.id,
          no: x.reference_number ?? x.id.slice(0, 8),
          supplier: supplierMap.get(x.supplier_id ?? "") ?? "Unknown supplier",
          date: x.created_at,
          total: Number(x.total_amount),
          items: itemCounts.get(x.id) ?? 0,
          source: x.source ?? "manual",
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load purchases."
      );
    } finally {
      setLoading(false);
    }
  }, [businessId, role]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function createSupplier(values: Record<string, string>) {
    if (!values.name) {
      throw new Error("Supplier name is required.");
    }

    const { error } = await supabase.rpc("create_supplier", {
      p_name: values.name,
      p_phone: values.phone || undefined,
    });

    if (error) throw new Error(error.message);

    await loadData();
  }

  async function createPurchase(values: Record<string, string>) {
    if (role !== "owner") {
      throw new Error("Only owners can record purchases.");
    }

    const quantity = Number(values.qty);
    const cost = Number(values.cost);

    if (!values.supplier || !values.product || !values.reference) {
      throw new Error("Complete all required fields.");
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error("Quantity must be greater than zero.");
    }

    if (!values.cost || !Number.isFinite(cost) || cost < 0) {
      throw new Error("Enter a valid unit cost.");
    }

    const signature = JSON.stringify(values);

    if (pending.current?.signature !== signature) {
      pending.current = {
        signature,
        key: crypto.randomUUID(),
      };
    }

    const { error } = await supabase.rpc("create_purchase", {
      p_supplier_id: values.supplier,
      p_reference_number: values.reference,
      p_items: [
        {
          product_id: values.product,
          quantity,
          unit_cost: cost,
        },
      ],
      p_idempotency_key: pending.current.key,
      p_source: "manual",
    });

    if (error) throw new Error(error.message);

    pending.current = null;
    await loadData();
  }

  const rows = purchases.filter((p) =>
    matches(q, p.no, p.supplier)
  );

  const total = purchases.reduce(
    (sum, p) => sum + p.total,
    0
  );

  const columns: Column<Purchase>[] = [
    {
      id: "no",
      header: t("purchases.number"),
      cell: (p) => p.no,
    },
    {
      id: "date",
      header: t("common.date"),
      cell: (p) => date(p.date.slice(0, 10)),
    },
    {
      id: "supplier",
      header: t("purchases.supplier"),
      cell: (p) => p.supplier,
    },
    {
      id: "items",
      header: t("common.items"),
      align: "right",
      cell: (p) => num(p.items),
    },
    {
      id: "total",
      header: t("common.total"),
      align: "right",
      cell: (p) => (
        <span className="font-semibold">
          {money(p.total)}
        </span>
      ),
    },
    {
      id: "source",
      header: "Source",
      cell: (p) =>
        p.source === "ai_memo" ? "AI memo" : "Manual",
    },
  ];

  return (
    <>
      <PageHeader
        title={t("purchases.title")}
        description="Record supplier purchases and automatically update stock."
        actions={
          <div className="flex flex-wrap gap-2">
            <QuickFormDialog
              trigger={
                <Button variant="outline" size="touch">
                  <Plus /> Add supplier
                </Button>
              }
              title="Add supplier"
              description="Create a supplier for purchases."
              onSubmit={createSupplier}
              fields={[
                {
                  name: "name",
                  label: "Supplier name",
                  required: true,
                  wide: true,
                },
                {
                  name: "phone",
                  label: "Phone",
                  type: "tel",
                  wide: true,
                },
              ]}
            />

            <QuickFormDialog
              trigger={
                <Button
                  size="touch"
                  disabled={!suppliers.length || !products.length}
                >
                  <Plus /> {t("purchases.add")}
                </Button>
              }
              title={t("purchases.add")}
              description="Record incoming stock from a supplier."
              onSubmit={createPurchase}
              fields={[
                {
                  name: "supplier",
                  label: t("purchases.supplier"),
                  type: "select",
                  wide: true,
                  required: true,
                  options: suppliers.map((s) => ({
                    value: s.id,
                    label: s.name,
                  })),
                },
                {
                  name: "reference",
                  label: "Memo / reference number",
                  required: true,
                  wide: true,
                },
                {
                  name: "product",
                  label: t("common.product"),
                  type: "select",
                  wide: true,
                  required: true,
                  options: products.map((p) => ({
                    value: p.id,
                    label: p.name,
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
                  name: "cost",
                  label: `${t("purchases.unitCost")} (৳)`,
                  type: "number",
                  min: 0,
                  required: true,
                },
              ]}
            />
          </div>
        }
      />

{role === "owner" && (
  <MemoScanner
    products={products}
    suppliers={suppliers}
    onSaved={loadData}
  />
)}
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

      <div className="mb-5 grid grid-cols-2 gap-3">
        <StatCard
          label="Total purchases"
          value={money(total)}
          icon={Truck}
          tone="info"
        />
        <StatCard
          label="Purchase records"
          value={num(purchases.length)}
          icon={Package}
          tone="success"
        />
      </div>

      <div className="mb-4">
        <SearchInput
          initialValue={q}
          placeholder={t("purchases.searchPlaceholder")}
          onChange={setQ}
        />
      </div>

      {loading ? (
        <p className="py-10 text-center text-muted-foreground">
          Loading purchases...
        </p>
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(p) => p.id}
          renderCard={(p) => (
            <div className="space-y-2">
              <p className="font-semibold">
                {p.supplier}
              </p>
              <p className="text-xs text-muted-foreground">
                {p.no} · {date(p.date.slice(0, 10))}
              </p>
              <CardLine label={t("common.items")}>
                {num(p.items)}
              </CardLine>
              <CardLine label={t("common.total")}>
                {money(p.total)}
              </CardLine>
              <CardLine label="Source">
                {p.source === "ai_memo" ? "AI memo" : "Manual"}
              </CardLine>
            </div>
          )}
        />
      )}
    </>
  );
}