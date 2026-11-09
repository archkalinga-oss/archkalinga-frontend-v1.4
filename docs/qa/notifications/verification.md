# Notifications — 7 November 2026

Reviewed the v1.3 notifications-menu component and restored its top-nav flow: bell badge → scrollable recent notifications → full inbox. Adapted it to the current Redux transport and shared shadcn-style Popover/Button/Tabs components, with shared row presentation across preview and inbox. Old repository unchanged.

## Changes

- Bell available on desktop and mobile, with unread count and accessible preview.
- Preview shows five recent active updates, loading/retry/empty states and View all notifications.
- Full inbox has All updates / Unread tabs, a clear summary, softer unread treatment, readable event labels, timestamps and destination-specific links.
- Opening a destination marks its update read; explicit read/dismiss actions remain available in the inbox. Mobile actions share the destination footer.
- Read/dismiss mutations update cached rows and unread count without resetting loaded pages. Stale reads cannot resurrect pre-mutation unread state.
- Notification loading/errors no longer share comment/activity loading/errors. Notifications survive project/workspace navigation as user-scoped data.
- Cursor pages deduplicate IDs, and the unread filter explains when it applies to loaded updates. A server unread count of zero produces a caught-up state without asking the user to check older pages.

## Browser verification

Used an isolated frontend/API and testcontainers-created disposable PostgreSQL database, with synthetic project deletion notifications. Personal inbox unchanged. Fixture setup was separate from normal event-delivery processing; this does not claim worker-delivery testing.

- Desktop: unread badge, populated preview, View all handoff, unread filtering, marking read, dismissing, loading older notifications.
- Seeded 56 updates. After dismissing one and loading the second page, exactly 55 active rows appeared with no further load button.
- Mobile 390 × 844 viewport: bell and preview fit, card footer layout checked, opening preview notification reached the correct project and decremented unread count, remaining unread updates marked read, caught-up state checked.
- Mobile document width matched viewport (390px); no horizontal overflow.
- Final console inspection showed no new component errors; the initial revoked-cookie bootstrap warning belonged to disposable account sign-in setup.
- Temporary QA services/database cleaned up after testing.

## Checks

Typecheck, ESLint, production build and all 48 frontend tests passed. Added regressions for canonical destinations/title presentation, local read/dismiss counts and stale reads, and independent notification loading/error state. No backend contract or database migration change.
