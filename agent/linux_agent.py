import time
import re
import os
import glob
import platform
import socket
import threading

import requests

SERVER_URL = "http://127.0.0.1:8080/server/ingest.php"
API_KEY = "key123"

OS_NAME = platform.system().lower()

AUTH_RULES = [
    {"pattern": r"Failed password for (?:invalid user )?(\S+) from (\S+)", "event_type": "ssh_failed", "severity": "medium"},
    {"pattern": r"Failed keyboard-interactive/pam for (?:invalid user )?(\S+) from (\S+)", "event_type": "ssh_failed", "severity": "medium"},
    {"pattern": r"Invalid user (\S+) from (\S+)", "event_type": "ssh_invalid_user", "severity": "medium"},
    {"pattern": r"Accepted publickey for (\S+) from (\S+)", "event_type": "ssh_success", "severity": "info"},
    {"pattern": r"Accepted password for (\S+) from (\S+)", "event_type": "ssh_success", "severity": "info"},
    {"pattern": r"Accepted keyboard-interactive/pam for (\S+) from (\S+)", "event_type": "ssh_success", "severity": "info"},
    {"pattern": r"error: maximum authentication attempts exceeded for (?:invalid user )?(\S+) from (\S+)", "event_type": "ssh_bruteforce", "severity": "high"},
    {"pattern": r"[Tt]oo many authentication failures for (?:invalid user )?(\S+) from (\S+)", "event_type": "ssh_bruteforce", "severity": "high"},
    {"pattern": r"Connection closed by (?:authenticating|invalid) user (\S+) (\S+)", "event_type": "ssh_disconnect", "severity": "low"},
    {"pattern": r"Disconnected from (?:authenticating|invalid) user (\S+) (\S+)", "event_type": "ssh_disconnect", "severity": "low"},
    {"pattern": r"pam_unix\(sshd:session\): session opened for user (\S+)", "event_type": "ssh_session_opened", "severity": "info"},
    {"pattern": r"pam_unix\(sshd:session\): session closed for user (\S+)", "event_type": "ssh_session_closed", "severity": "info"},
    {"pattern": r"sudo:\s+(\S+)\s+:.*COMMAND=", "event_type": "sudo_command", "severity": "low", "fields": {"username": 1}},
    {"pattern": r"sudo:.*authentication failure;.*user=(\S+)", "event_type": "sudo_failed", "severity": "medium"},
    {"pattern": r"su:.*FAILED SU \(to \S+\) (\S+) on", "event_type": "su_failed", "severity": "medium"},
    {"pattern": r"pam_unix\(su:session\): session opened for user (\S+) by", "event_type": "su_session", "severity": "high"},
    {"pattern": r"useradd\[\d+\]: new user: name=(\S+),", "event_type": "user_added", "severity": "high"},
    {"pattern": r"userdel\[\d+\]: delete user '(\S+)'", "event_type": "user_deleted", "severity": "high"},
    {"pattern": r"groupadd\[\d+\]: new group: name=(\S+),", "event_type": "group_added", "severity": "medium"},
    {"pattern": r"usermod\[\d+\]: add '(\S+)' to group '(\S+)'", "event_type": "group_modified", "severity": "high", "fields": {"username": 1}},
    {"pattern": r"(?:passwd|chpasswd)\[\d+\]: password changed for (\S+)", "event_type": "password_changed", "severity": "medium"},
    {"pattern": r"login\[\d+\]: FAILED LOGIN .* FOR '(\S+)'", "event_type": "login_failed", "severity": "medium"},
    {"pattern": r"pam_unix\(login:session\): session opened for user (\S+)", "event_type": "login_session", "severity": "info"},
]

SYSLOG_RULES = [
    {"pattern": r"CRON\[\d+\]: \((\S+)\) CMD \(", "event_type": "cron_command", "severity": "low", "fields": {"username": 1}},
    {"pattern": r"systemd\[\d+\]: Failed to start \S+", "event_type": "service_failed", "severity": "medium"},
    {"pattern": r"systemd\[\d+\]: Stopped \S+", "event_type": "service_stopped", "severity": "info"},
    {"pattern": r"systemd\[\d+\]: Started Session \d+ of [Uu]ser (\S+?)\.?$", "event_type": "session_started", "severity": "info"},
    {"pattern": r"systemd\[\d+\]: Started \S+", "event_type": "service_started", "severity": "info"},
    {"pattern": r"dhclient\[\d+\]: DHCPREQUEST", "event_type": "dhcp_request", "severity": "info"},
]

KERNEL_RULES = [
    {"pattern": r"(?:Out of memory|oom-killer|Killed process)", "event_type": "kernel_oom", "severity": "high"},
    {"pattern": r"(?:Kernel panic|BUG:|Oops:|general protection fault|Unable to handle kernel|Call Trace)", "event_type": "kernel_panic", "severity": "critical"},
    {"pattern": r"segfault at", "event_type": "kernel_segfault", "severity": "medium"},
]

DAEMON_RULES = [
    {"pattern": r"(?:error|failed|failure|refused|timed out)", "event_type": "daemon_error", "severity": "medium"},
]

ACCESS = r'^(\S+) \S+ \S+ \[[^\]]*\] "\S+ '
PROBES = r"wp-admin|wp-login|xmlrpc|phpmyadmin|\.env|\.git|\.htaccess|\.aws|config\.php|\.ssh|shell|cmd\.php|passwd|\.svn"

NGINX_ACCESS_RULES = [
    {"pattern": "(?i)" + ACCESS + r"(\S*(?:" + PROBES + r")\S*) HTTP/[\d.]+\" \d{3} ", "fields": {"source_ip": 1, "path": 2}, "event_type": "nginx_suspicious_path", "severity": "high"},
    {"pattern": "(?i)" + ACCESS + r"(\S*(?:%27|union%20select|union\+select|select%20|1=1|sleep\()\S*) HTTP/[\d.]+\" ", "fields": {"source_ip": 1, "path": 2}, "event_type": "nginx_sqli_attempt", "severity": "high"},
    {"pattern": ACCESS + r'\S+ HTTP/[\d.]+" 5\d{2} ', "fields": {"source_ip": 1}, "event_type": "nginx_5xx", "severity": "high"},
    {"pattern": ACCESS + r'\S+ HTTP/[\d.]+" 40[13] ', "fields": {"source_ip": 1}, "event_type": "nginx_access_denied", "severity": "medium"},
    {"pattern": ACCESS + r'\S+ HTTP/[\d.]+" 404 ', "fields": {"source_ip": 1}, "event_type": "nginx_404", "severity": "low"},
]

NGINX_ERROR_RULES = [
    {"pattern": r"\[(?:crit|alert|emerg)\].*", "event_type": "nginx_critical", "severity": "high"},
    {"pattern": r"\[error\].*(?:upstream timed out|Connection refused|No such file or directory)", "event_type": "nginx_upstream_error", "severity": "medium"},
    {"pattern": r"\[error\].*client: ([^,\s]+)", "fields": {"source_ip": 1}, "event_type": "nginx_error", "severity": "medium"},
    {"pattern": r"\[warn\].*", "event_type": "nginx_warn", "severity": "low"},
]

APACHE_ACCESS_RULES = [
    {"pattern": "(?i)" + ACCESS + r"(\S*(?:" + PROBES + r")\S*) HTTP/[\d.]+\" \d{3} ", "fields": {"source_ip": 1, "path": 2}, "event_type": "apache_suspicious_path", "severity": "high"},
    {"pattern": ACCESS + r'\S+ HTTP/[\d.]+" 5\d{2} ', "fields": {"source_ip": 1}, "event_type": "apache_5xx", "severity": "high"},
    {"pattern": ACCESS + r'\S+ HTTP/[\d.]+" 40[13] ', "fields": {"source_ip": 1}, "event_type": "apache_access_denied", "severity": "medium"},
]

APACHE_ERROR_RULES = [
    {"pattern": r"\[(?:\w+:)?(?:error|alert|crit|emerg)\].*\[client ([^\]\s]+)\]", "fields": {"source_ip": 1}, "event_type": "apache_error", "severity": "medium"},
    {"pattern": r"\[(?:\w+:)?warn\].*", "event_type": "apache_warn", "severity": "low"},
]

MYSQL_RULES = [
    {"pattern": r"Access denied for user '([^']+)'@'([^']*)'", "event_type": "mysql_auth_failed", "severity": "high"},
    {"pattern": r"\[Warning\].*Aborted connection", "event_type": "mysql_aborted_connection", "severity": "medium"},
    {"pattern": r"\[ERROR\].*", "event_type": "mysql_error", "severity": "medium"},
]

POSTGRES_RULES = [
    {"pattern": r'password authentication failed for user "([^"]+)"', "event_type": "postgres_auth_failed", "severity": "high", "fields": {"username": 1}},
    {"pattern": r"\b(?:FATAL|PANIC):", "event_type": "postgres_fatal", "severity": "high"},
    {"pattern": r"\bERROR:", "event_type": "postgres_error", "severity": "medium"},
]

POSTFIX_RULES = [
    {"pattern": r"\[([^\]]+)\]: SASL \S+ authentication failed", "fields": {"source_ip": 1}, "event_type": "smtp_auth_failed", "severity": "high"},
    {"pattern": r"RCPT from \S*\[([^\]]+)\]:.*Relay access denied", "fields": {"source_ip": 1}, "event_type": "smtp_relay_denied", "severity": "medium"},
    {"pattern": r"warning:.*does not resolve to address (\S+?)[:\s]", "fields": {"source_ip": 1}, "event_type": "smtp_dns_mismatch", "severity": "low"},
    {"pattern": r"Connection refused", "event_type": "smtp_connection_refused", "severity": "low"},
]

VSFTPD_RULES = [
    {"pattern": r'\[([^\]]+)\] FAIL LOGIN: Client "([^"]+)"', "event_type": "ftp_failed_login", "severity": "medium"},
    {"pattern": r'\[([^\]]+)\] OK LOGIN: Client "([^"]+)"', "event_type": "ftp_login", "severity": "info"},
]

UFW_RULES = [
    {"pattern": r"\[UFW BLOCK\].*SRC=(\S+)", "fields": {"source_ip": 1}, "event_type": "firewall_block", "severity": "low"},
]

LOG_SOURCES = [
    {"path": "/var/log/auth.log", "source": "linux-auth", "rules": AUTH_RULES},
    {"path": "/var/log/syslog", "source": "linux-syslog", "rules": SYSLOG_RULES},
    {"path": "/var/log/kern.log", "source": "linux-kernel", "rules": KERNEL_RULES},
    {"path": "/var/log/daemon.log", "source": "linux-daemon", "rules": DAEMON_RULES},
    {"path": "/var/log/nginx/access.log", "source": "nginx-access", "rules": NGINX_ACCESS_RULES},
    {"path": "/var/log/nginx/error.log", "source": "nginx-error", "rules": NGINX_ERROR_RULES},
    {"path": "/var/log/apache2/access.log", "source": "apache-access", "rules": APACHE_ACCESS_RULES},
    {"path": "/var/log/apache2/error.log", "source": "apache-error", "rules": APACHE_ERROR_RULES},
    {"path": "/var/log/mysql/error.log", "source": "mysql", "rules": MYSQL_RULES},
    {"path": "/var/log/postgresql/postgresql-*.log", "source": "postgresql", "rules": POSTGRES_RULES},
    {"path": "/var/log/mail.log", "source": "postfix", "rules": POSTFIX_RULES},
    {"path": "/var/log/vsftpd.log", "source": "vsftpd", "rules": VSFTPD_RULES},
    {"path": "/var/log/ufw.log", "source": "ufw", "rules": UFW_RULES},
]


def send_log(username, ip, raw_line, source, event_type, severity):
    payload = {
        "agent_id": socket.gethostname(),
        "os": OS_NAME,
        "username": username,
        "message": raw_line,
        "source": source,
        "event_type": event_type,
        "source_ip": ip,
        "severity": severity,
    }
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": API_KEY,
        "User-Agent": "LogSec-Agent/1.0",
        "Accept": "application/json",
    }
    try:
        response = requests.post(SERVER_URL, headers=headers, json=payload, timeout=5)
        if response.status_code == 200:
            print(f"[+] {source} {event_type}: {username} from {ip}")
        else:
            print(f"[-] {source} error {response.status_code}: {response.text}")
    except requests.exceptions.RequestException as e:
        print(f"[!] network error: {e}")


def clean_ip(ip):
    if ip.startswith("::ffff:"):
        ip = ip[7:]
    if re.fullmatch(r"\d+\.\d+\.\d+\.\d+:\d+", ip):
        ip = ip.rsplit(":", 1)[0]
    return ip


def process_line(line, source, rule_set):
    for rule in rule_set:
        match = re.search(rule["pattern"], line)
        if not match:
            continue

        fields = rule.get("fields", {"username": 1, "source_ip": 2})
        groups = match.groups()

        username = "unknown"
        if "username" in fields and fields["username"] <= len(groups):
            username = groups[fields["username"] - 1] or "unknown"

        ip = "localhost"
        if "source_ip" in fields and fields["source_ip"] <= len(groups):
            ip = clean_ip(groups[fields["source_ip"] - 1] or "localhost")

        send_log(username, ip, line.strip(), source, rule["event_type"], rule["severity"])
        break


def resolve_path(path):
    if any(c in path for c in "*?["):
        matches = glob.glob(path)
        return max(matches, key=os.path.getmtime) if matches else path
    return path


def tail_file(pattern, source, rule_set):
    first_open = True
    while True:
        path = resolve_path(pattern)
        try:
            ino = os.stat(path).st_ino
            with open(path, "r", errors="replace") as f:
                if first_open:
                    f.seek(0, 2)
                first_open = False
                buf = ""
                while True:
                    chunk = f.readline()
                    if chunk:
                        buf += chunk
                        if buf.endswith("\n"):
                            process_line(buf, source, rule_set)
                            buf = ""
                        continue
                    try:
                        st = os.stat(path)
                    except FileNotFoundError:
                        break
                    if st.st_ino != ino or st.st_size < f.tell():
                        break
                    time.sleep(0.5)
        except FileNotFoundError:
            first_open = False
            print(f"[!] {path} not found, retrying in 10s")
            time.sleep(10)
        except PermissionError:
            print(f"[!] permission denied on {path}, retrying in 10s")
            time.sleep(10)
        except Exception as e:
            print(f"[!] error reading {path}: {e}, retrying in 10s")
            time.sleep(10)


def main():
    for watcher in LOG_SOURCES:
        t = threading.Thread(
            target=tail_file,
            args=(watcher["path"], watcher["source"], watcher["rules"]),
            daemon=True,
        )
        t.start()
        print(f"[*] watching {watcher['path']} ({watcher['source']})")

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n[*] agent stopped.")


if __name__ == "__main__":
    main()
