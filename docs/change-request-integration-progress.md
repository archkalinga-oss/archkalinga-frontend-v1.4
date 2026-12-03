# Change-request frontend integration

Completed 2026-12-03. Scope: change-request UI, related immutable task links, request notification labels, and focused verification. Unrelated local dashboard QA files and Finder metadata were preserved.

## Result

The frontend implements the final backend handoff copied to `docs/change-request-frontend-handoff.md`. There is one task-only request UUID moving through reportees and back to its original requester. Actions are enabled exclusively by the detail response's uppercase capabilities. Specialist/checklist-origin controls and the former lifecycle were removed.

Implemented:

- Six business statuses and all nine permitted commands, each requiring an explanation.
- Task/project lists with search, status/task filters, sorting and pagination; existing single-request navigation remains.
- Original requester, current responsibility, recorded reportee route, latest explanation, closure reason and required/contextual linked work.
- Conversation/files plus immutable History from the authorized, paginated project activity projection. Authorized existing project members resolve person labels; unavailable people use a neutral fallback.
- Optional request links in ordinary/branch task creation, direct required/context creation from a request, immutable edit display and request refresh after linked creation. Request decisions do not complete executable task work.
- Returning reportees can require local work or close without an accepted resolution when their capabilities permit it.
- Request-specific notification labels distinguish solution acceptance from accepted task execution.

## Recovery and privacy

Command/message drafts live in a React session above invalidated response panels, keyed by authenticated user + project + request. Unsent creation drafts and retry identities are keyed by authenticated user + project + task. Signout/account replacement and project changes clear creation drafts; request draft sessions remount for a different identity or request. Drafts contain user input only, not retained server response snapshots.

Known revision/work/authority conflicts refresh detail and require review; commands are never automatically replayed against a newer revision. Live revision changes preserve the explanation and disable submission until explicit acknowledgement. Unchanged write intents reuse their key. Read/action authorization failures clear obsolete response data. Selected attachments and message drafts survive panel refresh within the active request session.

## Actual browser verification

Using the real isolated frontend and compiled backend:

1. An accepted assignee created a task-only request; no checklist-origin or specialist controls appeared.
2. The same request moved first reportee → middle reportee → root. An unvisited root received the unavailable/no-access boundary. Former responsible actors lost actions after each handoff.
3. The first reportee created required work and a checklist through the task wizard. The request refreshed its revision/status and displayed the unfinished blocker. Root could not propose an answer while work was incomplete, including after escalation.
4. That browser-created work completed through normal HTTP SUBMIT/ACCEPT operations. Root then proposed; middle and first reportees each passed the answer down; only the original requester accepted it. This split between browser interaction and normal HTTP execution is intentional and recorded.
5. Reopening retained required work and earlier history. Explicit takeover was required after a live reportee replacement. Closure kept its reason and remained distinct from accepted resolution.
6. A posted comment retained workflow status/revision and survived live refresh. Closed requests retained conversation and disabled new messages/files.
7. A concurrent revision preserved the command explanation, blocked unreviewed submission, and required acknowledgement. An unsent creation draft survived live invalidation; signing out and switching accounts showed an empty draft.
8. On the final backend build, a receiving reportee saw REQUIRE_WORK/CLOSE with PASS_DOWN/RETURN. REQUIRE_WORK posted successfully and displayed the required-work blocker.
9. The final History tab displayed the original REQUIRE_WORK, ESCALATE, PROPOSE_RESOLUTION and TRANSFER explanations. Project request search/empty-state/status/task filtering worked.
10. Mobile request detail was checked at 390 × 844 with no horizontal page overflow. Browser viewport overrides were reset.

Evidence: `docs/qa/change-request-integration-2026-12-03/browser-results.json`, `history-desktop.jpg`, and `request-mobile.jpg`.

## Automated and compiled HTTP verification

- All 140 frontend tests pass, including capability authority, six statuses, conflict review, immutable task-link hydration, draft preservation/data invalidation, account clearing and request notification semantics.
- Production build, TypeScript, warning-free source/scripts ESLint, formatting, feature architecture and whitespace checks pass.
- API check verifies 125 typed adapters and 119 application integrations against the backend OpenAPI.
- `scripts/e2e/change-request-http.mjs` passes ten grouped live checks in a fresh disposable environment: reportee-origin routing to a parent; three levels and outsider/unvisited-ancestor denial; required versus context completion and immutable links; actual frontend JSON/base64 and multipart message thunks with exact binary comparison; receiving-reportee local required work; pass-down/return/requester acceptance/reopen/close; conflicting decisions; obsolete command rejection; explicit takeover; immutable explanations and list/activity privacy after reportee changes.

File transport verification used the actual frontend thunks over live HTTP, including 9-byte JSON/base64 and 70-KiB multipart files. The native browser file chooser and all browser download UI paths were not separately automated. Notification presentation/targeting is covered by frontend tests; provider delivery remains backend verification, and no real provider was contacted. These are verification boundaries, not identified integration defects.

## Defects found and resolved together

- Frontend: live authorization invalidation remounted panels and lost drafts. Fixed draft ownership/scoping, while retaining response invalidation. Browser and focused tests confirm preservation, explicit review and account isolation.
- Backend: immutable request activity returned null command reasons. Reported to the backend chat; the existing authorized activity projection now returns original explanations. The backend also corrected request participant filtering before activity/list pagination, including returned requests after reportee replacement. Fresh HTTP and browser verification passed against the corrected compiled build.

No remaining known frontend/backend contract defect was identified in the verified scenarios.

## Reproduction and cleanup

1. Build the backend in its own repository first.
2. Start `node scripts/e2e/change-request-fixture.mjs`. It creates PostgreSQL/Redis through Testcontainers, migrates only that disposable URI, uses test email and in-memory storage, seeds participants and writes a private temporary fixture file.
3. For browser checks, start `NEXT_PUBLIC_API_BASE_URL=http://localhost:18014 NEXT_DIST_DIR=.next-e2e npx next dev --webpack -p 18000`.
4. Run `node --import tsx scripts/e2e/change-request-http.mjs` once per fresh fixture. It intentionally changes the seeded reportee at the end. Optional `--history-browser-prep` prepares the seed request for History inspection after that suite. `--complete-browser-work` is for the preceding browser-created required-task scenario.
5. Stop the fixture process normally; its signal handlers close the app and stop its own containers.

Only frontend-owned disposable services on 18000/18014 were used and stopped after verification. Temporary isolated Next output and automatic TypeScript/Next environment edits were cleaned up. No application database migration, deployment, real email, or bucket mutation occurred.
