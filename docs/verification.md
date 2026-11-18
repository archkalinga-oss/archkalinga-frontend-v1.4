# Actual coverage and verification

Current follow-up: [workflow verification and refinement](qa/workflow-verification-2026-11-16/verification.md). This records 125 frontend tests, the observed review cycle, API checks, fixes and the browser permission boundary.

Latest workflow update: [16 November 2026 verification](qa/workflow-simplification-2026-11-16/verification.md). This records the current contract changes, 115-test suite and disposable-backend browser check. The dated baseline below is historical and its gap list is not the current implementation inventory.

## Historical baseline

28 October 2026. **Incomplete implementation; not release-ready.** A passing build does not establish complete product behavior.

## Implemented code

- Next 16.2.4 App Router, React 19.2, strict TypeScript, Redux Toolkit feature slices/createAsyncThunk and React Redux typed hooks. Per-provider store, no module-global user store, no Redux Persist, TanStack, Zustand or Vite runtime.
- Light responsive shell inspired by 1.3, workspace/project selectors, project cards/overview/team, task view navigation, account settings. Accessible native forms/dialogs, modal focus return, loading/error/empty presentations.
- Typed backend 1.4 contracts and one credentialed HTTP transport. Cookie bootstrap/CSRF refresh with Web Locks serialization, login/OTP, logout, in-memory access tokens and unauthorized-resource clearing. No automatic mutation retries.
- Signup, verification, password recovery/reset forms (including the backend email destinations `/auth/verify-email` and `/auth/reset-password`); profile update, device-session listing/revocation. These operations have not been exercised against a live service.
- Workspace/project creation and project invitations, plus membership display. API denials are visible; control visibility does not authorize an action.
- Authoritative normalized tasks/checklists, separate query result IDs, request-ID guards and generation guard for previous project/workspace/identity requests. Paginated tree reads, flat checklist Kanban, shared-entity mindmap and SVAR Gantt.
- Task detail/plain-text editing and membership assignment editing, backend-capability checklist actions, server revisions and stable retry keys for unchanged intents. Command results clear old capabilities and trigger authorized projection reloads. Server progress is displayed without a frontend rollup.
- Six-step atomic task-package creation, optional assignment/duration/earliest start, starter-file uploads, flat checklist titles and review. The richer reference wizard is not fully ported.
- Task-local document definitions, file upload/version history/download. Request creation with cost/time impact and capability-based review/resolve/reopen/escalate commands.
- Duration/earliest-start schedule input editing, required reason/revision, preservation of existing manual dates and server recalculation. Gantt remains read-only computed output, as in 1.3.

## Checks actually run

- `npm run typecheck`: passed in the final verification run.
- `npm run lint`: passed in the final verification run.
- `npm run build`: production compilation, type checking and static/dynamic route generation passed in the final verification run.
- `npm test`: 13 passing tests for shared task/checklist identity and commands, partial-page cache preservation, stale queries, project/identity reset, request rejection/recovery, store-instance isolation, error normalization and base URL validation, denied checklist/branch rendering and schedule-page run consistency. These are reducer/transport and server-rendered capability tests, not live integration or browser tests.
- Browser: initial production server on 127.0.0.1:3004 rendered login at desktop and 390×844; Create account navigated to signup; direct nested project/tasks navigation rendered the session gate. After correcting the API to port 7014, frontend moved to the backend-allowed localhost:3000 origin. Anonymous restoration displayed cleanly; direct nested navigation and refresh were rechecked at 390×844, with saved screenshots in docs/qa. No authenticated page or successful live mutation has been verified.
- The initial default-port check used 4000 incorrectly. Backend .env.example documents 7014; an authorized readiness check to 127.0.0.1:7014 returned ready. No backend was started, no credentials invented or extracted, and no migrations/database changes were made.
- Inspected 1.3 archived Figma projects screenshot and rendered task-detail screenshot. No live Figma access or authenticated side-by-side visual verification; do not claim Figma fidelity.

## Material remaining implementation gaps

1. The complete 1.3 wizard: checklist details/scheduling/deliverables, existing deliverable references, dependency editors, file previews/validation feedback, branching/parent selection and richer review editing. Basic local file/title support is present; omitted features are not silently simulated.
2. Task hierarchy management and reportee reassignment, task deletion/reopen/branch, checklist definition editing/history/evidence, drag workflow intents and task comments/activity. List supports expandable loaded hierarchy; a partially loaded page may lack ancestors. Mindmap uses a basic canvas layout.
3. Scheduling dependency/calendar/planning editors, historic run/override inspection and driving explanations. Gantt uses returned run dates and links; it does not supply a CPM engine or fabricated dates.
4. Document definition editing/deletion, reference selection, deliverable requirements, full history pagination, file tombstones and uncertain-upload recovery. A missing backend upload request schema was checked against the actual controller's multipart `file` contract.
5. Request reviewer assignment, revision submission, document/checklist links, messages/files and impact map. Resolution cancellation is absent; returned capability actions cover only the implemented subset.
6. Full workspace/project roles, member grants/offboarding/ownership, invitation decisions/revocation, admin user management, two-factor settings, password change, reauthentication and logout-all. Project membership and workspace/project lists currently stop at 100; assignment picker stops at 100 and warns when more exist.
7. Notifications/realtime/search are not yet implemented. Expanded permissions/workflow rendering tests and authenticated browser interaction tests remain outstanding. Mobile sidebar focus trapping needs further review; native dialogs do trap focus.
8. Identity switching across tabs and identity-operation race handling need hardening beyond Web Locks refresh serialization. No sensitive state is persisted. Signout clears data after successful server revocation; a failed signout stays visible for retry.
9. Rich task descriptions display as extracted text; saving the text editor converts existing formatting. This limitation is disclosed in the editor.
10. The backend at port 7014 is ready. An authorized browser session is still required to verify envelopes, permission failures, CSRF/cookies, mutations and all authenticated visual comparisons. The missing signed-in session is a verification blocker, separate from the unfinished UI above.

## Next owner workflow tests

1. Set the API origin and matching backend WEB_ORIGIN; sign in, refresh a nested task URL, and verify session restoration and signout.
2. Switch workspaces/projects while task reads are pending; ensure no old task/member data reappears.
3. Create a task package with an assignee, duration, file and checklist; retry a failed unchanged intent and check the receipt/current state.
4. Submit and review an authorized checklist, then switch list/board/mindmap/Gantt and inspect the refreshed data. Test forbidden actions with another identity.
5. Define/upload/download a task document, create a change request and apply an available decision. Confirm conflicts and validation errors keep the draft.
6. Compare authenticated desktop/mobile pages with 1.3 before accepting visual parity.

## Reference protection

All writes were within the verified frontend 1.4 target. No reference project was edited or reset. At inspection, 1.3 and backend 1.4 Git working trees were clean; older frontend had an untracked docs/rebuild directory, which was read as reference and left untouched. The new target was empty and had no Git repository initially; this task did not create commits or modify Git history.
