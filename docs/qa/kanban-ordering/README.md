# Kanban ordering verification — 2026-11-07

Test project: Frontend 1.4 verification. Existing test task: Verify synchronized task views.

- [x] Create a column from the board (QA Ready, In progress stage).
- [x] Move a column with its menu and confirm the saved order after reload.
- [x] Drag In review before In progress and observe saved order; restore canonical relative order with Move right.
- [x] Filter to one parent task and move the QA checklist to the bottom with its menu.
- [x] Drag the QA checklist back above the other checklist in the same column; confirm order after reload.
- [x] Check 390 × 844 mobile viewport: no document-level horizontal overflow (390px client and scroll widths).
- [x] Jump to In progress using the mobile column selector.
- [x] Inspect mobile Add column dialog and cancel without creating another column.
- [x] Use mobile Move to bottom; confirm displayed order and success feedback.
- [x] Reset temporary browser viewport override.
- [x] Typecheck and ESLint pass. Existing suite: 27 tests pass. Production build passes.

The QA Ready column remains in this test project. The separate aasdfasdf column was not created or modified by this test.

## Backend findings and limits at the initial implementation

The task-filter restriction below was subsequently removed by the backend and frontend work documented in [cross-task ordering verification](../cross-task-kanban/README.md).

Existing POST/PATCH status APIs support name, stage and rank, enforce configuration.manage, and protect canonical stages. The board now honors rank across all columns instead of reconstructing a fixed stage order. Column drag and menu reorder use revision-checked PATCH requests followed by a project refresh. There is no atomic bulk reorder endpoint: concurrent changes can produce a partially saved order, which is reported and refreshed rather than presented as success.

Existing workflow PLACE supports placement.beforeItemId, but resolveRank scopes siblings by project, parent task and status. Arbitrary interleaving of different tasks is therefore unsupported. The UI enables ordering only with a parent-task filter and only for active cards with PLACE permission. It passes the current status explicitly, keeps revision and idempotency protections, and reloads board data because sibling ranks also change.

For unrestricted project-wide card ordering, add an explicit project/status board rank, a revision-checked placement endpoint that validates neighbors across authorized tasks, and a query order/pagination contract using that rank. Preserve task-local checklist rank separately. An atomic status reorder endpoint should validate the complete active status set and apply ranks in one transaction.

Mobile browser checks cover responsive layout and menu alternatives; physical touch-device drag behavior was not tested.
