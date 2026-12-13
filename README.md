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
