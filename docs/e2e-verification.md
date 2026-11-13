# Frontend integration verification

1 November 2026 · Africa/Kigali. Frontend: `http://localhost:3000`. Backend: `http://localhost:7014`.

## Scope

All 120 contract operations now have typed adapters **and application callers**. `npm run api:check` verifies both sets independently and rejects obsolete routes. This count is code coverage of operation connections, not a claim that all 120 operations were individually exercised in the personal browser session.

Browser tests used the existing authorized session and a separate project named **E2E API integration 2026-11-01**, ID `e13ac3b6-26fa-49f9-884c-4ddaa81455df`. Test files contain synthetic text only. Existing project work and account credentials were not reset.

## Live browser results

| Workflow                     | Verified result                                                                                                                                                                                                                                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Session restoration          | Reloaded nested task/checklist/request URLs and opened concurrent tabs; authenticated state restored through bootstrap/refresh.                                                                                                                                                                                                             |
| Project creation             | Created the isolated project and loaded its overview and task workspace.                                                                                                                                                                                                                                                                    |
| JSON task submission         | Created an assigned task with two checklists, durations and an FS dependency with −1 day lag.                                                                                                                                                                                                                                               |
| Checklist workflow           | Submitted and accepted work; returned capabilities disabled inappropriate actions and enabled explicit reopen.                                                                                                                                                                                                                              |
| Review history               | Accepted attempt, evidence filename and review-note snapshot remained available in history.                                                                                                                                                                                                                                                 |
| Standalone branch            | Created a child with two checklist entries; source became a link rather than executable work.                                                                                                                                                                                                                                               |
| Multipart wizard branch      | Created an assigned child with a starter file, duration, checklist and deliverable definition atomically.                                                                                                                                                                                                                                   |
| Assignment editing           | Assigned the initially unassigned branch child; executable capabilities refreshed.                                                                                                                                                                                                                                                          |
| Task edit conflict           | A second tab committed a newer title. Saving the first tab's old revision returned conflict feedback and preserved its draft without overwriting the server title.                                                                                                                                                                          |
| Discussion                   | Added and edited a task comment through the real API.                                                                                                                                                                                                                                                                                       |
| Document definitions         | Created and revised a definition; both revisions appeared in history.                                                                                                                                                                                                                                                                       |
| Existing evidence references | Created a task using a pinned accepted deliverable with no new file bytes, then added a second referenced version through the document reference command.                                                                                                                                                                                   |
| Upload and download          | Uploaded an 89-byte document, downloaded through the authenticated endpoint and compared actual file bytes successfully.                                                                                                                                                                                                                    |
| Deliverable evidence         | Uploaded evidence, submitted it, added a reviewer note and accepted the work; history retained file and note snapshots.                                                                                                                                                                                                                     |
| Change requests              | Created a request linked to a checklist and document, added/edited messages, resolved and explicitly reopened it, uploaded 89-byte JSON/base64 and 71,680-byte multipart attachments, compared downloaded bytes, re-approved it and rendered its impact graph. Finalized requests kept downloads available and disabled new messages/files. |
| Scheduling                   | Saved planning dates, recalculated, deleted/recreated a dependency with negative lag, inspected a run and rendered the historic Gantt.                                                                                                                                                                                                      |
| Shared views                 | Verified task list and Kanban, including accepted work in Done and branch markers excluded from executable cards.                                                                                                                                                                                                                           |
| Health and sessions          | Account screen loaded profile/device sessions and reported service availability from both health endpoints.                                                                                                                                                                                                                                 |

The synthetic document and its actual downloaded copies have SHA-256 `33fcace3f60a41c74b67e29846fac94746c4c710ebab6abcd89154aa68639d66`.

Screenshots are in [qa/e2e-2026-11-01](qa/e2e-2026-11-01), including accepted evidence, stale draft preservation, document history, approved request, Kanban and Gantt.

## Issues discovered and fixed

- Applied the pending backend migration `RenameChecklists1800000000011`. The old table name caused HTTP 500 responses. Migrations 1–10 were already applied; no tables were dropped.
- Standardized identity-before-project locking for task reads, view/comment reads and document operations. Concurrent live reads had produced PostgreSQL `40P01` deadlocks. Added a disposable-PostgreSQL regression test and normalized deadlock victims as recoverable `DATABASE_BUSY` errors.
- Corrected 26 form buttons to explicitly submit their forms. Their component default was `type="button"`, which had left Save controls inert.
- Added the missing multipart document-upload request schema to the backend exporter and regenerated frontend types. Supplying only `bodySerializer` without a body had produced empty POSTs and `FILE_REQUIRED`.
- Kept edit revisions fixed to the original draft instead of silently adopting newer resource revisions.
- Reloaded task/member choices after live cache invalidation, removed duplicate reconciliation on SSE connection, and separated global service health requests from project request generations.
- Enforced integer wizard durations/lags, validated upload/reference fields, preserved retry identity for unchanged selected files and added clear feedback for missing proposed changes.
- Corrected the contract guide's scheduling revision table: item overrides/restores use target task/checklist revision; dependency/calendar/recalculation commands use project schedule input revision.

## Final automated checks

- Frontend: typecheck, lint, formatting, production build and **24 tests** passed.
- Contract: **120 typed adapters and 120 application operation integrations** verified against the current OpenAPI document.
- Backend: typecheck, lint, build, API preservation, serializer checks and frontend-reference checks passed.
- Backend tests: **118 unit tests, 8 script tests and 99 disposable integration/API/worker tests** passed. These use disposable PostgreSQL/Redis containers; they do not run against the local application database.
- Both services remain available on ports 3000 and 7014. The applied local schema migration was the explicit, separate migration action described above.

## Limits

Password changes, two-factor enrollment, live email delivery and destructive account administration were not performed on the existing personal account. Authorization, authentication/OTP and mutation cases also run in the backend's disposable integration suites. Passing these checks does not establish production deployment or every browser/role combination.

## Disposable workflow rerun — 13 November 2026

The current screenshot workflow follows public-profile discovery and explicit assignment consent. Setup enables discovery through the workspace owner's API and each test recipient's profile API. The manager searches each profile, selects it, and verifies two pending requests through the API and People tab. Both recipients accept through their own notification inbox. The test asserts the HTTP 201 acknowledgement, persisted accepted status through the manager's task-scoped request history, and task access. Task details list selected memberships even before acceptance; that field alone is not proof of consent.

The original workflow assertions remain: exact assignee memberships, execution permissions, starter-file bytes, required rejection feedback, resubmission, distinct captured evidence versions, review history, completed progress, metadata preservation, board placement, mobile overflow, move/delete with a final 404, and authentication recovery. The move/delete test now waits for the refreshed parent breadcrumb before sending its next revision-sensitive command. No automatic retries, relaxed assertions, or application/backend changes were introduced.

Start a fresh fixture for each complete run (Docker and the sibling backend's compiled `dist` are required):

```sh
npm run test:e2e:fixture
# In another terminal, after DISPOSABLE_BACKEND_READY:
NEXT_PUBLIC_API_BASE_URL=http://localhost:17014 NEXT_DIST_DIR=.next-e2e npx next dev --webpack -p 17000
# Once Next is ready, in another terminal:
E2E_OUTPUT_DIR=/tmp/archkalinga-current-e2e npm run test:e2e
```

`E2E_OUTPUT_DIR` is optional; its default remains `docs/qa/screenshot-workflow`. A temporary output directory preserves historical committed screenshots. Stop the frontend and fixture after running; the fixture cleans up its disposable containers.

Final verification: all nine full-workflow steps passed with zero browser errors, including the 390×844 mobile overflow assertion. All 86 unit/integration tests, mocked Chromium form-session checks, typecheck, lint, formatting, architecture, API compatibility and production build passed. The API check reported 124 typed adapters and 118 application operation integrations. Results and screenshots were written to `/tmp/archkalinga-current-e2e`.

Earlier attempts exposed outdated search/consent assumptions and the move/delete synchronization race. One attempt failed before the workflow with Chromium `ERR_NETWORK_IO_SUSPENDED`; another hit the real authentication throttle after redundant reloads. The final clean-fixture run used client navigation to the inbox and passed without retrying requests or disabling throttling. Live PDF/image rendering, every role combination and production deployment remain outside this rerun's coverage.
