<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (Oleyn Stock)

- Signed-in pages live under `src/routes/_authenticated/`; the layout `_authenticated.tsx` renders the shell (sidebar + bottom nav). Why: one place to add the session guard later.
- Navigation entries and their allowed roles are defined only in `src/lib/nav.ts` (`navForRole`). Why: sidebar, bottom bar and role rules stay in sync.
- All interface text goes through `t()` from `src/lib/i18n.tsx`, with keys in `src/lib/translations.ts` in both `en` and `bn`; data names carry an English and a Bangla field read with `pick()`. Why: the app must be fully bilingual.
- Format money, numbers and dates only via the `useI18n()` helpers (`money`, `num`, `date`), backed by `src/lib/format.ts`. Why: consistent ৳ and Bangla digits.
- Placeholder data lives in `src/data/mock.ts`; pages import from it and nowhere else. Why: a single seam to swap for real queries.
- List pages keep search text and filter chip in the URL (`?q=&filter=`) via `src/lib/list-search.ts`.
- Reusable app UI is in `src/components/app/` (PageHeader, StatCard, StatusBadge, DataTable, FilterChips, SearchInput, QuickFormDialog, BarChart). Charts are plain CSS; do not add a chart library. Why: low-cost Android performance.
- Backend is an external Supabase project the user connects; do not enable Lovable Cloud or add `@/integrations/supabase`.
