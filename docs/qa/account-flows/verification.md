# Account flows — 7 November 2026

## Isolation

Tested a synthetic account against a testcontainers-created disposable PostgreSQL database and a separate local API/frontend on 127.0.0.1:7015/3011. Personal localhost sessions and application data were not changed. The account was verified through the test fixture; account signup/email delivery was not part of this run.

## Browser verification

Desktop and 390 × 844 responsive viewport (not a physical mobile device):

- Saved display name, profession and biography on desktop; reloaded and confirmed persistence.
- Saved a different name and biography on mobile; reloaded and confirmed persistence.
- Signed out a secondary synthetic device on desktop and mobile, retaining the current session. Previous sessions reflect signed-out devices.
- Confirmed the revoked secondary session receives HTTP 401 from a protected API.
- Signed out everywhere on both desktop and mobile; the sign-in form clearly explains the result. Signed in again successfully.
- New sessions display a readable browser/device label instead of the same generic name for every device.
- On desktop, wrong current-password confirmation stayed on the form; retrying with the correct current password succeeded without ending the session.
- Inspected change-password dialog on desktop and mobile, including current/new password visibility names and the explanation that saving ends every session.
- User completed the browser password-change submission. It exposed a middleware race that left workspace loading visible after server revocation. Fixed the scope guard to allow password-change completion after account data is cleared, with a full-store regression. Reload confirmed the revoked session returns to sign-in. The fixed immediate transition is verified by the full-store test, not a second live password submission. No new password was entered by the agent.

## Fixes

- Successful password changes clear local authentication and account-scoped data, matching backend revocation; sign-in explains that the new password is required.
- Incorrect current-password responses on change-password/reauthentication do not trigger refresh or clear a valid session. Other authentication failures keep their existing recovery behavior.
- Sign-out-everywhere has an explicit completion notice.
- Password confirmation says Identity verified rather than claiming security settings were changed.
- Incorrect-current-password copy is specific to the form.
- Device names identify browser/platform without retaining full user-agent strings.
- Device reauthentication returns to Devices, retaining the user's context.
- Session expiry grouping updates while Devices is open.
- Anonymous bootstrap completion clears stale expired-session errors.

## Automated verification

- Frontend: typecheck, ESLint, production build; 45 tests passed.
- Added regressions for current-password rejection, password-success transport reset, anonymous bootstrap feedback, identity-confirmation feedback and device labeling.
- Independent password-service regression in a fresh testcontainers database passed: incorrect current password rejected; successful change revokes current and secondary sessions; old password fails and replacement password signs in. This is backend verification, not a claim that the browser submission was completed.

## Handoff follow-up

The new full-store test covers the production request guard, unlike the earlier reducer-only password test. The user-selected new password was not read or retained. Production frontend build, typecheck, lint and all 45 tests passed after this fix.
