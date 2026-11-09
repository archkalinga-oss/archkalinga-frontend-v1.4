# Backend API integration

1 November 2026. Source: the sibling backend's `docs/openapi.json`, `frontend-api-contract.md` and `frontend-api-endpoints.md`.

## Contract and transport

`src/shared/api/schema.ts` contains regenerated request/response types. `contractOperations(client)` in `src/shared/api/operations.ts` exposes all **120 operations** by their authoritative operation IDs using the application's authenticated client. All 120 operations also have application callers, verified separately by `api:check`. Health is connected to Account, the standalone branch shortcut is available beside the full branch wizard, and request attachments use JSON for small files and multipart for larger files. This does not mean every operation was individually exercised against the existing personal account.

Feature thunks use the same transport. Workspace/project foundation routes now use the contract's `{id}` parameter, while task/schedule routes retain `{projectId}`. Removed task creation routes are no longer called. Task creation uses `/projects/{projectId}/task-submissions`, JSON for requests without new bytes and multipart `payload` plus named binary parts for uploads. The original retry payload and selected files are retained after uncertain outcomes. Changing selected files creates a new intent key. Upload definitions are validated for matching unique keys and incompatible reference fields.

The transport keeps bearer/CSRF tokens in memory, uses credentialed bootstrap/refresh, coordinates concurrent refresh, and retries an authenticated 401 once with fresh credentials. An unchanged request is cloned before sending so its body survives that retry. It does not retry ambiguous network failures or other mutation failures automatically. Web Locks coordinate tabs when supported; a shared promise coordinates the current client otherwise. API failures retain request IDs for diagnostics.

Verification/reset forms collect the required email alongside the token. Verification resend, comment editing with its own expected revision, notification unread summary, and schedule run inspection are connected to feature state and screens. Change-request creation supplies its required document selection array. Existing revision and workflow command paths remain authoritative.

## Regeneration and checks

Run from the frontend:

```sh
npm run api:generate
npx prettier --write src/shared/api/schema.ts src/shared/api/operations.ts
npm run api:check
npm run typecheck
npm run lint
npm test
npm run build
```

`api:check` verifies all operation IDs/routes in the adapter, requires an application caller for every operation, and rejects obsolete literal routes in application code. Strict typechecking checks endpoint parameters and request types. These checks do not prove authorization or server behavior.

## Verification scope

See [the live browser verification report](e2e-verification.md) for observed results, screenshots and limits.

- Applied pending backend migration 0011, which repaired checklist reads; migrations 1–10 were already applied. No database reset was necessary.
- Fixed backend read deadlocks by consistently locking identities before projects. The disposable PostgreSQL regression and full integration suite passed.
- Corrected 26 submit controls, draft revision snapshots, request final-state feedback, health request ownership, live picker refresh and integer schedule validation.
- Added the missing multipart document-upload schema to the backend contract exporter and regenerated the frontend. Real upload/download passed with byte-for-byte file comparison.
- Browser tests exercised authenticated session restoration, project/task creation, both branching forms, checklist review and evidence history, comments, document versions, change requests, scheduling, shared views and stale-edit conflicts.
- Account password changes, two-factor enrollment, live email delivery and destructive account administration were not performed against the existing personal account. Disposable backend suites cover authentication/authorization and mutation cases separately.

The older `verification.md` records the initial implementation and is historical; use this file and `e2e-verification.md` for current results.
