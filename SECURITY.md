# LogSec Security Backlog & Threat Model

## Critical (Must fix before any public release)
- [ ] **Dashboard Authentication:** APIs and dashboard views are currently unauthenticated. Need to implement PHP sessions and login logic.
- [ ] **Ingest API Hardening:** The `ingest.php` endpoint only uses a static `X-API-Key`. Needs per-agent API keys and rate limiting.

## High (Fix before beta)
- [ ] **XSS in Frontend:** Log data is rendered in the UI. Need an `escapeHTML()` function in JS and `textContent` instead of `innerHTML`.
- [ ] **HTTPS Enforcement:** Traffic is currently HTTP. Need TLS/SSL for all API communications.

## Medium
- [ ] **CSRF Protection:** Add CSRF tokens to any forms (login, settings).
- [ ] **Error Handling:** PHP currently leaks PDO exceptions if the DB fails. Need to turn off `display_errors` in production.

## Known Design Limitations
- `subprocess.run(shell=True)` in the Python agent is vulnerable to Command Injection by design. Mitigated by strict agent authentication.
