# Account redesign verification

- Workspace settings hidden from the shared sidebar on desktop and mobile. Existing route retained.
- Account reorganized into Profile, Security, and Devices using shared UI primitives.
- Desktop and 390 × 844 mobile browser checks: profile, security, devices, password dialog, sidebar.
- Draft profile changes survive tab switches; Discard restores saved values. Save disabled when unchanged.
- Device list identifies the current device and separates previous sessions. Other-device confirmation opened and cancelled.
- Personal account profile and security settings were not changed; no device sessions revoked. Password dialog inspected without entering credentials.
- Mobile document width matched viewport (390px), with no horizontal overflow.
- Typecheck, ESLint, all 38 automated tests, and production build passed.
- Added regression coverage for stale device responses after a newer request or account reset.

Screenshots: desktop.png and mobile.png.
