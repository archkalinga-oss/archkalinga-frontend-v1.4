# Shared task form implementation

9 November 2026. Implements the sibling backend's `docs/frontend-app-simplification-contract.md` against its current OpenAPI.

## Entry points

| Previous entry                                                  | Current destination                                                     |
| --------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Add task / add child task                                       | Shared task form, blank creation adapter                                |
| Checklist branch / quick branch                                 | Shared task form, blank metadata with immutable checklist context       |
| Task title, description, assignments, classifications, schedule | Shared task form, authorized editable snapshot                          |
| Add checklist / edit checklist definition                       | Shared task form for the owning task                                    |
| Workflow, reopening, movement, placement, reportee fallback     | Existing explicit action interfaces                                     |
| Documents                                                       | Shared task document operations, also reachable from project navigation |
| Change requests                                                 | Independent project list and task-linked workflow                       |

Metadata creation uses POST `/projects/{projectId}/task-submissions`; editing uses GET/PATCH `/projects/{projectId}/task-submissions/{taskId}`. The old quick branch form and separate assignment/classification forms were removed. Generated legacy operation adapters remain available, but obsolete metadata calls are no longer required by the application coverage check.

The edit adapter allowlists task fields, omits unchanged sections, retains UUIDs/revisions and sends identity-only rows for unchanged protected work in replaced collections. Incoming task links and local checklist links remain separate. An unsuccessful form read cannot supply empty editable collections. A successful save closes the editor; reopening fetches a fresh form rather than treating the task-detail receipt as a form snapshot.

Uncertain outcomes lock changed intent and preserve the original payload, idempotency key and selected File objects for retry. Revision conflicts retain the draft and fetch the latest snapshot for comparison; loading it requires an explicit discard decision. Access loss closes the protected editor and clears authorized projections. Unsaved forms prompt on close, link navigation and browser unload. Browser-forced termination cannot preserve selected local file handles.

Task version changes refresh existing detail/tree/board/schedule consumers and now also refresh document lists and task facts. No client progress or critical-path calculation was added. Documents use a paginated task chooser because there is no assumed project-wide document listing endpoint. A combined document/change-request/task tree is intentionally not presented as complete.

## Verification and remaining evidence

Automated adapter and transport tests cover unchanged metadata, protected identity retention, intentional collection clears, stable local IDs, branch source preservation, unsupported scalar clearing, multipart replay bytes, stale revisions, permission loss and uncertain server outcomes. Existing workflow, pagination, session-refresh and document tests remain applicable.

Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run api:check`, `npm run format:check` and `npm run build`.

Live acceptance is still required: the backend at `http://localhost:7014` was unavailable during implementation. Authenticated browser verification against a running backend must demonstrate root/branch creation and editing, protected-history rejection and reopening, branch date-window validation, source-marker refresh, actual schedule reconciliation, and access revocation. Mocked transport tests and a production build do not substitute for that evidence. The generated OpenAPI currently contains 122 operations.

Final local results: 57 tests passed; TypeScript, ESLint, API coverage and the production build passed. Formatting passed for the changed files. The repository-wide formatting check still flags the untouched `src/app/globals.css`.

The follow-up [screenshot workflow verification](../screenshot-workflow/README.md) exercises the root-task creation/editing and submission/correction/acceptance flows against a disposable real backend. Its coverage and remaining limits supersede the initial backend-unavailable note for those listed cases.
