// Shared URL search shape for list pages: ?q=<text>&filter=<chip>.
export type ListSearch = { q?: string | undefined; filter?: string | undefined };

const text = (value: unknown): string | undefined =>
  typeof value === "string" || typeof value === "number" ? String(value) || undefined : undefined;

export function validateListSearch(search: Record<string, unknown>): ListSearch {
  const out: ListSearch = {};
  const q = text(search["q"]);
  const filter = text(search["filter"]);
  if (q) out.q = q;
  if (filter) out.filter = filter;
  return out;
}

export const matches = (query: string, ...fields: string[]) => {
  const needle = query.trim().toLowerCase();
  return !needle || fields.some((field) => field.toLowerCase().includes(needle));
};
