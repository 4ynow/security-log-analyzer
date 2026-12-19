# Installation

This guide sets up LogSec on a single machine and connects an agent to it.

## Requirements

| Component | Requirement |
| --- | --- |
| Server | PHP 8.0 or newer with the `pdo_sqlite` extension |
| Agents | Python 3.8 or newer |
| Linux agent | Linux with readable log files (root access) |
| Windows agent | Windows 10, 11 or Server, run as Administrator |
| Dashboard | A modern web browser |

Check that PHP has SQLite support:

```bash
php -m | grep -i sqlite
```

On Windows use `php -m | findstr sqlite`. If `pdo_sqlite` is missing, enable `extension=pdo_sqlite` in `php.ini`.

## 1. Get the code

```bash
git clone https://github.com/4ynow/security-log-analyzer.git
cd security-log-analyzer
```

## 2. Install the Python dependencies

```bash
pip install -r requirements.txt
```

This installs `requests`, and `pywin32` on Windows only. A virtual environment is optional:

```bash
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## 3. Create the database

Run this once from the project root:

```bash
python3 -c "import sqlite3; sqlite3.connect('server/logs.db').executescript(open('server/schema.sql').read())"
```

On Windows use `python` instead of `python3`. This creates `server/logs.db` with the `logs` table. Running it again is safe and does not touch existing data.

## 4. Set your API key

Agents, the ingestion endpoint and the delete actions share one API key. The default is `key123`. Change it to your own secret before real use, and keep the value identical everywhere.

Find every occurrence from the project root:

```bash
grep -rn "key123" .
```

On Windows PowerShell:

```powershell
Select-String -Path .\* -Pattern key123 -Recurse
```

The key appears in each agent script (`API_KEY`), in `server/ingest.php`, in the delete endpoints under `server/api/`, and in the dashboard JavaScript that calls them.

## 5. Start the server

From the project root:

```bash
php -S 127.0.0.1:8080
```

Keep this terminal open while using LogSec.

## 6. Open the dashboard

Go to [http://127.0.0.1:8080/dashboard/](http://127.0.0.1:8080/dashboard/).

## 7. Start an agent

Agents only report events that happen after they start.

### Linux

Root is needed to read system logs:

```bash
sudo python3 agent/linux_agent.py
```

If you installed the dependencies in a virtual environment, use its interpreter:

```bash
sudo .venv/bin/python agent/linux_agent.py
```

The agent prints each log file it watches (`[*] watching ...`) and a `[+]` line for every event delivered to the server. Log files that do not exist on the machine are skipped and retried every 10 seconds.

### Windows

Open a terminal as Administrator and run:

```bash
python agent\windows_agent.py
```

The Windows agent reads the Security and System event logs. The Security log only records some events when auditing is enabled. Run these once in an elevated Command Prompt:

```
auditpol /set /subcategory:"Logon" /success:enable /failure:enable
auditpol /set /subcategory:"User Account Management" /success:enable
auditpol /set /subcategory:"Security Group Management" /success:enable
auditpol /set /subcategory:"Security System Extension" /success:enable
auditpol /set /subcategory:"Other Object Access Events" /success:enable
```

These subcategory names are for English-language Windows.

## 8. Verify the setup

Send a test event from any machine that can reach the server:

```bash
curl -X POST http://127.0.0.1:8080/server/ingest.php \
  -H "Content-Type: application/json" \
  -H "X-API-Key: key123" \
  -d '{"agent_id":"test","message":"installation test","event_type":"test","severity":"info"}'
```

A successful response is `{"status":"ok","id":...}`. The event then appears in the dashboard under Search. If you changed the API key, use your key in the `X-API-Key` header.

## Collecting logs from other machines

1. Start the server so that it listens on all interfaces:

   ```bash
   php -S 0.0.0.0:8080
   ```

2. On each agent machine, set `SERVER_URL` at the top of the agent script to the server's address, for example `http://192.168.1.10:8080/server/ingest.php`.

Only do this on a trusted network. See [SECURITY.md](SECURITY.md).

## Running agents in the background

### Linux (systemd)

Create `/etc/systemd/system/logsec-agent.service`, adjusting the path to where you cloned the project:

```ini
[Unit]
Description=LogSec agent
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/bin/python3 /opt/security-log-analyzer/agent/linux_agent.py
Restart=always
User=root

[Install]
WantedBy=multi-user.target
```

Then enable and start it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now logsec-agent
```

### Windows (Task Scheduler)

Run in an elevated Command Prompt, using the full paths of your Python and the agent:

```
schtasks /Create /TN "LogSec Agent" /TR "\"C:\Python312\python.exe\" \"C:\security-log-analyzer\agent\windows_agent.py\"" /SC ONSTART /RU SYSTEM /RL HIGHEST
```

## Troubleshooting

**The dashboard loads but a page stays empty or shows a network error.**
Ad blockers such as uBlock Origin can block dashboard requests whose paths contain words like `traces`. Disable the blocker for the dashboard's address and reload. The browser's Network tab (F12) shows which request was blocked.

**The Linux agent prints `permission denied`.**
Run it with `sudo`. Most log files under `/var/log` are only readable by root.

**The Linux agent prints `not found, retrying`.**
That log file does not exist on this machine, for example nginx logs on a server without nginx. This is expected and the other sources keep working.

**The Windows agent says it cannot watch the Security log.**
Run the terminal as Administrator.

**Windows security events are missing.**
Enable the audit policies from step 7. Without them Windows does not write those events.

**The agent prints `network error`.**
Check that the server is running and that `SERVER_URL` is correct. A `401` response means the API key in the agent does not match the one in `server/ingest.php`.

**PHP reports `could not find driver`.**
The `pdo_sqlite` extension is not enabled. See Requirements.
