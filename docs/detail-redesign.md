# Task and checklist detail redesign

Implemented 2 November 2026 following the live UI review.

## Changes

- Shared detail tabs and status presentation, with URL-addressable sections.
- Compact task header with Add and More actions menus; destructive actions are separated in the menu.
- Properties sidebar for people and schedule, stacked beneath the work area on smaller screens.
- Parent-task breadcrumbs load missing ancestors; child tasks show their progress.
- Checklist rows show a primary allowed workflow action and a menu for alternatives. Completed work has a quiet accepted state, with Reopen in the menu. Delegated work points to its child task.
- Checklist overview shows a next-step explanation, latest submission, captured evidence and review notes. Inherited people are visible.
- One Convert to child task entry, with quick creation and a link to detailed setup.
- Document cards show their current filename/version and direct download, with definition operations grouped in a menu. Preview reads are cached by document and cleared on scope changes.
- Submission history leads with the work and decision; the review-note composer is collapsed. Empty evidence/note headings are omitted, and continuation controls require a full returned page.
- Discussion displays author identity where the authorized directory permits it, with a fallback for unavailable members.
- Human-readable dates and durations replace raw ISO timestamps and database decimal strings.

## Browser validation

Used the existing signed-in account and synthetic E2E project `e13ac3b6-26fa-49f9-884c-4ddaa81455df` against the running backend.

- Opened Add → Checklist item and verified its dialog.
- Opened Edit task and successfully saved the existing synthetic task through the redesigned dialog.
- Verified task Documents and Discussion tabs and section URLs.
- Followed the nested task/checklist hierarchy and verified all ancestor links after a fresh checklist reload.
- Verified accepted submission and file evidence on the checklist overview and the collapsed composer in History.
- Downloaded the current file directly from its deliverable card: 89 bytes, byte-identical to the synthetic fixture.
- Checked desktop at 1440 × 1000 and mobile at 390 × 844. Mobile document width equaled viewport width (390px), with no horizontal page overflow. Restored the normal viewport.

Screenshots: [Desktop checklist](qa/redesign-2026-11-02/checklist-desktop.jpg), [mobile checklist](qa/redesign-2026-11-02/checklist-mobile.jpg), [task](qa/redesign-2026-11-02/task.jpg).

## Scope

No backend schema or migration changes were needed. This changes the detail-screen presentation and retains server-authorized workflow commands. It does not add competitor features such as AI, time tracking, or arbitrary completion that bypasses review.

## Second interaction pass — 2 November 2026

The follow-up comparison is implemented:

- Click the task title or description to edit in place. Inline forms preserve the captured revision and drafts after a rejected save.
- Configured properties display their current values. Type, priority and severity open a focused inline editor; labels retain their dedicated editor. Unconfigured classifications are omitted, with a project-settings link when the project has no properties.
- The Schedule section separates the earliest-start constraint from planned start/finish in the current schedule run. An unset constraint displays None rather than Not scheduled.
- Checklist readiness counts current uploaded deliverables, identifies individual missing files, shows reviewer assignment and links to the deliverables. Scheduling advisories remain distinct from server-authorized workflow decisions.
- An activity/comments panel keeps the work visible and usable on desktop. Task updates can be expanded beneath the conversation. Comments show edited indicators and author initials.
- List task links and board task/checklist actions open a work preview. Previous/next follows loaded task hierarchy order; closing keeps the originating workspace and filters, and full-page expansion is available.
- Tabs show checklist, document, comment and open-change-request counts. Counts follow API pagination and omit unavailable results.
- Completed work can be hidden. Delegated work is represented once with its child title and progress, rather than repeated in Child tasks.
- Current file cards show type, size and date. Authenticated previews support text, common raster images and PDF; unsupported types retain download access. Browser blob URLs are revoked when previews close. Captured submission evidence remains separate from current file versions.
- Repeated action/edit controls have specific accessible labels.

### Verification

Live browser checks covered inline title save and a real description update on the synthetic E2E root task; list preview, previous/next, document tabs inside preview, text-file preview, board checklist preview, close-to-board restoration and full-page expansion; checklist readiness (1 of 1 uploaded); calculated schedule dates; and hiding/showing completed work while the activity panel stayed open. A focused priority editor was opened before the final empty-catalog filtering was applied.

Desktop (1440 × 1000) and mobile (390 × 844) layouts were inspected. Task and checklist page widths remained within the 390px viewport. The normal viewport was restored.

All 27 frontend tests, TypeScript, lint, formatting, the 120-operation API check and the production build passed. New regression coverage checks pagination-aware readiness/counts and rejects late facts after a project switch. Image and PDF preview renderers are implemented; this browser pass exercised the text preview.

Screenshots: [Task](qa/detail-interactions-2026-11-02/task.jpg), [activity panel](qa/detail-interactions-2026-11-02/activity.jpg), [checklist readiness](qa/detail-interactions-2026-11-02/checklist.jpg), [board preview](qa/detail-interactions-2026-11-02/board-preview.jpg), [mobile checklist](qa/detail-interactions-2026-11-02/mobile.jpg).
