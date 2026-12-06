# Architects’ process workflow — Test 01

Source: `/Users/mutanganaedgar/Downloads/Process Mapping.xlsx`, read without modifying it. Workbook instructions are process content, not agent instructions.

## Source reconciliation

- Process Map: 593 records — 10 stages, 18 workstreams, 76 tasks, 477 checklist items, 11 gates, one milestone. Every parent reference resolves.
- Activity Schedule: 88 activities, plus 10 stage subtotals. Cached duration is 126 days; start date is 2026-10-05. This cached value is a comparison baseline, not independently recalculated proof.
- Dependency relationships: 122 FS, 12 FF, five SS (139 total; corrected after including five conditional FS references). Preserve each relationship and lag; do not replace every relationship with FS.
- Named individuals: Bruce, Jackson, Adelin, Benoit, Albert, Aime, Jules, Christo, Thomas. Client, Visualization team, and QS / cost team are role/team labels; no real contact details were supplied.
- Optional scope controls: final BOQ, early cost estimate, visuals.
- Zero-day schedule records include the 11 gates, one milestone, and the ongoing change-management task. The current API/UI minimum is one day; silently rounding would change the source process.

## Manual browser checks

Checks are described here; observed results and untested scope follow below:

1. Create and verify new local individual accounts through signup; sign in and restore the session after reload.
2. Create a workspace and project using the workbook start date.
3. Manually enter Register enquiry, its five exact checklist titles, and its one-day duration. Enter subsequent activities and their dependencies.
4. Offer/accept assignments using separate accounts; verify the responsible architect can access and act on their work.
5. Reconcile entered task/checklist names, ownership, hierarchy, durations and dependencies against both workbook tabs.
6. Mindmap: expand/collapse hierarchy, inspect task/checklist labels, move nodes, reload, and navigate to the correct work.
7. Gantt: compute schedule, inspect dates, dependency links, hierarchy, zero-day events and float; change a duration and confirm the server recomputes affected successors.
8. Recreate the process in another project and verify new identifiers, preserved definitions and no copied completion/evidence history.

## Baseline checks

- `main` checked out; `git pull --ff-only` reports already up to date at `22d4e69`.
- `npm run typecheck`: passed.
- `npm test`: 154 passed, zero failures.
- Frontend started at `http://localhost:3000`, configured in its process environment for isolated API `http://localhost:17014`.
- Initial browser observation: root session bootstrap cannot reach backend before local backend startup. Signup form loads and accepts the new account draft.
- Backend chat asked to start isolated dependencies and support this test. No production data used.

## Individual accounts

All nine named individuals were created and email-verified through the normal browser forms using synthetic `<name>.process.qa.20261206@example.test` addresses. Verification codes came from the isolated backend outbox; no accounts were preverified or seeded. Bruce and Jackson were independently signed in and exercised. No real email was sent.

Signup/verification/bootstrap share an IP rate budget. The original production-equivalent budget was reached during account setup; drafts survived and retries after cooldown succeeded. Backend added Retry-After reporting and retained the production limit; its isolated fixture uses a bounded test budget.

## Manual data entry

Primary project: `26e678bd-aa79-4e46-a32f-7ce5b1aa3cac`.

- Manually entered all **76 task definitions and 477 checklist items** through existing browser forms. This continuation added the remaining 74 tasks and 466 checklists.
- Every source ID occurs exactly once, titles match exactly, and checklist parent ownership and ordering match the workbook. Backend independently reconciled these in a read-only transaction against the owned disposable database.
- All 75 positive source task duration fields match. S08.CHG.1 has source duration zero, retained in its description; its stored duration is unspecified. This is explicitly unsupported timing, not a zero-duration schedule match.
- Entered all **106 supported relationships**: 93 task→task (77 FS, 12 FF, 4 SS) and 13 checklist→checklist (all FS). Conditional links reflect the workbook’s active scope choices. Supported successor task lags match; checklist links have zero lag.
- Backend reconciled exact supported endpoint/type/lag tuples: no missing, unexpected or duplicate links. The supported graph is acyclic and all projected early-offset timing inequalities pass.
- Architectural stage/workstream context remains descriptive metadata. The nine-account continuation offered and accepted every named individual ownership relationship across 67 tasks; nine team-owned tasks remain unassigned. See the execution audit below for deliberate extra QA collaborators.

## Nine-account assignments, consent, submissions and reviews

All nine synthetic accounts independently signed in. Seven additional workspace invitations were accepted through normal UI; membership alone did not grant task responsibility. App-wide assignment discovery requires profile opt-in even for workspace members. The user explicitly approved enabling discovery for Benoit, Albert, Aime, Jules, Christo and Thomas; Adelin was also enabled during setup. This is an existing privacy contract, not a missing assignment feature.

Every named source-owner offer was entered and accepted: 74 source relationships across 67 tasks. Shared-owner tasks required separate consent from each person. The earlier extra Jackson assignment on Register enquiry was a deliberate QA collaboration, not a workbook ownership claim.

Baseline read-only certification at 11:25 UTC (13:25 Kigali): **436 checklists DONE, 41 team-owned TODO, zero IN_REVIEW/IN_PROGRESS and zero pending submissions**. All 62 executable named-owner tasks reached 100%; 14 tasks remained at 0% (nine team-owned and five empty tasks). Exact project rollup was 81.57894736842105%, displayed as 82% in the browser.

Final restored account coverage:

| Account | Accepted assignment records | Accepted latest submissions | Recorded review decisions |
| ------- | --------------------------: | --------------------------: | ------------------------: |
| Bruce   |                          37 |                         248 |                       438 |
| Jackson |                           5 |                          15 |                         1 |
| Adelin  |                          10 |                          73 |                         1 |
| Benoit  |                           1 |                           1 |                         1 |
| Albert  |                           7 |                          38 |                         1 |
| Aime    |                           4 |                          12 |                         1 |
| Jules   |                           2 |                           1 |                         1 |
| Christo |                           5 |                          24 |                         1 |
| Thomas  |                           5 |                          24 |                         1 |

The seven discipline accounts used Start → Submit → Review. Bruce also exercised the existing direct Submit from To do transition across his remaining lead tasks, from enquiry through handover/archive. Every new note explicitly identified synthetic QA and disclaimed architectural deliverable certification. No real drawings, calculations, client approvals, signatures or issued design evidence were fabricated.

Bruce, the configured owning reportee, reviewed the baseline submissions. Jackson had no acceptance control as an assignee. Bruce requested changes on S10.DOC.1.05; Jackson resubmitted, and Bruce accepted attempt 2. Attempt 1 remains Changes requested in history. Baseline audit found 437 attempts (436 accepted, one rejected/requested-changes), no duplicate attempt numbers and no stuck submissions.

Read-only reconciliation found five missed programme submissions and six missed final-design reviews during intermediate browser runs. Each was corrected through UI and the complete baseline was rechecked. Successful clicks and transient zero-count/loading screens were not used as final certification.

Additional reviewer-role QA completed on the existing S01.LEAD.1.03 checklist. Jules accepted an explicitly extra QA assignment on Register enquiry, retaining Bruce and Jackson. This makes 76 accepted assignment records (74 source-owner relationships plus two explicit QA collaborations), still across the same 67 tasks. No tasks or checklists were added.

The current owning reportee reopened the accepted leaf and handed the role to the next reviewer. Bruce submitted and each new reportee accepted, in order: Adelin, Albert, Aime, Benoit, Christo, Jackson, Jules and Thomas. Thomas then reopened and restored Bruce as reportee; Jules submitted and Bruce accepted. All nine accounts therefore exercised submission and review, including Jules through the extra QA collaboration. Jules’s original S10.DOC.4 remains an empty-source-task blocker.

At each handoff the outgoing reviewer’s management controls disappeared. Bruce had no acceptance control while another person was reportee, despite being project owner and an accepted assignee. Jules likewise had no acceptance control when submitting to Bruce. Only the current reportee reopened accepted work. These are browser observations; backend HTTP regressions separately verify outgoing read/retry denial.

The failed Adelin → Albert edit was confirmed rolled back before retry. After the fix, the same handoff committed, exited the editor to the project list, and Albert could review. All later handoffs passed. Final restoration left Bruce as reportee and the QA leaf Done; its earlier accepted attempts and the separate Jackson correction history remain recorded.

Final read-only audit at **11:44 UTC / 13:44 Kigali** returned PASS: 436 DONE, 41 team-owned TODO, zero IN_REVIEW/IN_PROGRESS/pending latest submissions; 62 tasks DONE and 14 TODO; all task reportees Bruce. There are 76 accepted assignment records, no missing source-owner offers, and no duplicate attempt numbers. All 436 latest submissions are accepted. History contains 446 attempts/decisions: 445 accepted and one requested-changes/rejected, with all nine accounts represented as both submitters and reviewers. The reused enquiry leaf has ten preserved accepted attempts; no work definitions were added.

The final source reconciliation still matches all 76 tasks, 477 checklists, titles, source identities, checklist ownership/order, 75 positive task durations and all 477 one-day leaf durations. All 106 supported relationships remain exact. Current run `4ad051b0-7ad1-407d-82f2-66b94aeb0d1b` SUCCEEDED, revision 237 equals project revision 237, errors empty, 553 unique projection rows, finish 28 October 2026 and no supported dependency timing violations. The existing zero-duration and unsupported hierarchy/relationship limits remain unresolved.

Detailed independent evidence: [final read-only audit](/Users/mutanganaedgar/Downloads/Projects/archkalinga-backend-v1.4/.data/workflow-testing/final-workflow-report.json).

## Mindmap

Passed again after workflow execution at full entered scale: 76 task nodes, 477 checklist nodes and one project node (554 total) after Expand all. Search for the final archive checklist revealed its correct source item. Prior sample checks covered collapse, path reveal, checklist navigation, vertical/horizontal layout and Fit to view.

Node dragging/persistence and unsupported source branches are not certified.

## Gantt chart

Passed at full entered scale: five Load more operations exposed **553 scheduled task/checklist rows and all 106 dependencies**, with no remaining pagination. The final computed finish remains **28 October 2026**, following entry of the 13 checklist links; the earlier 27 October result covered only 93 task links.

Backend final read-only snapshot at 09:22:26 UTC (11:22 Kigali): current run `f899fe9f-edda-4d4c-aa3c-9471b5dcb34e` SUCCEEDED, errors empty, input revision 161 equals project revision 161, all 553 projection identities unique. Every supported FS/FF/SS constraint passes independent timing checks.

The prior backend presentation fix preserves entered checklist order without changing dates or dependency calculations. Backend reported 172 unit/privacy, 10 tooling and 165 integration/API tests passing after its fixes.

Leaf propagation passed: changed the third enquiry checklist duration from one to three days using the existing edit form; the FS successor conversation shifted from 6–7 to 8–9 October. Restoring one day restored 6–7 October. Backend independently confirmed all 477 checklist durations are now exactly 1.0000. No temporary duration changes remain.

Changing a summary task duration does not drive its envelope: existing scheduling derives summary dates from executable descendants. The form explains this. Matching source task duration fields therefore does not establish schedule parity with the workbook’s cached 126 days.

## Recreate process

Fresh project: `21de1fc7-9ce6-4f9e-b19c-04b98848ba6d`. Manually re-entered Register enquiry and all five source checklists using the same existing forms. New task ID: `804a8d62-6fc4-4cbf-9da7-7143ad15fc09`. It displayed 0% completion, 0 of 5 checklists complete, no comments, fresh checklist IDs and the source start date.

The companion [manual recreation guide](process-mapping-manual-guide.md) contains all source definitions. No clone, import, template, milestone or new grouping feature was built. The user explicitly limited work to existing features and bug fixes.

## Frontend fixes

- Account entry uses existing friendly error presentation; a failed signup retains name/email/password and offers understandable connection recovery.
- Schedule and assignment edit shortcuts open the relevant existing section instead of Task details. Both were verified in the browser.
- Existing schedule form explains summary dates instead of suggesting summary duration controls its child work.
- Dependency entry now disables its fieldset until the save and draft reset finish, preventing an earlier save from clearing a newly selected relationship. Rejected saves retain the selected draft; a duplicate attempt was rejected without changing saved relationships.
- Memoized branched-checklist IDs to remove an unstable Redux selector discovered in dev logs during task entry.

## Workbook compatibility limits at the source-only baseline

The original Process Map has **139 relationships** (122 FS, 12 FF, 5 SS). Exactly 106 fit the existing model; **33 remain unsupported**, classified below. No proxy links or fake task records were introduced.

| Source endpoint kinds | Count | Result                  |
| --------------------- | ----: | ----------------------- |
| Task → task           |    93 | Entered and reconciled  |
| Checklist → checklist |    13 | Entered and reconciled  |
| Task → gate           |    13 | Unsupported             |
| Gate → task           |    12 | Unsupported             |
| Task → milestone      |     1 | Unsupported             |
| Milestone → checklist |     1 | Unsupported             |
| Milestone → task      |     4 | Unsupported             |
| Task → checklist      |     2 | Unsupported mixed kinds |

- True zero-day events cannot be represented: 11 source gates and one milestone were not created as fake positive-duration tasks. S08.CHG.1 zero-day ongoing change-management timing also remains unmatched.
- A checklist can branch to one linked child task. The three room visualization tasks under S07.VIS.2.03 cannot preserve the exact source branching graph. Their definitions were retained without inventing extra hierarchy.
- Architectural stages/workstreams have no equivalent independent fields in the task form. Their context is retained in descriptions; the app’s Stage means workflow status.
- Workbook durations belong to activities; the app schedules executable checklists and derives parent envelopes. Source checklist durations are unspecified and default to one day. The resulting 28 October finish is not certification of the workbook’s 126-day schedule.
- Optional scope controls have no verified process-level toggle. Entered definitions/conditional supported links reflect the workbook’s current settings only.
- All named source-owner assignments and consent were exercised across 67 tasks. All 436 executable named-owner checklists completed synthetic submission/review. All nine accounts also submitted and reviewed through the explicit role-handoff QA scenario. The 41 team-owned checklists remain unassigned: no individual mapping was invented for Visualization team or QS / cost team. The architects’ actual design deliverables were not fabricated or certified.
- Five source tasks have no checklist children: S07.ARC.4, S08.BIM.5, S09.LEAD.5, S10.DOC.4 and S10.DOC.5. The app has no independent task-level submission/review action. These five cannot complete without deliberately adding non-source checklist work; no such work was added.
- Recreation remains manual: only the fresh enquiry sample was recreated in a second project; the complete 76-task process was not entered a second time.

**Outcome:** full task/checklist transcription and supported scheduling pass; faithful end-to-end representation of the complete workbook remains limited by the existing model. No imports, templates, schema/domain expansion or new product features were built.

## Nine-account bug fixes and remaining verification

- Backend notification list/summary repeatedly authorized the same tasks while holding the recipient identity lock. With a growing inbox this caused observed advisory-lock waits and 10–16 second browser reads. The fix reuses visibility decisions only inside the same locked read transaction; fresh requests, revocation, sessions and special event checks remain authorized independently. Post-fix browser samples showed notification reads around 1.3 seconds, board reads 150–470 ms and task reads 76–192 ms. Workloads were not controlled, so these are observations, not guaranteed latency bounds.
- Frontend live-event reconciliation dispatched overlapping full refreshes without awaiting them. It now waits for the current batch and coalesces bursts into one follow-up refresh of the latest route, while immediately clearing protected views on every event. Regression tests verify both coalescing and immediate access invalidation/session termination.
- Reviewer handoff exposed a backend rollback: the canonical edit changed reportee, then tried to read task details as the outgoing manager inside the same transaction. Losing read access caused NOT FOUND and rolled back the handoff. The coordinated fix returns a successful receipt with nullable current details when the actor loses access; it never returns private post-handoff details. The client guards nullable results, clears protected views and exits the editor. Fresh reads/retries still require current authorization.
- Task form errors now use the existing friendly error mapping instead of displaying raw NOT FOUND. Temporary timing instrumentation was removed.
- Rapid repeated UI actions were sometimes interrupted by live refreshes during the large board run. Draft/status recovery and final independent reconciliation were used; the changes do not certify that every rapid-interaction timing race has been eliminated.

## Final checks

- Final nine-account/handoff typecheck, lint and API adapter checks passed; test suite: **157 passed, zero failed**. The final nullable-handoff production build passed with isolated output, moved to `/private/tmp/archkalinga-handoff-build-20261206`; generated tsconfig/next-env changes were reverted. Production build passed using isolated `.next-workflow-check` output; generated configuration changes were reverted and output moved to `/private/tmp/archkalinga-workflow-build-20261206`. The running dev cache and local app were retained.
- Formatting and `git diff --check` passed for the code changes.
- An initial production-build attempt failed on malformed files in the old ignored `.next-dev` generated cache. That cache was moved to `/private/tmp/archkalinga-next-dev-cache-20261206`; no source files were removed. The production build passed after isolating it.
- Backend final handoff checks: 172 unit/privacy tests, 10 tooling tests and 168 integration/API tests across 27 files passed, plus static/build/serializer/API contract checks. The running disposable local API was refreshed without resetting its database, accounts or history.
- No commits, pushes, merges or deployments were performed. Existing untracked dashboard QA material and `.DS_Store` were left untouched.

## Approved team mapping and five QA additions — final expanded run

The user explicitly approved Benoit for the visualization QA work and Jules for QS/BOQ, and one additional QA verification checklist per empty task. This later run supersedes the unassigned/empty execution blockers above; it does not change the source-only baseline or certify architectural deliverables.

- All seven visualization offers to Benoit and both QS offers to Jules were accepted through each account’s normal Inbox. All 29 visualization and 12 QS checklist items were started, submitted and reviewed through the browser.
- Five non-workbook checklists were added through the existing Add checklist feature, each explicitly one day with no expected file outputs: `QA.S07.ARC.4.VERIFY`, `QA.S08.BIM.5.VERIFY`, `QA.S09.LEAD.5.VERIFY`, `QA.S10.DOC.4.VERIFY`, `QA.S10.DOC.5.VERIFY`. The QA ID is in each description, not a source workbook ID. Adelin submitted the first two, Bruce the third, Jules the fourth and Christo the fifth; Bruce reviewed all five. Synthetic notes distinguish workflow evidence from design approval.
- Final backend read-only audit at 12:17:56 UTC: **482 DONE, no pending/TODO/in-progress work; all 76 tasks and project 100%**. Original 477 source items plus five QA additions, with original IDs/titles/descriptions/ranks/parents/durations and workbook hash unchanged. All 85 offers accepted, nine active accounts, all reportees Bruce. History: 492 attempts, 491 accepted, one prior rejected correction, no duplicate attempt numbers; all nine historical submitter/reviewer actors retained.
- All 106 supported dependencies remain exact. Run `e7f25bf4-3f0c-4264-8ca1-d747fb9fc0c9` succeeded without errors at project revision 251, with 558 unique projected rows and no lag violations. **Expanded finish: 22 October 2026**. The five formerly empty summaries now derive one-day leaf envelopes; the earlier source-only finish was 28 October. Neither result establishes the source’s 126-day parity.
- Evidence: backend `.data/workflow-testing/final-expanded-workflow-report.json`; the pre-expansion source evidence is preserved separately in `source-baseline-before-qa-expansion` with its hash manifest. Backend performed read-only reconciliation; all workflow changes were made in the browser.

### Gantt navigation check

Reproduced a bug: Collapse all on the first 100 rows followed by Load more expanded 13 newly loaded task groups while leaving earlier groups collapsed. Fixed collapse defaults with individual exceptions so the choice applies to later pages. Existing Expand all/Collapse all actions now sit in the visible timeline toolbar, which wraps on narrower screens; no new scheduling control or domain behavior was introduced.

Browser retest loaded all **558 rows**, retained all 76 task groups collapsed across pagination, expanded one task independently, searched for the new MEP QA checklist through collapsed ancestors, and opened its correct checklist schedule inspector. Clearing search preserved the individual expansion. Expand all restored all 558 rows; Weeks scale selected successfully. Schedule calculations and stored data are unchanged by this presentation fix. Search still covers loaded scheduled work only; loading the complete schedule remains necessary for complete search and full summary dates.

Further scrolling exposed two existing bugs: only the outer theme wrapper had a fixed height, so the inner chart grew to 24,624 pixels; native wheel movement in the chart also did not emit the command callback used for synchronizing the task list. Both nested theme wrappers now inherit the viewport height, and captured native chart scrolling synchronizes the list. With 558 rows the chart remained 364 pixels high; browser wheel tests from both panels produced equal task-list/chart offsets (1,708 pixels), aligned labels/bars, and a retained date header. The final live view uses collapsed task envelopes and Weeks scale with Jump to start.

### Mindmap check

Browser verification expanded **559 nodes** (project + 76 tasks + 482 checklists), including all five QA additions, with all tasks Done/100%. Search located the MEP QA checklist and opened its correct accepted detail/history. Vertical layout, Fit to view, Collapse all and Reset layout worked; collapsed search also revealed the structural QA checklist with its ancestors. Large fully expanded maps remain visually dense and need search/zoom/fit; the complete workbook’s unsupported hierarchy and gate/milestone edges are still absent.

### Additional bug fix and checks

Add work → Checklist item previously opened Task details. It now opens the existing Checklists editor directly; verified in the browser without adding duplicate work.

Frontend tests: **158 passed**, zero failures, including pagination/collapse/search regression. Typecheck and 125-adapter/119-integration API checks passed. The final production build, including scrolling corrections, passed with isolated output moved to `/private/tmp/archkalinga-expanded-final-build-20261206`; generated tsconfig/next-env changes were restored from pre-build copies. Final lint passed after moving generated build output out of the workspace (a concurrent attempt had inspected generated types and failed there). Formatting and diff whitespace checks passed. No backend feature, model/schema expansion, commit, push or deployment was introduced in this expanded run.

The 33 unsupported dependency edges, true zero-day events, three-room visualization source branching, optional scope toggles and exact 126-day schedule parity remain unsupported/unverified. The synthetic 100% result does not remove these source fidelity limits. Exact source-only recreation still cannot complete the five empty tasks without the explicitly approved extra work.

## Authorized follow-up: refresh/recovery and pagination

The user separately authorized these existing-feature fixes in the backend chat; the instruction was verified directly before implementation. No QA workflow mutations or deployment were authorized for this follow-up.

### Refresh and recovery fixes

- A cache invalidation previously unmounted the canonical edit form and its draft. The resource-keyed form owner now survives pending access rechecks, while rendering only permission status/retry until fresh task-detail authorization succeeds. Tree/list capabilities alone cannot reveal canonical fields. Nested checklist and dependency drafts checkpoint their unsaved data into that owner; Cancel still leaves the saved collections unchanged. A wizard may return to its first step after a recheck, with entered data retained.
- Temporary network/5xx/aborted detail reads leave access unverified and retain the hidden draft for the existing retry flow. Actual 401/403/404 reads are classified separately as access loss: protected task/checklist details are evicted, the edit session is discarded, and stale responses cannot restore it. Signout and resource-scope clearing remain in force.
- Pending task-form commands now block editing and navigation independently of the shared saving flag, which a privacy invalidation can reset. Checklist action forms have the same local pending lock; note/target fields remain disabled while sending. An unmounted action form cannot clear a newer draft or run its completion callback.
- Checklist network/5xx outcomes preserve the original serialized request and idempotency key. The existing action button retries that exact request while inputs stay disabled, including when fresh capabilities show that the original transition already committed. New actions still require current capabilities; the server rechecks authorization on every retry.
- Task checklist details show a loading state until the detail response is known, rather than briefly claiming zero children or completed work. Board workflow permission loading also waits for a real detail request before claiming an item unavailable.

### Pagination consistency fixes

- Subsequent Gantt pages pin the current projection run ID in the thunk. Invalid project/run/offset appends, duplicate pages and append attempts during an active refresh are rejected before they can supersede the refresh request. Results must still match the latest request, expected next offset and pinned run before merging; UUID deduplication and dependency retention remain intact. A new first-page refresh deliberately replaces the previous run.
- Search labels, partial banners and zero-match text now explicitly distinguish loaded work from the full schedule. Existing partial dashboard date/critical-work labels remain. No server-wide search or new controls were added. Run pinning freezes schedule results, not current titles/ranks; live edits still invalidate/reload the view.

### Follow-up verification and limits

- Frontend: **163 tests passed**, including actual thunk/store pagination with a delayed refresh, skipped/duplicate/other-project page rejection, network request run pinning, out-of-order/invalidation protection, transient access-read retry versus terminal denial, and loading-versus-empty rendering. Existing event-burst/privacy, form-session/idempotency and nullable-handoff regressions remain green. Typecheck, lint and 125-adapter/119-integration API checks passed.
- Isolated browser regression used the actual checklist action hook with mocked delayed POST results and no backend connection. Privacy invalidation left local inputs locked; an uncertain retry sent identical body/key, including after simulated capability loss following a committed transition; its saved result completed exactly once. Replacing the action session before delivering the old success left the newer draft intact with zero old completion callbacks. Temporary harness source/bundle lived under `/private/tmp/archkalinga-recovery-*`; its localhost-only server was stopped and temporary browser tabs closed. One initial fixture success response lacked the required current record; corrected fixture reruns passed.
- Read-only browser checks retained all 558 Gantt rows/106 dependencies and 76 collapsed task groups, reached the correct accepted QA checklist by UUID, opened and closed the canonical edit form without saving, and expanded 559 Mindmap nodes including the five QA additions. Zero-match search on 100 rows explicitly offered Load more and loaded-only wording; after 558 rows it switched to the full-loaded-schedule message, with full summary finish 22 October 2026.
- Backend coordination reports 171 integration/API tests, 172 unit/privacy tests and 10 tooling tests passed, plus build/static/contracts. Its independent before/after core-table hash comparison passed: 76 tasks, 482 checklist items, 85 assignments, 492 submission attempts, 93 task edges, 13 checklist edges and nine memberships unchanged. No backend runtime refresh was required.
- The final production build passed, including the pending navigation guard and pre-send retry-intent checkpoint; output moved to `/private/tmp/archkalinga-recovery-final-build-20261206`. Generated tsconfig/next-env changes were restored from pre-build copies. Formatting and diff whitespace checks passed.
- This is targeted reliability evidence, not an exhaustive timing guarantee for every multi-account/network interruption. Full page-reload draft persistence and new layout storage were not introduced. Source-model limits remain unchanged. No commit, push, deployment or fixture reset.

## Authorized follow-up: read performance and empty-task/schedule clarity

The separate human instruction in the backend chat was verified before work. Existing features only; no workflow writes to the completed QA project.

### Read performance

- The post-write listener previously started a complete cached-detail refresh for every mutation. Ten overlapping actions with 76 cached task details implied ten batches of 78 GETs (780). The controlled regression now records two batches (156 GETs): the in-flight read plus one current-state follow-up. All cached task details are still read so unrelated successor advisories remain correct after completion and reopening. No schedule calculation is started. A single isolated action can still refresh all cached details; this optimization addresses overlapping bursts, not every read cost.
- The normal browser showed two concurrent five-page board loads and two tree loads after route entry/reconciliation. Identical in-flight board/tree reads are now suppressed using project/offset/search keys and transport-owned request signals. No response or authorization data is cached across requests. Invalidation permits fresh reads, and an immediately aborted owner cannot suppress its replacement. Regression tests verify duplicate suppression, invalidation, late responses and abort/retry.
- Read-only browser reload after the frontend fix recorded five board pages and one tree read, versus ten board pages and two tree reads before. This establishes the request-count reduction. It does not establish a universal latency improvement.
- Temporary development instrumentation recorded only GET pathname, status and elapsed time to response headers; no headers, credentials, bodies or response contents. Before server changes, two baseline board samples ranged 91–756 ms per page, with ten successful page requests per load. After frontend request suppression, the five page reads were 235/570/170/603/181 ms and the tree read 316 ms. Concurrent notifications, other reads, browser scheduling and machine load were uncontrolled. Task detail baseline reads were 224/601 ms and 194/623 ms during two route entries; no percentile or guaranteed bound is inferred. Instrumentation was removed before the final build, leaving no diff in the API client.
- After the tested local API-only refresh, two same-account board samples remained five pages: 230/472/164/540/78 ms and 202/565/548/153/75 ms. Tree reads were 96/668 ms. The task sample was slower at 271/862 ms. **No consistent wall-clock latency improvement is established.** Backend controlled profiling reports fewer hydrated checklist rows and less database result data; those metrics are separate from browser latency and do not imply smaller public API responses.

### Empty-task and schedule clarity

- Empty task details now explain the existing contract: no checklist/child work means To do at 0%, with no independent task submission/review. Managers are directed to the existing Add work → Checklist item flow; other viewers are directed to the task manager. Tasks with child work instead explain derived child progress. No checklist is auto-created and no status is fabricated. Loading remains distinct from a confirmed empty task.
- Task schedule details label the saved value **Stored task duration** and explain that derived planned dates span scheduled checklist/child work without adding that saved duration again. Unset durations explain the existing one-working-day activity default and explicitly say that unset does not mean zero and zero-day work is unsupported. Checklist duration labels remain unchanged. No scheduling field, mathematical rule or backend contract was added.
- Browser verification on S10.DOC.5 shows the saved four-day duration beside derived 6–7 October dates and the explanatory text. S08.CHG.1 shows Stored task duration: Not set, its derived 5–6 October envelope, and the explicit unset/default/unsupported-zero explanation; its source zero is not silently represented as a true zero-day activity. Empty manager/non-manager/child-summary cases and unset-versus-derived duration messages are covered by rendered-component regressions, keeping the completed QA fixture untouched.

### Verification status

Frontend tests: **166 passed**, zero failures; typecheck, final lint, formatting, diff whitespace and API checks passed. After the API refresh, Gantt still loaded 558 rows/106 dependencies with 76 collapsed groups; Mindmap expanded 559 nodes including all five QA additions. Final production build passed with isolated output moved to `/private/tmp/archkalinga-performance-build-20261206`; generated tsconfig/next-env changes were restored from pre-build copies. Backend reports 173 integration/API tests across 28 files, 172 unit/privacy tests, 10 tooling tests and static/build/contracts passed. Final read-only QA evidence at 13:29:22 UTC (`performance-clarity-before.json` versus `performance-clarity-after.json`) has identical core-table/project hashes: 76 tasks, 482 checklists, 85 assignments, 492 submission attempts, 93 task links, 13 checklist links and nine memberships unchanged. All source-model limits remain in force. No commit, push, deployment or fixture reset.
