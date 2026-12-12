# v4.1.1 — preconfigured shared Drive settings

- Preconfigured exactly the supplied OAuth web client ID and two folder URLs.
- Fresh browsers use the defaults; complete valid locally saved overrides remain preferred, and reset restores the defaults without automatically connecting.
- Credentials/tokens are not bundled. Each user authorizes Google access separately. No Drive sharing permissions were changed.
- The portal still uses Drive read-only scope and requires manual uploads in Drive.
- Browser test harness: verified default fields, no automatic connection, custom setting preservation, reset from an active mocked connection, and fallback on corrupt or unavailable localStorage.
- `npm test`: 42 tests, 41 pass, 0 fail, 1 skipped (upstream trained model data not present). `node --check assets/app.js`: passes.
- Live OAuth authorization and actual access to the supplied folders were not tested; project owner must ensure the OAuth audience, website origin, and Drive folder permissions permit the intended accounts.
