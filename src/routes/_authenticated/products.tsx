import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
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

export const Route = createFileRoute("/_authenticated/products")({
  validateSearch: validateListSearch,
  head: () => pageHead("Products", "Your product list with stock levels and prices."),
  component: ProductsPage,
});

type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  stock: number;
  cost: number | null;
  price: number;
  reorder: number;
};

const STOCK_TONE = {
  ok: "success",
  low: "warning",
  out: "danger",
} as const;

const CATEGORIES = [
  "rice", "oil", "flour", "sugar",
  "lentils", "spices", "beverages", "household",
] as const;

const UNITS = [
  "bag", "jar", "bottle", "pack", "case",
] as const;

function stockStatus(p: Product) {
  if (p.stock <= 0) return "out";
  if (p.stock <= p.reorder) return "low";
  return "ok";
}

function ProductsPage() {
  const { t, money, num } = useI18n();
  const { role, businessId } = useRole();
  const isOwner = role === "owner";

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { q = "", filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();

  const setSearch = (patch: ListSearch) =>
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, ...patch }),
      replace: true,
    });

  const loadProducts = useCallback(async () => {
    if (!businessId) return;

    setLoading(true);
    setError("");

    try {
      const { data: stockRows, error: stockError } =
        await supabase
          .from("product_stock")
          .select("*")
          .eq("business_id", businessId)
          .order("name");

      if (stockError) throw new Error(stockError.message);

      const { data: details, error: detailsError } =
        await supabase
          .from("products")
          .select("id, low_stock_threshold, is_active")
          .eq("business_id", businessId);

      if (detailsError) throw new Error(detailsError.message);

      const detailMap = new Map(
        (details ?? []).map((p) => [p.id, p])
      );

      const costMap = new Map<string, number>();

      if (isOwner) {
        const { data: costs, error: costError } =
          await supabase
            .from("product_costs")
            .select("product_id, purchase_cost")
            .eq("business_id", businessId);

        if (costError) throw new Error(costError.message);

        for (const cost of costs ?? []) {
          costMap.set(
            cost.product_id,
            Number(cost.purchase_cost)
          );
        }
      }

      const result: Product[] = (stockRows ?? [])
        .filter(
          (p) =>
            p.product_id &&
            detailMap.get(p.product_id)?.is_active !== false
        )
        .map((p) => ({
          id: p.product_id!,
          name: p.name ?? "",
          sku: p.sku ?? "",
          category: p.category ?? "",
          unit: p.unit ?? "",
          stock: Number(p.current_stock ?? 0),
          price: Number(p.selling_price ?? 0),
          cost: costMap.get(p.product_id!) ?? null,
          reorder: Number(
            detailMap.get(p.product_id!)?.low_stock_threshold ?? 0
          ),
        }));

      setProducts(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }, [businessId, isOwner]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  async function createProduct(values: Record<string, string>) {
    if (!isOwner) throw new Error("Only owners can add products.");

    if (!values.name || !values.sku) {
      throw new Error("Product name and SKU are required.");
    }

    const { error } = await supabase.rpc("create_product", {
      p_name: values.name,
      p_sku: values.sku,
      p_category: values.category,
      p_unit: values.unit,
      p_selling_price: Number(values.price || 0),
      p_purchase_cost: Number(values.cost || 0),
      p_opening_stock: Number(values.stock || 0),
      p_low_stock_threshold: Number(values.reorder || 0),
    });

    if (error) throw new Error(error.message);

    await loadProducts();
  }

  const count = (status: string) =>
    products.filter((p) => stockStatus(p) === status).length;

  const rows = products.filter(
    (p) =>
      (filter === "all" || stockStatus(p) === filter) &&
      matches(q, p.name, p.sku)
  );

  const status = (p: Product) => {
    const s = stockStatus(p);
    return (
      <StatusBadge tone={STOCK_TONE[s]}>
        {t(`stock.${s}`)}
      </StatusBadge>
    );
  };

  const stock = (p: Product) => `${num(p.stock)} ${p.unit}`;

  const columns: Column<Product>[] = [
    {
      id: "name",
      header: t("products.name"),
      cell: (p) => (
        <div>
          <p className="font-semibold text-foreground">
            {p.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {p.sku}
          </p>
        </div>
      ),
    },
    {
      id: "category",
      header: t("products.category"),
      cell: (p) => p.category,
    },
    {
      id: "stock",
      header: t("products.stock"),
      align: "right",
      cell: stock,
    },
    ...(isOwner
      ? [{
          id: "cost",
          header: t("products.cost"),
          align: "right",
          cell: (p) => p.cost === null ? "—" : money(p.cost),
        } satisfies Column<Product>]
      : []),
    {
      id: "price",
      header: t("products.price"),
      align: "right",
      cell: (p) => (
        <span className="font-semibold">{money(p.price)}</span>
      ),
    },
    {
      id: "status",
      header: t("common.status"),
      cell: status,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("products.title")}
        description={t("products.subtitle")}
        actions={
          isOwner ? (
            <QuickFormDialog
              trigger={
                <Button size="touch" className="w-full sm:w-auto">
                  <Plus /> {t("products.add")}
                </Button>
              }
              title={t("products.add")}
              description={t("products.addDescription")}
              onSubmit={createProduct}
              fields={[
                {
                  name: "name",
                  label: t("products.name"),
                  wide: true,
                  required: true,
                },
                {
                  name: "sku",
                  label: t("products.code"),
                  placeholder: "RIC-003",
                  required: true,
                },
                {
                  name: "category",
                  label: t("products.category"),
                  type: "select",
                  options: CATEGORIES.map((c) => ({
                    value: c,
                    label: t(`cat.${c}`),
                  })),
                },
                {
                  name: "unit",
                  label: t("products.unit"),
                  type: "select",
                  options: UNITS.map((u) => ({
                    value: u,
                    label: t(`unit.${u}`),
                  })),
                },
                {
                  name: "stock",
                  label: t("products.openingStock"),
                  type: "number",
                  defaultValue: "0",
                  min: 0,
                },
                {
                  name: "cost",
                  label: `${t("products.cost")} (৳)`,
                  type: "number",
                  required: true,
                  min: 0,
                },
                {
                  name: "price",
                  label: `${t("products.price")} (৳)`,
                  type: "number",
                  required: true,
                  min: 0,
                },
                {
                  name: "reorder",
                  label: t("products.reorder"),
                  type: "number",
                  defaultValue: "0",
                  min: 0,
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
            onClick={() => void loadProducts()}
          >
            Retry
          </Button>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          initialValue={q}
          placeholder={t("products.searchPlaceholder")}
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
              count: products.length,
            },
            {
              value: "ok",
              label: t("stock.ok"),
              count: count("ok"),
            },
            {
              value: "low",
              label: t("stock.low"),
              count: count("low"),
            },
            {
              value: "out",
              label: t("stock.out"),
              count: count("out"),
            },
          ]}
        />
      </div>

      {loading ? (
        <p className="py-10 text-center text-muted-foreground">
          Loading products...
        </p>
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(p) => p.id}
          renderCard={(p) => (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-foreground">
                    {p.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.sku} · {p.category}
                  </p>
                </div>
                {status(p)}
              </div>

              <CardLine label={t("products.stock")}>
                {stock(p)}
              </CardLine>

              {isOwner && (
                <CardLine label={t("products.cost")}>
                  {p.cost === null ? "—" : money(p.cost)}
                </CardLine>
              )}

              <CardLine label={t("products.price")}>
                {money(p.price)}
              </CardLine>
            </div>
          )}
        />
      )}
    </>
  );
}