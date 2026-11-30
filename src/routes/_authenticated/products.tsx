import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { CardLine, DataTable, type Column } from "@/components/app/data-table";
import { FilterChips } from "@/components/app/filter-chips";
import { PageHeader } from "@/components/app/page-header";
import { QuickFormDialog } from "@/components/app/quick-form";
import { SearchInput } from "@/components/app/search-input";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { products, stockStatus, type Category, type Product, type Unit } from "@/data/mock";
import { useI18n } from "@/lib/i18n";
import { matches, validateListSearch, type ListSearch } from "@/lib/list-search";
import { useRole } from "@/lib/role";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/products")({
  validateSearch: validateListSearch,
  head: () => pageHead("Products", "Your product list with stock levels and prices."),
  component: ProductsPage,
});

const STOCK_TONE = { ok: "success", low: "warning", out: "danger" } as const;
const CATEGORIES: Category[] = ["rice", "oil", "flour", "sugar", "lentils", "spices", "beverages", "household"];
const UNITS: Unit[] = ["bag", "jar", "bottle", "pack", "case"];

function ProductsPage() {
  const { t, money, num, pick } = useI18n();
  const { role } = useRole();
  const { q = "", filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const setSearch = (patch: ListSearch) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const count = (status: string) => products.filter((p) => stockStatus(p) === status).length;
  const rows = products.filter(
    (p) => (filter === "all" || stockStatus(p) === filter) && matches(q, p.name, p.nameBn, p.sku),
  );

  const status = (p: Product) => {
    const s = stockStatus(p);
    return <StatusBadge tone={STOCK_TONE[s]}>{t(`stock.${s}`)}</StatusBadge>;
  };
  const stock = (p: Product) => `${num(p.stock)} ${t(`unit.${p.unit}`)}`;

  const columns: Column<Product>[] = [
    {
      id: "name",
      header: t("products.name"),
      cell: (p) => (
        <div>
          <p className="font-semibold text-foreground">{pick(p.name, p.nameBn)}</p>
          <p className="text-xs text-muted-foreground">{p.sku}</p>
        </div>
      ),
    },
    { id: "category", header: t("products.category"), cell: (p) => t(`cat.${p.category}`) },
    { id: "stock", header: t("products.stock"), align: "right", cell: stock },
    // Purchase cost is for the owner only.
    ...(role === "owner"
      ? [{ id: "cost", header: t("products.cost"), align: "right", cell: (p) => money(p.cost) } satisfies Column<Product>]
      : []),
    {
      id: "price",
      header: t("products.price"),
      align: "right",
      cell: (p) => <span className="font-semibold">{money(p.price)}</span>,
    },
    { id: "status", header: t("common.status"), cell: status },
  ];

  return (
    <>
      <PageHeader
        title={t("products.title")}
        description={t("products.subtitle")}
        actions={
          <QuickFormDialog
            trigger={
              <Button size="touch" className="w-full sm:w-auto">
                <Plus /> {t("products.add")}
              </Button>
            }
            title={t("products.add")}
            description={t("products.addDescription")}
            fields={[
              { name: "name", label: t("products.name"), wide: true },
              { name: "sku", label: t("products.code"), placeholder: "RIC-003" },
              {
                name: "category",
                label: t("products.category"),
                type: "select",
                options: CATEGORIES.map((c) => ({ value: c, label: t(`cat.${c}`) })),
              },
              {
                name: "unit",
                label: t("products.unit"),
                type: "select",
                options: UNITS.map((u) => ({ value: u, label: t(`unit.${u}`) })),
              },
              { name: "stock", label: t("products.openingStock"), type: "number", placeholder: "0" },
              { name: "cost", label: `${t("products.cost")} (৳)`, type: "number", placeholder: "0" },
              { name: "price", label: `${t("products.price")} (৳)`, type: "number", placeholder: "0" },
              { name: "reorder", label: t("products.reorder"), type: "number", placeholder: "0", wide: true },
            ]}
          />
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          initialValue={q}
          placeholder={t("products.searchPlaceholder")}
          onChange={(value) => setSearch({ q: value || undefined })}
        />
        <FilterChips
          label={t("common.status")}
          value={filter}
          onChange={(value) => setSearch({ filter: value === "all" ? undefined : value })}
          options={[
            { value: "all", label: t("common.all"), count: products.length },
            { value: "ok", label: t("stock.ok"), count: count("ok") },
            { value: "low", label: t("stock.low"), count: count("low") },
            { value: "out", label: t("stock.out"), count: count("out") },
          ]}
        />
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(p) => p.id}
        renderCard={(p) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-semibold text-foreground">{pick(p.name, p.nameBn)}</p>
                <p className="text-xs text-muted-foreground">
                  {p.sku} · {t(`cat.${p.category}`)}
                </p>
              </div>
              {status(p)}
            </div>
            <CardLine label={t("products.stock")}>{stock(p)}</CardLine>
            {role === "owner" ? <CardLine label={t("products.cost")}>{money(p.cost)}</CardLine> : null}
            <CardLine label={t("products.price")}>{money(p.price)}</CardLine>
          </div>
        )}
      />
    </>
  );
}
