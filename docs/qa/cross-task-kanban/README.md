# Cross-task Kanban ordering — 7 November 2026

Implemented shared project-column placement using the existing checklist command API. No database migration or new wire fields are required. A card stays attached to its original parent task and keeps its workflow status and review history. The shared rank also determines the relative order of that task’s own checklist entries.

## Browser checklist

Tested in the named Frontend 1.4 verification project, without a parent-task filter (`?view=board`). Created a second test parent task, **QA cross-task card ordering**, with **QA card from another task**. The QA Ready column contained that card and **QA desktop upload and review** from **Verify synchronized task views**.

- [x] Drag the existing task’s card above the new task’s card on desktop.
- [x] Reload and verify that both cards retain that order and the URL has no task filter.
- [x] Set mobile viewport to 390 × 844 and jump to QA Ready.
- [x] Drag the new task’s card above the existing task’s card at mobile width.
- [x] Confirm the displayed order changes across parent tasks.
- [x] Use Move down in the card menu to reverse that order.
- [x] Reload on mobile and confirm the saved order.
- [x] Confirm no page-level horizontal overflow: document clientWidth and scrollWidth both 390px.
- [x] Restore the desktop viewport.

Mobile testing used browser viewport emulation and native pointer actions, rather than a physical touch device. The marked test task and checklist remain in the verification project.

## Regression evidence

Backend: typecheck, lint, build, API contract and serializer checks pass. Unit/privacy suite: 118 tests plus 8 script tests pass. Full disposable PostgreSQL/Redis integration/API suite: 103 tests pass. A subsequent completed-card/history regression also passes in the focused workflow suite (12 tests). No provider calls or existing database migrations were run.

Coverage includes three distinct parent tasks, dense stable ranks, end-of-column placement, idempotent replay, stale sibling revisions, concurrent same-source placement, transaction rollback, inaccessible placement anchors and unchanged accepted review history. Changed neighboring ranks update their revisions in a single bulk statement inside the existing actor/project-locked transaction.

Frontend: lint, typecheck, all 27 existing tests and production build pass. Insertion guides are available without filtering; Move up/down and top/bottom provide menu alternatives. Saving feedback remains visible during the command and refresh.

The earlier task-filter restriction documented in ../kanban-ordering/README.md is superseded by this implementation. Atomic column configuration reordering is a separate existing limitation and was not changed here.
