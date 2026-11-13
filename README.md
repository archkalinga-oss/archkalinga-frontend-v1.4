# ArchKalinga frontend 1.4

Next.js App Router + TypeScript + Redux Toolkit. See [current API integration and verification](docs/api-integration.md) and the [initial implementation record](docs/verification.md) before workflow testing.

See [feature structure and refactoring conventions](docs/frontend-structure.md) for folder responsibilities and ownership rules.

## Run locally

Use Node 22.12 or newer and npm. The verified runtime was Node 22.22.0.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Set `NEXT_PUBLIC_API_BASE_URL` to the existing backend's public HTTP origin. Default: `http://localhost:7014`. Frontend runs on port **3000**. Configure the backend separately so WEB_ORIGIN/CORS/cookie settings match your chosen frontend origin exactly. `localhost` and `127.0.0.1` are different origins. This repository does not start a backend, apply migrations or configure its database. Never place tokens/passwords in environment files committed to source control.

```sh
npm run architecture:check
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

`npm run api:generate` reads the sibling backend's docs/openapi.json. An explicit source URL can be passed to the script. Generated types include a documented normalization for three recursive JSON types; no runtime API field renaming is done. The same command generates operation-ID adapters from the contract. `npm run api:check` verifies adapter coverage and rejects obsolete route references. Review changes to contract types deliberately after checking backend behavior. `npm run format` formats owned code and documentation.

## Find your way around

- `src/app`: server route entrypoints and root layout. Nested project/task routes work on direct navigation. Route parameters remain public UUIDs.
- `src/store`: per-provider store, typed React Redux hooks, scope-reset actions, stale-scope middleware and the standard typed `createAsyncThunk` helper.
- `src/features/identity`: session thunks, profile/device sessions and account-entry flows. The transport holds access tokens in memory; there is no entity/auth persistence.
- `src/features/projects`: workspace/project loading, creation, project shell, team and invitations.
- `src/features/tasks`: task/checklist domain, named thunks, pure slice updates, stable selectors, views and task detail. Lists store query IDs separately from entities. They do not claim the loaded page is the entire project.
- `src/features/scheduling`: SVAR Gantt and server scheduling inputs. There is no frontend scheduling engine.
- `src/features/documents` and `src/features/change-requests`: task-local flows with their own slices/thunks.
- `src/shared/api`: typed openapi-fetch transport, normalized errors and generated contract. This transport has no application-data cache.

The provider is a small client component mounted by a server layout; it creates one store per instance with lazy React state. Server components never call Redux hooks. Interactive screens are client components; the whole application is not a single client entrypoint.

## Trace one real action

In task detail, `ChecklistActions` renders the backend's capability explanations and lets a user submit a checklist for review. Its submit handler builds a `SUBMIT` intent using the current checklist revision and a retry UUID. An unchanged failed intent retains that UUID.

The handler dispatches `commandChecklist` in `src/features/tasks/thunks/task-thunks.ts`. That thunk calls the typed POST `/projects/{projectId}/checklist/{itemId}/commands` endpoint. Rejection sets visible slice error state and retains the form. Fulfillment merges the returned current checklist into `tasks.checklists`, clears old capabilities and increments the task refresh version. Task detail and the workspace reload authorized projections. List/mindmap read the same `tasks.entities`; board uses checklist IDs and resolves parent tasks through those same entities. Gantt labels resolve through those entities while schedule dates remain backend-owned.

`src/features/tasks/tests/task-store.test.tsx` covers shared identity, command results, pagination, rejection/retry, stale responses and project/user isolation. It does not prove browser interaction or a live backend mutation.

## State ownership and adding a feature

Keep open menus, drafts, current wizard step and unsaved fields in component state. Put backend entities, query result IDs, pending request IDs and operation errors in the owning feature slice. Do not copy tasks into a board or mindmap slice. Add selectors for derived presentation. Avoid persisting permissions or entities.

For a new action: verify the actual backend DTO/service rules, regenerate contract types if needed, add a descriptive thunk to the owning feature, handle pending/fulfilled/rejected in its slice, then wire the component handler and selector. Pass request AbortSignal to reads. Guard result application using request IDs, and keep pending mutations non-repeatable in the UI. Cross-project results are also rejected by scope middleware. Keep reducers pure and requests out of components.

Use backend capability fields where provided. UI hiding/disablement is feedback only; the server authorizes every action. Never synthesize task progress, permissions, successful mutations or a replacement public identifier. Handle replay receipts as receipts; refresh current authorization afterward.

## Visual and library references

The 1.3 light shell, task detail and archived Figma screenshots informed spacing, color, typography and navigation. Live Figma was not accessed. SVAR React Gantt 2.8.1 is the same MIT community package used by 1.3; its notice is in `docs/licenses/`. React Flow provides the mindmap canvas. Neither introduces a second application cache or routing system.

Read [the implementation plan and reference matrix](docs/implementation-plan.md) and [the actual coverage/limitations](docs/verification.md) before extending the application.
