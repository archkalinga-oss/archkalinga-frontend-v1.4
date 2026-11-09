# Separate-account handoff review

7 November 2026. Local frontend and backend, real temporary email verification and invitation delivery, real file uploads. Used the design-critique framework to assess hierarchy, clarity, responsibility and continuity.

## Result

The requested happy path completed using two newly registered and verified accounts, QA Reportee and QA Assignee. These are different users, not one user with both assignments.

Project: QA Separate-role Handoff (`b8748646-4e56-4d84-8c4a-01055ff7afd1`). Workspace: QA Handoff Studio. Task: Verify reception dimensions (`74ea76e7-f4e6-4adf-9530-5d5d03e5f687`). Checklist: Measure reception and submit dimensions report (`34402c20-2a78-42cd-9a59-7b4db403b3a8`).

- [x] Register and verify reportee account through temporary email.
- [x] Create workspace and project.
- [x] Invite the second account as Member; register and verify it through a separate temporary inbox.
- [x] Accept workspace invitation, then project invitation.
- [x] Create task, select QA Assignee, retain QA Reportee as initial reportee.
- [x] Add input brief and checklist with requirements and an expected dimensions report.
- [x] Sign out and sign in as QA Assignee; start checklist work.
- [x] Preview the parent input brief from the checklist without navigating away.
- [x] Upload `qa-reception-dimensions-report.txt`; verify stored version 1 and output readiness of 1/1.
- [x] Submit from Files & deliverables with a note; verify In review and Awaiting reportee review.
- [x] Sign out and sign in as QA Reportee; see Accept and mark done and Request changes, with no assignee withdrawal action.
- [x] Preview the actual captured submission evidence, including the synthetic measurements, before acceptance.
- [x] Accept with a review note at a 390 × 844 mobile viewport.
- [x] Verify checklist Done, named submitter and reviewer, accepted history and retained evidence.
- [x] Follow parent navigation; verify task Done and 100% complete automatically.
- [x] Sign in again as QA Assignee; verify accepted work has no acceptance, reopening or upload controls.
- [x] Reset the temporary viewport override and close temporary inbox tabs.

## Critical findings and fixes

| Finding                                                                        | Why it was a problem                                                                         | Change                                                                                                                                      |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| New projects could not invite Member roles                                     | All protected roles were hidden; a new project had no selectable invitation role             | Allow the protected Member role; keep Owner excluded; disable sending without a recipient and role                                          |
| Project/workspace invitations did not reach inboxes                            | A backend eligibility query used an obsolete workspace relation column                       | Use UUID boundary views consistently in the query; verify both invitation types and revoked-invitation suppression in a disposable database |
| Project acceptance returned misleading not-found                               | Workspace membership is required, but the UI hid that prerequisite                           | Preserve the access rule; return a specific prerequisite error and explain workspace-first joining on sender and recipient screens          |
| Onboarding assumed every new person creates a workspace                        | An invited assignee appeared to need a separate workspace                                    | Add a prominent Join with invitation route and explain that creating a workspace is unnecessary                                             |
| Signup and verification shared generic success text                            | Users could not tell whether to check mail or sign in                                        | Contextual messages and named actions; direct verification and sign-in links                                                                |
| Invitation acceptance left a used code and stale project selector              | Successful joining did not clearly lead anywhere                                             | Clear the code, refresh project choices, confirm what was joined and offer Open projects                                                    |
| Deliverable upload used a hidden input as the interactive control              | The control had conflicting hidden/size styles and was unreliable to activate during testing | A visible shared Button activates a hidden file input; explicit accessible name, disabled uploading state and file-input reset              |
| Uploading led to a dead end in Files & deliverables                            | Submission was only offered on another tab                                                   | Show readiness and the role-aware handoff panel alongside files; submit directly after upload                                               |
| Long context pushed the primary action out of view                             | Users had to read repeated parent context before finding Start or Review                     | Put the action panel first in Checklist information; collapse optional parent context                                                       |
| A reviewer could inspect a current file instead of captured evidence           | Later file versions can differ from the version under review                                 | Show latest submission beside resources and add Preview evidence using the captured attachment ID                                           |
| Upload controls remained during review/Done                                    | The interface implied continuing work despite the formal handoff                             | Keep checklist outputs read-only until work is active again; assignees withdraw before continuing, reportee reopens accepted work           |
| Loading task views briefly claimed no description/checklists                   | Temporary empty content looked like missing work                                             | Render an explicit loading state until task data arrives                                                                                    |
| Task versus checklist status was unexplained                                   | Users could look for a manual task review/move action that does not exist                    | Explain that assignees submit checklists and task progress follows reportee acceptance                                                      |
| Creation summaries had singular/plural errors and inconsistent document labels | Small details reduced the finished-product feel                                              | Fix singular deliverable/day summaries and use Input documents consistently                                                                 |

## Product judgment

The core process now makes sense: the task owns people and context; the checklist owns executable requirements, outputs and its review history. Reportee and assignee are task assignments, not signup account types. A workspace Member role does not make someone an assignee until the task explicitly assigns them.

Keep the existing distinction: **assignees submit checklist work; reportees accept it; task completion is derived**. Introducing a separate manual task status would create conflicting sources of truth. Workspace and project invitations remain separate because they grant different scopes of access. The UI now explains the prerequisite instead of silently widening access.

The most valuable visual improvement was closing the gap between uploading and submitting. Cosmetic changes alone would have left that process gap intact. Current files and captured submission evidence are also deliberately labeled separately.

## Validation and limits

- Frontend: 32 tests passed; typecheck, ESLint and production build passed.
- Backend: 118 unit tests across 21 files, plus 8 script tests passed. Focused invitation-delivery integration test passed against a testcontainers-created disposable PostgreSQL database. It covers both invitation types, revoked invitations, and explicit workspace-membership recovery.
- Backend typecheck, lint, build, API contract and serializer checks passed. No schema migration or email/storage configuration change was made.
- Full new-account creation and upload were exercised on desktop; reportee acceptance and the review layout were checked at mobile width. This does not claim a second full mobile signup/upload run or physical-device touch testing.
- Some browser file-picker attempts stalled or detached during automation. Successful upload was confirmed afterward through the stored version, previewed content and accepted evidence; those tooling delays are not used as product-performance measurements.
- This iteration exercised successful acceptance, not another corrections/withdrawal cycle with the two new accounts. Earlier handoff verification covers those outcomes, and existing role-transition tests remain passing.
- Synthetic files and test project are retained for inspection. No personal project work was changed. Temporary inbox addresses, passwords and invitation codes are intentionally omitted from this report.

## Screenshots

- [Desktop review](review-desktop.png)
- [Mobile review](review-mobile.png)
- [Accepted desktop](accepted-desktop.png)
- [Accepted mobile](accepted-mobile.png)
