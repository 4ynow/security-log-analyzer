<p align="center">
  <img src="banner.jpeg" alt="LogSec" width="100%">
</p>

# LogSec

A lightweight, self-hosted security log analyzer. Agents collect security-relevant events from Linux and Windows machines, a PHP and SQLite server stores them, and a web dashboard lets you search, visualize and investigate what happened.

## Features

- **Linux and Windows agents** with rule-based detection and five severity levels (`info`, `low`, `medium`, `high`, `critical`)
- **Linux agent** follows authentication, system, kernel and daemon logs, plus nginx, Apache, MySQL, PostgreSQL, Postfix, vsftpd and UFW logs, and survives log rotation
- **Windows agent** subscribes to the Windows Event Log: failed and successful logons, account and group changes, new services and scheduled tasks, cleared logs
- **Ingestion API** protected by an API key
- **Single-page dashboard** with no build step: search, charts, timelines and CSV export
- **Zero infrastructure**: everything is stored in one SQLite file

## How it works

```
 Linux agent  ─┐
               ├── HTTP + API key ──>  server/ingest.php  ──>  SQLite (logs.db)
 Windows agent ┘                                                    │
                                                                    │
 Dashboard (browser)  <────────  JSON APIs (server/api/*.php)  <────┘
```

## Getting started

### Requirements

- PHP 8 or newer with the `pdo_sqlite` extension
- Python 3.8 or newer with `requests` (`pip install requests`)
- Windows agent only: `pywin32` (`pip install pywin32`)

### 1. Start the server

From the project root:

```bash
php -S 127.0.0.1:8080
```

Open the dashboard at `http://127.0.0.1:8080/dashboard/`.

### 2. Start an agent

Linux (root is needed to read system logs):

```bash
sudo python3 agent/linux_agent.py
```

Windows (run the terminal as Administrator):

```bash
python agent\windows_agent.py
```

Events appear in the dashboard as soon as the agent matches a rule. For the full installation guide see [INSTALL.md](INSTALL.md).

## Configuration

| Setting | Where | Default |
| --- | --- | --- |
| Server URL | `SERVER_URL` at the top of each agent script | `http://127.0.0.1:8080/server/ingest.php` |
| API key | `API_KEY` in each agent script and in `server/ingest.php` | `key123` |

## Dashboard

| Page | Purpose |
| --- | --- |
| Home | Overview of recent activity |
| Events | Browse and manage collected events |
| Search | Search by IP, user, event type, message or source; export results to CSV; delete selected records |
| Metrics | Severity breakdown, activity over time, machine status |
| Traces | Timeline of every event for a user, IP or agent, filtered by month and year |
| SIEM | Monthly event volume, totals, recent events and top event types |
| Settings | Appearance and data management |

## Ingestion API

Agents send events with a single authenticated request:

```bash
curl -X POST http://127.0.0.1:8080/server/ingest.php \
  -H "Content-Type: application/json" \
  -H "X-API-Key: key123" \
  -d '{
    "agent_id": "web-server-01",
    "os": "linux",
    "username": "root",
    "source": "linux-auth",
    "event_type": "ssh_failed",
    "source_ip": "203.0.113.7",
    "severity": "medium",
    "message": "Failed password for root from 203.0.113.7 port 22 ssh2"
  }'
```

`agent_id` and `message` are required. If `timestamp` is omitted, the server records the current UTC time.

## Project structure

```
security-log-analyzer/
├── agent/          Log collection agents (Linux and Windows)
├── server/
│   ├── ingest.php  Event ingestion endpoint
│   ├── db.php      Database connection
│   ├── logs.db     SQLite database
│   └── api/        JSON endpoints used by the dashboard
├── dashboard/
│   ├── index.html  Application shell
│   ├── app.js      Client-side router
│   └── home/ events/ search/ metrics/ traces/ siem/ settings/
├── INSTALL.md
└── README.md
```

Each dashboard page is a folder with its own `.html`, `.css` and `.js` file.

## Tech stack

- **Agents:** Python
- **Server:** PHP, SQLite (PDO)
- **Dashboard:** HTML, CSS and vanilla JavaScript, [Chart.js](https://www.chartjs.org/)

## Security notes

- **Change the default API key** (`key123`) everywhere it appears: the agents, `server/ingest.php`, and the delete endpoints together with the dashboard code that calls them.
- **The dashboard has no login.** Run it on localhost or a trusted network and do not expose it to the internet.
- **Agents need elevated privileges** to read system logs and the Windows Security log.

## Author

[4ynow](https://github.com/4ynow)
