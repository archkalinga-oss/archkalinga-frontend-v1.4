# Frontend workflow simplification — 16 November 2026

## Implemented

- Task and checklist links open full pages with a return destination. Task editing replaces detail content, supports direct section selection and saves from any section. Guided creation remains sequential. Change proposals/review appear inline rather than above a task drawer.
- Assignment offers have a recipient-only notification route, including people without workspace membership. Notifications retain exact checklist/submission identities. Acceptance reloads authorized membership and task context; unknown decision outcomes retain their command key.
- Document definitions, uploads and pinned references send required idempotency keys. Unconfirmed uploads retain original bytes/key for explicit retry. Capability flags control document actions; list summaries provide current file metadata without a history request per card. Versions and definition revisions page independently using server offsets.
- Submission evidence/notes use explicit continuation offsets. Checklist command progress comes from the server. Schedule consumers distinguish READY, NOT_CALCULATED and NOT_IN_RUN and display calendar interpretation.
- Task selectors search beyond the first page. Task rows name responsible people. View labels distinguish tasks, checklist work, schedule and hierarchy. Hierarchy has one search and one fit control. Change decisions require explicit selection. Unsupported rich descriptions require an explicit conversion preview before replacing formatting.

## Prior frontend context recovered

Read the existing chats “Analyze screenshots and app gaps”, “Improve Gantt chart” and “Improve mindmap”. Retained guided creation, shared task responsibility, reportee acceptance, immutable accepted history, Gantt task names/critical path navigation, and Redux hierarchy expansion/search behavior. No messages were sent to another agent.

## Verification

- Node 24.22.0: typecheck, ESLint, production build, API contract check and feature architecture check passed.
- Frontend suite: 115 tests passed. Added precise offer/submission routing and late offer response after signout coverage; updated contract fixtures and multipart idempotency assertion.
- API check: 125 typed adapters, 119 application integrations. Schema regenerated from backend 1.4 OpenAPI.
- Chrome against a separately started Testcontainers PostgreSQL/Redis backend on 17014 and frontend on 17000: signed in, created a disposable task through guided creation, opened full detail, selected edit sections directly and saved a changed title. “Task saved” and the new title were visible. Screenshot: editor.jpg.

## Unverified boundaries

This browser pass did not execute every permission combination, offer acceptance, upload failure/retry, large history pagination or responsive layout. Those remain focused regression scenarios; successful compilation/reducer tests do not establish them. Existing historical QA records describe earlier suites and are not reruns from this change. Real S3/email and existing application data were not used. No deployment or existing database migration was run.

Follow-up: [workflow verification and refinement](../workflow-verification-2026-11-16/verification.md) records the subsequent review cycle, multi-page history tests, recovery fixes and remaining browser-access boundary.
