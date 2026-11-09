# Account flow consistency and six-digit verification

7 November 2026 · Africa/Kigali.

## Shared presentation

Login, signup, email verification, password recovery/reset, sign-in OTP, password confirmation and first-workspace onboarding now use the shared AuthLayout. Desktop uses the same branded left illustration and right form column; mobile uses a consistent compact brand header. Typography, fields, password visibility controls, notices and primary actions share the same styling. Loading fallbacks for account-entry routes use that layout as well.

Routes inspected: `/login`, `/signup`, `/verify`, `/auth/verify-email`, `/forgot-password`, `/reset-password`, `/auth/reset-password`, `/auth/otp`, `/reauth` and first-workspace onboarding. Direct `/auth/otp` without an active challenge correctly presents sign-in; its challenge form shares the same LoginForm and code component.

## Code interaction

- Six individually named numeric cells, with one-time-code autofill on the first cell.
- Paste distributes digits, including formatted codes with spaces or hyphens; a full code can replace the whole group.
- Focus advances as digits are entered. Backspace in an empty cell clears/focuses the previous cell. Arrow/Home/End navigation is supported.
- Email verification and sign-in OTP submit automatically when all six digits are present. Synchronous submission guards and completed-code tracking prevent duplicate requests during that handoff. A normal verification button remains for deliberate retries.
- Invalid/expired-code feedback explains recovery; verification resend has a 60-second client cooldown consistent with the server’s resend policy.
- Password reset uses the same six boxes and retains an explicit Update password action, since the server requires both code and a new password in that operation.
- Fixed the frontend’s obsolete 32-character token constraint. The backend expects exactly six numeric characters.

## Other fixes

- Signup and recovery success offer direct Enter verification code / Enter reset code navigation with email context.
- Successful verification offers Sign in without leaving a redundant verification form active.
- Sign-in no longer unmounts its form during a request. Only initial session restoration uses the bootstrap gate, preserving fields after failed credentials.
- Reauthentication has a clear verified state and Continue to account action.
- Corrected Base UI link-button semantics and verified the signup handoff produces no new component warnings.
- Used the shared Button for password visibility, removed the redundant manual session-restoration control from sign-in, and strengthened small-text contrast. Automatic session bootstrap remains intact.

## Live browser verification

Used a new synthetic QA Account Consistency account and temporary inbox. Test credentials and codes are intentionally omitted.

- [x] Registered and received the actual verification email.
- [x] Pasted a formatted invalid code. It filled six cells, submitted automatically, and produced a recoverable invalid/expired-code message.
- [x] Cleared a middle digit and pressed Backspace; the previous digit cleared and focus moved back.
- [x] On mobile, pasted the first five valid digits and confirmed focus moved to digit six without submitting an incomplete code.
- [x] Typed the final digit and reached Email verified automatically, without clicking Verify.
- [x] Exercised password-recovery email request and navigation to its six-box reset form. No actual account password was changed.
- [x] Deliberately failed one sign-in on the existing QA Reportee account and confirmed email/password fields remained present for correction; then signed in successfully.
- [x] Verified password confirmation on mobile using the existing QA password, then returned to account and signed out.
- [x] Signed in to the newly verified account and inspected first-workspace onboarding; did not create another workspace.
- [x] Inspected all public account-route aliases on desktop; all showed the same left panel.
- [x] Checked login, signup, verification, recovery and reset at 390 × 844; content width matched viewport width. Checked reauthentication and onboarding at mobile width as well.
- [x] Closed the temporary inbox, cleared the synthetic clipboard content, reset viewport overrides and left test accounts signed out.

## Backend verification

Reviewed the DTO, account-code generation/validation, code expiry, resend cooldown and single-use consumption. Existing backend behavior already supports the requested interface; no backend changes or migrations were needed.

Passed:

- `test/verification-code.spec.ts`: 2 tests for six-digit strings, generation and DTO validation.
- `test/users.integration.spec.ts`: 8 tests in a disposable testcontainers PostgreSQL database, including expiry, failed-attempt invalidation, concurrent verification/reset consumption, refresh and OTP challenge handling.

Live sign-in with an enabled two-factor challenge was not set up on an account. Its shared code-entry component was exercised through real email verification; backend OTP challenge consumption passed the isolated integration suite.

## Frontend validation

37 tests passed, including code paste/replacement/deletion, six named inputs and autofill, and preserving authentication forms during pending submissions. TypeScript, ESLint and production build passed.

## Screenshots

- [Signup desktop](signup-desktop.png) / [Login desktop](login-desktop.png)
- [Verification desktop](verify-desktop.png) / [Verification mobile](verify-mobile.png)
- [Signup mobile](signup-mobile.png)
- [Reset desktop](reset-desktop.png) / [Reset mobile](reset-mobile.png)
- [Password confirmation](reauth-desktop.png)
- [Workspace onboarding](workspace-desktop.png)
