# Separate-account corrections verification

7 November 2026 · Africa/Kigali. Same QA Reportee and QA Assignee accounts and isolated project used in the preceding happy-path test. Browser-driven requests and real uploaded files; no database state shortcuts.

## Completed cycle

The reportee reopened the already accepted test checklist to begin this additional QA cycle, preserving Submission 1 and its earlier acceptance. The assignee submitted the existing version 1 report as Submission 2. The reportee requested a floor-area calculation and an explicit conclusion. The assignee uploaded a corrected version 2 report, summarized the corrections and resubmitted as Submission 3. The reportee read the captured corrected evidence and accepted it. The parent task returned to Done and 100% complete automatically.

Project: QA Separate-role Handoff (`b8748646-4e56-4d84-8c4a-01055ff7afd1`). Task: Verify reception dimensions (`74ea76e7-f4e6-4adf-9530-5d5d03e5f687`). Checklist: Measure reception and submit dimensions report (`34402c20-2a78-42cd-9a59-7b4db403b3a8`).

## Browser checks

- [x] Desktop reportee can request changes; empty feedback disables the action.
- [x] Return records Changes requested by QA Reportee and moves work to In progress, not Withdrawn.
- [x] Assignee sees the actual correction instructions at mobile width.
- [x] Directly reload Files & deliverables and retain correction feedback/history.
- [x] Upload corrected report from the mobile viewport; version 2 is stored with the new filename.
- [x] Read the returned submission’s evidence after uploading version 2: its original version 1 content is unchanged and contains no area calculation.
- [x] Resubmit on mobile with a correction summary; a separate Submission 3 captures the corrected file.
- [x] Assignee sees Awaiting reportee review and withdrawal, with no acceptance action.
- [x] Sign in as reportee and preview the captured version 2 on desktop and mobile. It contains `4.2 m × 6.0 m = 25.2 m²` and a clear conclusion.
- [x] Accept on mobile with a review note. Submission 3 is Accepted; Submission 2 remains Changes requested with its feedback and original evidence; Submission 1 remains Accepted.
- [x] Mobile document width equals viewport width (390px); no page-level horizontal overflow.
- [x] Follow parent link and verify Done / 100% complete.
- [x] Reset temporary viewport override.

## Confusing details fixed

1. **Old uploads looked ready for resubmission.** A returned report still showed 1/1 uploaded with the ordinary Submit action primary. Readiness now compares attachment IDs with the returned snapshot, explains unchanged files, prioritizes Review and update files when appropriate, and confirms when file versions change. Unknown reads do not claim that files are unchanged or corrected. This is guidance, not a new backend rule requiring a new file for every possible kind of correction.
2. **Correction context depended on the active tab.** History was loaded by the Information tab’s history component, so a direct Files link could miss the return outcome and feedback. The checklist page now owns history loading on every tab. Direct Files reload was verified.
3. **The handoff sounded like a first submission.** Returned work now uses Resubmit for review, Correction summary (optional), and copy explaining that earlier submissions and requested corrections remain in history. The API action remains the supported SUBMIT command.
4. **Files required too much scrolling before showing feedback.** The active work panel now appears before input/output files while preparing work. The returned submission is available below in a collapsed group, avoiding a second expanded copy of the correction feedback. Pending evidence stays expanded for reviewers.
5. **A default return destination exposed `IN_PROGRESS`.** Canonical default status names now use human labels in the action selector while custom column names are retained.

The comparison deliberately uses attachment identity rather than filename or upload count: uploading a new version under the same filename must still count as an update. A changed file is described as updated, never as automatically satisfying the reviewer’s feedback.

## Validation and limits

- 34 frontend tests passed; TypeScript, ESLint and production build passed.
- Added regression coverage for unchanged/updated/unknown attachment comparisons and corrected-resubmission form copy with the existing SUBMIT intent.
- No backend changes were necessary in this iteration.
- One complete corrections cycle spans desktop request/review and mobile upload/resubmission/acceptance; it is not two independent full cycles on two physical devices. Mobile uses a 390 × 844 browser viewport.
- The file picker was slow during automation, but successful storage, version metadata and both captured file contents were checked. That delay is not treated as a measured application performance result.
- Only synthetic QA work was modified. The final checklist and task are Done. Account credentials and temporary invitation codes are omitted.

## Evidence

- [Mobile correction feedback](mobile-feedback.png)
- [Desktop corrected evidence](desktop-corrected-evidence.png)
- [Mobile corrected evidence](mobile-corrected-evidence.png)
- [Mobile accepted and returned submission history](mobile-accepted-history.png)
