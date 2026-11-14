# Frontend feature structure

Create responsibility folders when a feature actually needs them. This is a map of the available responsibilities, not a required template:

```text
src/features/<feature>/
  components/    React UI, grouped by capability when needed
  hooks/         React state, effects, and interaction lifecycles
  thunks/        Async Redux queries and commands
  slices/        Redux reducers and request lifecycle handling
  schemas/       Zod schemas and their inferred input types
  interfaces/    Feature contracts, interfaces, type aliases, and state shapes
  enums/         Shared finite runtime values and their derived types
```

Additional folders have specific purposes:

- `selectors/`: Redux lookups and derived state.
- `api/`: transport helpers, serialization, and API-to-form adapters.
- `utils/`: named pure domain calculations and transformations.
- `constants/`: presentation metadata, labels, and configuration.
- `tests/`: feature behavior and integration tests.

Do not reserve empty folders with `.gitkeep` or introduce validation just to populate a layer. Keep a small, closely related capability together; add subfolders when they make common changes easier to locate.

## Ownership rules

Keep each feature's code inside its feature. Shared primitives belong in `src/shared`; application store setup and cross-feature scope events belong in `src/store`.

A component renders UI and composes smaller components. Hooks own React lifecycles; pure functions own calculations that do not need React. A component can dispatch a simple action directly without an extra wrapper hook. Do not replace a large component with an equally large generic hook.

Thunks own async Redux operations. Slices consume their lifecycle actions and update state. Import a thunk from `thunks/`, never from a slice. Keep action type strings, reducer registration keys, API payloads, authorization checks, and scope-reset behavior stable during structural refactors.

`interfaces/` supports both `interface` and `type`. Prefix actual application interfaces with `I` (for example, `ITaskFormValues`); type aliases such as `TaskFormValues`, runtime enums/const objects, and classes keep their distinct naming. Do not convert declarations merely to enforce a prefix. Framework augmentations such as the browser `Window` interface retain their required names. Keep local component props beside their component unless shared. Types inferred from a Zod schema stay with that schema; do not write a second manual version. Preserve `Dto` in API DTO names where present, including generated names such as `RequestEditTaskSubmissionDto`. Use transport types directly when the UI shape genuinely matches; create a form/view model and adapter only when it has a different responsibility. Keep generated API contracts in `src/shared/api/schema.ts`, and use aliases rather than duplicating those contracts.

`enums/` contains shared finite runtime values. Const objects and readonly tuples are used to remain compatible with generated API literal unions. Presentation labels and styling belong in `constants/`. A string appearing once does not automatically need an enum.

Reusable feature UI must live at its owning feature's reusable component level. For example, the deliverable picker belongs to documents; task creation consumes it there. Dependency selection fields are task components rather than task-creation internals.

Use capability subfolders such as `components/boards/` and `hooks/boards/`. Import specific modules instead of creating feature-wide barrel exports that obscure dependencies.

## Current refactor boundaries

- Checklist board: pure column/filter model, filter hook, command hook, drag hook, feedback/focus hook, card/column/options/feedback components, and workflow dialog.
- Task details: checklist, people, and resource sections; detail facts contracts, selectors, thunks, slice, and hook.
- Checklist details: workflow panel and submission-history entry component. Workflow drafts remain in the page so switching tabs preserves intent.
- Task creation: form steps and conflict presentation; submission/retry/conflict lifecycle and unsaved-navigation lifecycle have separate hooks. Hidden wizard steps remain mounted.
- Documents: reusable version picker, document card, and definition form.
- Projects: session/project initialization and mobile navigation lifecycle hooks.
- Change requests: draft hook and creation form. Draft state remains outside the conditionally mounted form.

The existing entity cache, version-based refresh behavior, request-scope guard, expected revisions, and idempotency semantics remain in place. Replacing cache invalidation or redesigning concurrent mutation ownership should be separate behavior changes with dedicated verification.

## Verification

Run:

```sh
npm run architecture:check
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
```

`architecture:check` catches Redux factories, Zod definitions, and exported hooks outside their responsibility folders and checks actual feature interface names. It does not require unused folders. File length is a review signal, not an enforced limit: extract cohesive responsibilities, preserving keyboard actions, focus behavior, drafts, and error recovery.

The test command discovers feature tests under `src/features/*/tests/` and the shared API tests. Full backend workflow checks additionally require the disposable backend fixture described in `docs/e2e-verification.md`.

## Naming and contracts

Feature filenames use kebab case; React component exports use PascalCase and hooks use `use` plus a descriptive verb or subject. Names describe the full scope: `TaskFormDialog` / `useTaskForm` support both creation and editing, and `useApplicationBootstrap` initializes authentication and workspace/project context.

Use intention-based events at component boundaries. Board cards receive a `ChecklistCardView` with computed placement restrictions plus events such as `onReorder` and `onMove`. Columns receive a `ChecklistColumnView` and `onReorder`. Display models contain the decisions needed to render; do not pass the entire store or an opaque controller through a component tree.

The change-request draft hook owns submission, validation, and retry identity. Its public form contract exposes values, `updateFields`, and `submitRequest`. Draft state remains mounted while the form is hidden. Request actions require a loaded request prop rather than asserting selected Redux data exists.

Named contracts belong in `interfaces/`. UI components should not infer their entire API from `ReturnType<typeof someLargeHook>`. The task wizard uses `TaskFormStepsProps` and named `TaskFormStep` values. Shared cache entries are `TaskSummary`; complete task responses are `TaskDetail`, hierarchy rows are `TaskTreeItem`, and board rows are `ChecklistBoardItem`.

`loadCurrentDocumentVersion` loads metadata, stored in `currentVersionsByDocumentId`. `useFilePreview` loads preview content and owns temporary object URL cleanup. Distinguish document IDs from attachment IDs at component boundaries.

## Domain terms and preserved safeguards

| Term                    | Meaning in this frontend                                                                                                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reportee                | The task's owning review role; the UI describes this person as reviewing submissions and accepting work or requesting changes. It is distinct from the assignees who execute the task. |
| User ID                 | The person's account identity.                                                                                                                                                         |
| Membership ID           | The person's membership in a workspace or project. Do not substitute it for a user ID.                                                                                                 |
| Canonical status        | A project status associated with a standard workflow stage. Custom board columns can share a stage.                                                                                    |
| Projection              | A backend-produced view, such as the schedule or checklist board. Its shape can differ from a complete entity response.                                                                |
| Expected revision       | The version the user edited. Sending it allows the server to reject an update based on stale data.                                                                                     |
| Idempotency key         | An identifier for a particular write intent. Reuse it when retrying the same request so the server can recognize duplicates.                                                           |
| Uncertain outcome       | The client could not confirm the write result. Preserve the original request and retry identity rather than treating it as a definite failure.                                         |
| Document definition     | The requirement describing an input or expected output. It can exist before any file is uploaded.                                                                                      |
| Attachment/version      | A particular uploaded file version. Captured submission evidence points to that version, rather than whichever file is newest later.                                                   |
| Schedule run            | A backend calculation of the schedule from a particular set of inputs. Inspecting a historical run differs from editing current inputs.                                                |
| Refresh version counter | A local Redux signal used by existing effects to reload data after changes. It is separate from a server entity revision.                                                              |

Redux action type strings, registered state keys, wire payloads, refresh counters, cancellation rules, and retry semantics remain stable through these naming changes. Shared code should explain these safeguards rather than removing them to shorten a function.

## Editing sessions and React state ownership

An editing session belongs to a resource, not to the latest object returned by a request. Public form boundaries use keys made from stable resource IDs (and creation mode/parent identity where relevant). Changing a title, revision, permission projection, or refresh counter does not replace an active draft. Switching the resource mounts a fresh session. Closing and reopening a form starts a fresh session unless its surrounding UI intentionally retains the hidden draft.

- `TaskFormDialog` loads an initial snapshot before mounting its editor. `useTaskForm` initializes React Hook Form and collection state from that snapshot; it does not hydrate from an effect or suppress dependency checking. Explicitly accepting the latest version replaces the draft and resets submission state.
- `useTaskFormCommand` owns the prepared request, original files, retry key, and submission lifecycle. Consumers call `submit`, `retry`, and `reset`; they cannot change its status or conflict flags directly. An old session's completed write cannot close a newly opened editor.
- `useChangeRequestForm` keeps related fields in one state object. Hiding its form preserves the draft; switching task/project resets it. Request actions and message drafts are keyed by request identity.
- Schedule inputs keep their original expected revision while editing; changing the resource starts fresh fields. Account entry forms reset on route mode or initial email/code changes. Document dialogs, task discussion, task management, access settings, and workspace/project creation use the same resource-boundary policy.
- `useFilePreview` takes a primitive refresh key. Its current result belongs to a particular source key; a different source never displays the previous attachment's content. Temporary object URLs are revoked on source change or close.
- Search returns `idle`, `loading`, `error`, or `success`, with rows only on success. Cancellation, debounce, and retry behavior stay inside the search hook.
- Board menus emit `up`, `down`, `top`, and `bottom`; `cardPlacementTarget` translates that intent into the backend's place-before protocol.

Closely related field values use one local state object when that reduces coordination. Independent UI concerns remain separate. Use keyed boundaries for resource changes instead of synchronizing every prop into state with effects. A hook should own a lifecycle rather than expose setters that let another hook partially control it.

Refresh rules remain unchanged and are named in `src/store/refresh-selectors.ts`:

| Projection          | Existing refresh signals                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| Task detail summary | Task, document, request, collaboration, summary invalidation counters, and current schedule run |
| Task documents      | Document and task counters                                                                      |
| Access settings     | Access and project-settings counters                                                            |

Run `npm run test:forms` for the mocked Chromium lifecycle suite. It bundles a small hook harness, intercepts HTTP responses, and tests draft retention, resource switching, conflict recovery, exact uncertain retries, late responses, preview cleanup, and search error recovery. It requires the Playwright Chromium executable but no backend. This is separate from the full backend workflow suite.

## Where a junior should start

Start with the route, follow the feature component's imports, and trace one action before changing shared helpers. Read the domain glossary above when a field describes authorization, revision, or retry behavior.

| Common change                    | Start here                                                                            | Follow only if needed                                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add or change a route            | `src/app/**/page.tsx`                                                                 | Feature page component; keep Next route parameters, server/client boundaries and `Suspense` behavior                                               |
| Add a task field                 | `tasks/components/task-form/task-form-steps.tsx`, `tasks/schemas/task-form.schema.ts` | `use-task-form.ts`, then `api/task-form-adapter.ts` if the wire representation differs                                                             |
| Change checklist workflow        | `tasks/utils/checklist-workflow.ts`, `utils/boards/board-transition.ts`               | `use-checklist-actions.ts` → `task-thunks.ts` → `task-slice.ts`                                                                                    |
| Change assignments               | `tasks/components/assignments/assignment-members.tsx`                                 | `assignment-thunks.ts`, assignment state/tests; selection creates a request, not immediate consent                                                 |
| Change file preview presentation | `documents/components/file-preview-content.tsx`                                       | Caller-specific labels stay in `latest-document-file.tsx` or `submission-evidence-preview.tsx`; loading/URL cleanup stays in `use-file-preview.ts` |
| Change change-request fields     | `change-requests/components/change-request-form.tsx`                                  | `use-change-request-form.ts` prepares the API payload and preserves retry identity                                                                 |
| Change sign-in/account flow      | `identity/components/account-entry-form.tsx` or `login-form.tsx`                      | Action hook → identity/account thunk; endpoint paths and payload keys stay unchanged                                                               |
| Change roles or permissions UI   | `access/components/role-settings.tsx`                                                 | `access-thunks.ts` → `api/access-api.ts`; backend authorization remains authoritative                                                              |
| Change timeline presentation     | `scheduling/components/gantt-workspace.tsx`                                           | `utils/gantt-adapter.ts`; schedule calculation belongs to the backend                                                                              |
| Change search behavior           | `collaboration/components/workspace-search.tsx`                                       | `use-workspace-search-results.ts` owns debounce, cancellation and result identity                                                                  |
| Diagnose stale displayed data    | Owning slice and `src/store/refresh-selectors.ts`                                     | Trace the mutation's fulfilled handler to the consuming effect before adding another refresh                                                       |

In this table, feature-relative paths start under `src/features/<feature>/`.

### Three representative flows

1. `app/projects/[projectId]/tasks/[taskId]/page.tsx` awaits Next's route parameters and renders `TaskDetailPage`. A checklist action reaches `useChecklistActions`, dispatches `commandChecklist`, and calls POST `/projects/{projectId}/checklist/{itemId}/commands` through the shared client. Slice lifecycle handlers merge the receipt, clear old capabilities, and trigger authorized projection refreshes.
2. Account routes render `AccountEntryPage` under `Suspense`, then `AccountEntryForm` and `useAccountEntryActions`. Account thunks use generated request types and the shared transport. UI verification codes retain the API's `token` key.
3. The tasks route renders `TaskWorkspace` under `Suspense`. Its Gantt view loads the backend schedule through `schedule-thunks.ts`; `gantt-adapter.ts` translates that response for the library. It does not calculate a new schedule.

### Ownership and concepts worth learning

- Routes compose framework entrypoints; interactive feature components render UI and own local interaction state.
- Hooks own React lifecycles, drafts and external subscriptions. Effects need cleanup when they own reads, timers or temporary URLs.
- Thunks perform async operations; slices own cached server state and request ownership; selectors derive displayed data.
- API transport handles credentials, serialized errors and authenticated requests. Adapters translate only where form/API representations differ.
- Schemas validate inputs. Pure domain helpers make business decisions without React or network access.
- Shared UI primitives own reusable visual/accessibility behavior. Feature components own domain wording and permissions.

A junior needs to learn Next server/client boundaries, asynchronous route parameters, `Suspense`, controlled fields, keys, effect dependencies/cleanup, typed Redux hooks, and schema inference. These are normal framework concepts. Reconstructing redundant forwarding contracts, mandatory empty folders, repeated baseline cloning, or ambiguous form/API variable names is implementation overhead.

Retain wrappers that own a recognizable job: `AccountEntryPage` supplies a `Suspense` boundary; `TaskCreateDialog` supplies navigation after creation; keyed form sessions deliberately preserve or reset drafts. Avoid removing those semantics simply to reduce component depth.

### Study and focused changes — 13 November 2026

The study found useful existing boundaries (pure board rules, typed API calls, explicit editing sessions) and focused on the remaining navigation/representation friction. Implementation order was folder policy, local contracts/names, then duplicated behavior with regression checks.

| Before                                               | After                                                            | Why                                                                             |
| ---------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Every feature reserves seven folders                 | Folders appear when needed; responsibility checks remain         | Fewer misleading places to search                                               |
| `Parameters<typeof AccountEntryForm>[0]`             | `{ mode: AccountEntryMode }`                                     | Reading one page no longer requires decoding another component's inferred props |
| `handleSubmit(values)`, `input`, `request`           | `taskFormValues`, `taskSubmissionInput`, `taskSubmissionPayload` | Makes the form-to-API transition explicit while retaining all serialized keys   |
| Repeated snapshot conversion inside dirty comparison | `hasTaskDraftChanges(taskResponse, taskDraft)`                   | One recognizable job; transport identity does not become a user edit            |
| Two copies of text/image/PDF rendering               | `FilePreviewContent` with caller-owned unsupported messages      | Preserves escaping, sandbox, accessible names and exact caller styling          |

Security: this is not a comprehensive security audit; authenticated transport, permissions, escaping and PDF sandbox behavior were preserved. Correctness: focused regression checks cover dirty-state semantics and preview rendering. Performance: repeated draft baseline creation was removed; no broader performance claim is made. Maintainability: fewer artificial layers and clearer representation names make the traced flows easier to change.

### Verification for this pass — 13 November 2026

The repository started clean. No dependencies, backend source, route identifiers, API paths, request keys, stylesheet rules, or original end-to-end assertions were changed. The structure check's obsolete requirement for empty folders was deliberately removed; its responsibility checks remain, with an actual-interface naming check added.

| Check                          | Result                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Baseline `npm test`            | 82 passed                                                                                                                                                                                                                                                                                                                                         |
| Final `npm test`               | 86 passed, including text escaping, PDF sandbox/name, caller-owned preview fallback, and dirty-comparison regressions                                                                                                                                                                                                                             |
| `npm run typecheck`            | Passed                                                                                                                                                                                                                                                                                                                                            |
| `npm run architecture:check`   | Passed across the existing features without requiring empty folders                                                                                                                                                                                                                                                                               |
| `npm run api:check`            | Passed: 124 typed adapters and 118 application operation integrations reported against the sibling OpenAPI document                                                                                                                                                                                                                               |
| `npm run lint`                 | Passed without warnings                                                                                                                                                                                                                                                                                                                           |
| `npm run format:check`         | Passed                                                                                                                                                                                                                                                                                                                                            |
| `npm run build`                | Passed                                                                                                                                                                                                                                                                                                                                            |
| `npm run test:forms`           | Passed mocked Chromium lifecycle checks: editing identity, retained drafts, exact uncertain retries, conflict recovery, late writes, preview URL cleanup, and search error recovery                                                                                                                                                               |
| Responsive live UI             | Passed on 1365×980 and 390×844 against disposable PostgreSQL/Redis: sign-in, board, task creation/review/editing, document definition/upload, and text preview. No browser errors or horizontal page overflow.                                                                                                                                    |
| Before/after layout comparison | Passed using the original commit in a temporary checkout and the refactored checkout on the same fixture origin. Both wait for the rich-text editor before comparing dialog/input/Continue geometry; tolerance remains 1px. Loaded form and preview screenshots were also visually inspected.                                                     |
| `npm run test:e2e`             | Passed against a fresh disposable PostgreSQL/Redis fixture: discovery search, two pending requests, both inbox acceptances, assignee permissions, starter preview/download, rejection/resubmission, immutable evidence history, 100% completion, metadata editing, move/delete, mobile overflow and authentication recovery. Zero browser errors. |

Responsive test commands (after starting the repository's disposable fixture and frontend on localhost:17000 with API localhost:17014):

```sh
READABILITY_UI_PHASE=before node scripts/e2e/readability-ui.mjs
READABILITY_UI_PHASE=after node scripts/e2e/readability-ui.mjs
```

For a true before/after comparison, run the first command against the original checkout and the second against the changed checkout, using the same fixture and origin. The before phase is read-only. The after phase creates tasks and documents **only in that fixture**. Screenshots and measurements are written to `/tmp/junior-readability-ui/{before,after}`. Do not run the mutation phase against a personal or production database. The updated full-suite results and screenshots are in `/tmp/archkalinga-current-e2e`; historical committed screenshots were not replaced.

Remaining gaps: live PDF/image previews, every role combination, and deployment behavior were not exhaustively exercised. The full backend workflow now passes; unit and mocked lifecycle checks cover additional invariants. Historical verification reports describe their own dates, not results of this pass.

### Settings visibility (14 November 2026)

`access/utils/access-permissions.ts` defines which access-management sections the current active membership can view. `members.manage` exposes Members and Invitations, `roles.manage` exposes Roles, and `workspace.manage` exposes General. Owners with `*` retain all sections. These are the API's existing permissions; there is no separate settings-view permission. A user with none of them sees neither the Workspace settings sidebar item nor the settings page, including when opening its URL directly. A permission-denied/not-found response redirects away; transient failures retain a retry action. Member-list requests only run when Members is authorized. Backend authorization remains authoritative.

Workspace detail is scoped to the selected workspace, cleared on authorization invalidation, and refreshed after settings/access mutations. Access-page refreshes also update navigation permissions. Do not infer access from role names or from being able to list a workspace.

Run `npm run test:access` with the frontend on `http://localhost:17000` using its default API URL (`http://localhost:7014`). Set `ACCESS_TEST_ORIGIN` to use another frontend origin; the final production-build check used `http://localhost:17001` to avoid another running server. It mocks API responses and changes no backend data. It verifies direct-route/sidebar denial, API 403 denial, individual sections and wildcard owners at 1365×980 and 390×844, with zero browser errors and no horizontal overflow. Unit regressions also cover inactive/missing roles, protected member requests, and late workspace responses. This pass ran 90 unit/integration tests, typecheck, changed-file formatting, architecture/API checks and the production build successfully. Source lint passed with `npx eslint . --ignore-pattern ".next-audit/**"`; a separate generated `.next-audit` output directory appeared during verification and causes the unmodified `npm run lint` command to lint generated bundles. That directory and its configuration entries were preserved. The final full formatting check also flagged the separate `docs/qa/workflow-audit-2026-11-14/extra-results.json`; changed files passed formatting checks and that audit file was preserved. The full disposable-backend task workflow was not rerun for this permission-only change.
