# LogSec

Self-hosted, zero-configuration SIEM for local networks.

> **Status: in active development.** The core works end-to-end (agent → server → dashboard), but this is not production software yet.

---

## What it is

LogSec is a lightweight SIEM that monitors security-relevant events on machines across a LAN, stores them locally, and presents them in a web dashboard — no cloud, no external services, no frameworks.

---

## What works today

- **Linux agent** that tails and parses 13 log sources: auth, syslog, kernel, daemon, nginx, apache, mysql, postgres, postfix, vsftpd, ufw
- **Signature-based detection** with per-source rule sets and severity classification
- **PHP + SQLite backend** — ingest API and aggregation endpoints
- **Web dashboard** (vanilla JS):
  - events-over-time line chart (24h / 7d / 30d)
  - severity donut with live percentages
  - calendar heatmap — worst severity per day
  - event explorer with detail pane, bulk delete, and CSV export
- **Multi-threaded tailing** with file-rotation handling — one dead log file never stops the rest

---

## Architecture

Linux agent (Python)  →  PHP/SQLite server  →  Vanilla JS dashboard


---

## Roadmap (in progress)

- Windows agent (PowerShell / `Get-WinEvent`)
- UDP broadcast discovery — agents auto-find the server
- Packaged background apps (`.deb` + `.exe`)
- User accounts and role-based permissions
- Fuzzy, typo-tolerant search
- Documentation hub

---

## Notes

- Designed to run on a **trusted LAN only** — not yet hardened for internet exposure.
- The database does the aggregation; the frontend only renders.

---

*The roadmap will shrink as items ship; the vision stays the same.*
