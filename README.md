# LOGOStik Study – implementation slice

This is an isolated, testable first implementation slice for the existing static GitHub Pages repository. It deliberately does not overwrite `products/planner/index.html` or run the SQL migration against production.

## Included
- `products/planner/study/`: RTL Study MVP (tracks, subjects, tasks, study sessions, exams, suggestion review UI).
- `study-core.js`: versioned state migration, legacy data archive, validation, assistant suggestion approval and stale-base protection.
- `supabase/migrations/20261213000200_study_core.sql`: normalized schema draft with owner-scoped RLS. Review and validate on a staging database before production.
- `tests/study-core.test.cjs`: deterministic Node tests.

## Integration notes
- Entry page uses the existing central auth bridge with `data-product="planner"`, preserving the existing `product_user_data` product key and storage key during this transition.
- The existing public Supabase runtime config is intentionally not copied or populated. The bridge continues to require the repository's CI-generated public config.
- The Study MVP currently writes its application state to the legacy localStorage key so the existing bridge can synchronize it. The normalized SQL schema is a subsequent migration target; the UI is not yet wired to these relational tables.
- The assistant is a deterministic proposal workflow demo, not a connected LLM. No external AI key is used.

## Test
Run `node tests/study-core.test.cjs` and `node --check products/planner/study/study-core.js && node --check products/planner/study/study-app.js`.

## Database safety status
- The migration is a reviewed PostgreSQL 17-compatible draft; the composite foreign-key action using `ON DELETE SET NULL (track_subject_id)` is supported by PostgreSQL 15+.
- RLS is enabled for all six user-owned tables. Policies are owner-scoped, include UPDATE `USING` and `WITH CHECK`, and are created idempotently.
- Public and anonymous table privileges are explicitly revoked; only `authenticated` receives CRUD grants. RLS remains the row-level boundary.
- On current Supabase projects, also verify/enable the required tables under Dashboard → Integrations → Data API; SQL grants alone do not expose a table through the API.
- The Node suite includes static migration-safety assertions. It is **not** a PostgreSQL execution test. No local PostgreSQL/Supabase runtime is installed in this environment, and the paid Supabase branch was intentionally not created. Therefore the migration has not been executed against any database.
