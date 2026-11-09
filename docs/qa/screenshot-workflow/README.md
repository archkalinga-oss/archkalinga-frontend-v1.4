# Screenshot workflow verification

9 November 2026 · Africa/Kigali

The supplied screenshot was treated as a use-case sketch, not as instructions embedded in an attachment. The implemented task contract and current backend capabilities govern the workflow.

## Scope and results

Chromium exercised the production frontend against a real NestJS API, fresh Testcontainers PostgreSQL and Redis, and synthetic John/reportee, Joseph/assignee and Dev/assignee accounts. Existing application data and the services on ports 3000/7014 were not changed.

| Screenshot use case                       | Verified behavior                                                                                                                                                                       |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Define task work and assign people        | John creates one task with Joseph and Dev as assignees, its checklist, deliverable definition, duration and starter upload through one form/save.                                       |
| Open assigned work                        | Joseph opens the task and checklist; manager-only editing controls are absent.                                                                                                          |
| Understand requirements and starter files | Joseph sees the output requirement, previews the starter text and downloads bytes identical to the original upload.                                                                     |
| Start work and submit                     | Start work moves the checklist to In progress. Uploading and submitting moves it to In review; submission does not mark the task complete.                                              |
| Reportee requests corrections             | John previews captured evidence. Request changes requires feedback and returns work to In progress.                                                                                     |
| Assignee responds                         | Joseph sees the feedback, uploads a new version and resubmits with a correction summary.                                                                                                |
| Reportee accepts                          | John previews the corrected evidence and accepts it. The checklist completes and the backend task percentage reaches 100.                                                               |
| Assignee sees acceptance                  | Joseph sees the accepted result and history, without an unauthorized Reopen action.                                                                                                     |
| Preserve reviewed evidence                | Attempt 1 remains rejected with `ceiling-v1.txt`; attempt 2 is accepted with `ceiling-v2.txt`. Attachment identities differ.                                                            |
| Edit task metadata safely                 | Changing the task title through the shared editor preserves the accepted checklist and starter-document snapshots, including their revisions.                                           |
| Shared board/detail views                 | The same checklist appears in the actual Done column, linked to the edited task.                                                                                                        |
| Task movement and deletion                | John moves a separate empty task under another task, then deletes only that empty task through explicit actions. The API returns 404 afterward.                                         |
| Mobile use                                | The accepted checklist and evidence controls render at 390px without page overflow.                                                                                                     |
| Temporary session failure                 | A deliberately simulated 429 during bootstrap shows a retry state instead of a false sign-in state. Retry contacts the real service; an anonymous session then correctly shows sign-in. |

Task status and progress remain derived from checklist work. The screenshot's notion of moving work to Done is implemented through the reportee's explicit acceptance action, not a free task-status edit. No email-only task creation, alternative hybrid interface, materials module or unrelated draft features were added.

## Issues fixed while checking

- Replaced task-form “package” language, internal identifiers and generic action feedback with plain descriptions of the task, result and next person’s action.
- Added specific recovery messages for protected definitions, reportee authority, branch work, unavailable files, invalid dates/dependencies and temporary connection failures.
- Corrected session restoration: temporary rate limits and network failures no longer masquerade as an expired session or clear credentials. The user gets **Retry connection**.
- Corrected the deletion confirmation. The backend permits deletion only of empty tasks; the UI no longer claims that it deletes child tasks. Confirmation buttons now name their actual action.
- Fixed mobile evidence layout so filenames get a full row rather than being squeezed vertically beside preview/download buttons.

A development bundle arrived truncated in a fresh test session. The final verification used the production build and completed with zero browser JavaScript errors. This was not counted as a successful development-mode check.

## Evidence

Machine-checked results: [results.json](results.json).

- [Task review](task-review.png)
- [Assignee files](assignee-files.png)
- [Request changes](request-changes.png)
- [Assignee acceptance and history](assignee-accepted.png)
- [Completed task](completed-task.png)
- [Done column](completed-board.png)
- [Mobile accepted checklist](mobile-accepted.png)

## Reproduce

Requires Docker, Chromium for the pinned Playwright development dependency, and the sibling backend compiled into `dist` with its test dependencies installed.

1. Run `npm run test:e2e:fixture`. It creates its own containers, migrates only that fresh database and writes temporary synthetic credentials with mode 0600. Wait for `DISPOSABLE_BACKEND_READY`.
2. Build the isolated frontend: `NEXT_DIST_DIR=.next-e2e NEXT_PUBLIC_API_BASE_URL=http://localhost:17014 npm run build`.
3. Serve it in another terminal: `NEXT_DIST_DIR=.next-e2e node node_modules/next/dist/bin/next start -p 17000`.
4. Run `npm run test:e2e`.
5. Stop the two test servers. Testcontainers owns and cleans up the disposable database/Redis containers.

Ports 17000 and 17014 must be free. The end-to-end driver uses normal in-app navigation for repeated handoffs, and does not disable the backend authentication throttle.

## Limits

File bytes use an in-memory storage adapter inside the disposable API process; real S3 and email delivery were not exercised. The business API, authorization, database transactions, scheduling and file HTTP routes are real. The transient 429 case is explicitly simulated at the browser request boundary. These results establish the listed scenario, not every role combination, notification delivery, branch date-window case or production deployment.

Final checks: all 60 frontend tests, the production Chromium scenario, TypeScript, ESLint, API coverage, changed-file formatting and the standard production build passed. The final browser run had zero JavaScript errors. The disposable servers and containers were stopped afterward; only the pre-existing Redis container remained. Temporary synthetic credentials were removed.
