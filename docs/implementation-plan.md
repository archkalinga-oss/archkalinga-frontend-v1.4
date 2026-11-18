# Frontend 1.4 implementation record

28 October 2026. Target verified empty before writing; no Git checkout existed. Reference repositories are read-only. No backend process, migration or database is started by this project.

## Evidence and decisions

Read 1.3 AGENTS.md, implementation-plan.md including October 24 owner updates, actual application shell, task APIs, session owner and SVAR integration. Read older store/store.ts, task-core exports and rebuild requirements. Read backend add-an-api.md and generated current public types directly from backend docs/openapi.json.

Use Next App Router with server route/layout entrypoints, a client Redux provider that creates one store per mounted application, feature-owned slices and named thunks. Retain neither dynamic injection nor Redux Persist. openapi-fetch supplies compile-time public contract validation, not a second cache. Access tokens stay in per-store transport memory; refresh uses backend cookies, bootstrap CSRF and browser coordination.

1.3 clarifications: six-step atomic task creation; no classification controls in creation; duration/earliest start only; checklist Kanban is flat and excludes branched work; documents/change requests belong to task detail; task stage/progress are server-derived. Old requirements about imports/templates are superseded by current scope.

## Sequence

1. Typed transport/session, workspace/project shell and normalized task loading.
2. List, checklist board, mindmap, SVAR read-only Gantt, task detail and supported mutations.
3. Account, access, document, request and scheduling workflows.
4. Meaningful reducer/transport tests, typecheck, lint, production build, browser checks and gap audit.

## Reference matrix

| Area              | Reference evidence                                      | Intended 1.4 behavior                                                                 | Status                                      |
| ----------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------- |
| Shell             | 1.3 application-layout/project-sidebar; QA task.png     | light sidebar, workspace/project selectors, project tabs, responsive navigation       | implemented subset; see verification.md     |
| Redux             | v1 store and modules/\*/store/{slices,thunks,selectors} | plain feature slices/thunks; per-provider store; no entity persistence                | implemented subset; see verification.md     |
| Identity          | backend sessions/bootstrap, refresh, login, OTP, me     | cookie refresh + CSRF, ephemeral access token; clear identity state                   | implemented subset; see verification.md     |
| Task list/mindmap | 1.3 task-table/task-mindmap; backend tree read          | same task entities with view-local layout only                                        | implemented subset; see verification.md     |
| Kanban            | latest 1.3 owner update; backend board                  | flat checklist cards; capability-based commands                                       | implemented subset; see verification.md     |
| Gantt             | 1.3 schedule-gantt; @svar-ui/react-gantt 2.8.1          | use community widget, read-only computed output, explicit scheduling input operations | implemented subset; see verification.md     |
| Create task       | latest 1.3 wizard owner updates; backend task-packages  | atomic six-step package creation; preserve failed drafts                              | partial implementation; see verification.md |
| Documents         | backend document definitions/files/reference contracts  | task-local definition/version workflow                                                | partial implementation; see verification.md |
| Requests          | backend change-request state commands                   | task-local request editor, detail, permitted transitions                              | partial implementation; see verification.md |
| Access/account    | identity/workspace/project public contracts             | profile, sessions, membership/invitations/roles                                       | partial implementation; see verification.md |
| Exclusions        | current user scope                                      | no imports, reports, templates or backend rewrites                                    | enforced                                    |

Figma: repository contains archived design-audit screenshots, inspected projects screenshot. Live Figma document has not been accessed; do not claim exact fidelity. 1.3 rendered QA captures provide additional reference. Reference completeness is not assumed: its own plan says full wizard parity is incomplete. Final implemented/unverified coverage belongs in verification.md, not inferred from this plan.

## Workflow simplification — 16 November 2026

Completed frontend adoption of the six backend workflow packages: assignment offer context, submission identity/progress, document idempotency, document history/summary contracts, explicit schedule states and precise notification destinations. Removed the task preview drawer from primary workflows, made task editing inline/direct, and kept guided creation and prior Gantt/mindmap behavior. See [verified work and remaining regression scenarios](qa/workflow-simplification-2026-11-16/verification.md).

## Workflow verification and refinement — 16 November 2026

Verified assignment/submission/review/document handoffs with synthetic users and a disposable backend. Added upload recovery across live invalidation, contextual history continuation, independent history failure recovery and schedule inspector refresh/retry. Replaced numbered edit navigation with named sections and reduced repeated guidance. Fixed the backend populated-override query to satisfy its existing privacy contract. [Actual checks and remaining browser boundaries](qa/workflow-verification-2026-11-16/verification.md) distinguish API/test results from unverified responsive and final visual checks.
