# Frontend feature structure

Every feature reserves these responsibility folders:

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

Unused required folders contain `.gitkeep`; add code only when that responsibility exists. Avoid adding validation rules just to populate `schemas/`.

## Ownership rules

Keep each feature's code inside its feature. Shared primitives belong in `src/shared`; application store setup and cross-feature scope events belong in `src/store`.

A component renders UI and composes smaller components. Hooks own React lifecycles; pure functions own calculations that do not need React. A component can dispatch a simple action directly without an extra wrapper hook. Do not replace a large component with an equally large generic hook.

Thunks own async Redux operations. Slices consume their lifecycle actions and update state. Import a thunk from `thunks/`, never from a slice. Keep action type strings, reducer registration keys, API payloads, authorization checks, and scope-reset behavior stable during structural refactors.

`interfaces/` supports both `interface` and `type`. Keep local component props beside their component unless shared. Types inferred from a Zod schema stay with that schema; do not write a second manual version. Keep generated API contracts in `src/shared/api/schema.ts`, and use aliases rather than duplicating those contracts.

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

`architecture:check` verifies required folders and catches Redux factories, Zod definitions, and exported hooks outside their responsibility folders. File length is a review signal, not an enforced limit: extract cohesive responsibilities, preserving keyboard actions, focus behavior, drafts, and error recovery.

The test command discovers feature tests under `src/features/*/tests/` and the shared API tests. Full backend workflow checks additionally require the disposable backend fixture described in `docs/e2e-verification.md`.

## Naming and contracts

Feature filenames use kebab case; React component exports use PascalCase and hooks use `use` plus a descriptive verb or subject. Names describe the full scope: `TaskFormDialog` / `useTaskForm` support both creation and editing, and `useApplicationBootstrap` initializes authentication and workspace/project context.

Use intention-based events at component boundaries. Board cards receive a `ChecklistCardView` with computed placement restrictions plus events such as `onPlace` and `onMove`. Columns receive a `ChecklistColumnView` and `onReorder`. Display models contain the decisions needed to render; do not pass the entire store or an opaque controller through a component tree.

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
