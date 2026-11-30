import time 
import re
import requests
import socket

SERVER_URL = "http://127.0.0.1:8080/server/ingest.php"
API_KEY = "key123"
LOG_FILE = "/var/log/auth.log"

AUTH_RULES = [
    {
        "pattern": r"Failed password for (?:invalid user )?(\S+) from (\S+)",
        "event_type": "ssh_failed",
        "severity": "medium"
    },
    {
        "pattern": r"Failed keyboard-interactive/pam for (?:invalid user )?(\S+) from (\S+)",
        "event_type": "ssh_failed",
        "severity": "medium"
    },
    {
        "pattern": r"Invalid user (\S+) from (\S+)",
        "event_type": "ssh_invalid_user",
        "severity": "medium"
    },
    {
        "pattern": r"Accepted publickey for (\S+) from (\S+)",
        "event_type": "ssh_success",
        "severity": "info"
    },
    {
        "pattern": r"Accepted password for (\S+) from (\S+)",
        "event_type": "ssh_success",
        "severity": "info"
    },
    {
        "pattern": r"Accepted keyboard-interactive/pam for (\S+) from (\S+)",
        "event_type": "ssh_success",
        "severity": "info"
    },
    {
        "pattern": r"error: maximum authentication attempts exceeded for (\S+) from (\S+)",
        "event_type": "ssh_bruteforce",
        "severity": "high"
    },
    {
        "pattern": r"[Tt]oo many authentication failures for (\S+) from (\S+)",
        "event_type": "ssh_bruteforce",
        "severity": "high"
    },
    {
        "pattern": r"Connection closed by (?:authenticating|invalid) user (\S+) (\S+)",
        "event_type": "ssh_disconnect",
        "severity": "low"
    },
    {
        "pattern": r"Disconnected from (?:authenticating|invalid) user (\S+) (\S+)",
        "event_type": "ssh_disconnect",
        "severity": "low"
    },
    {
        "pattern": r"pam_unix\(sshd:session\): session opened for user (\S+)",
        "event_type": "ssh_session_opened",
        "severity": "info"
    },
    {
        "pattern": r"pam_unix\(sshd:session\): session closed for user (\S+)",
        "event_type": "ssh_session_closed",
        "severity": "info"
    },
    {
        "pattern": r"sudo:\s+(\S+)\s+:.*COMMAND=(.*)",
        "event_type": "sudo_command",
        "severity": "low",
        "fields": {"username": 1, "command": 2}
    },
    {
        "pattern": r"sudo:.*authentication failure;.*user=(\S+)",
        "event_type": "sudo_failed",
        "severity": "medium"
    },
    {
        "pattern": r"su:.*FAILED SU \(to \S+\) (\S+) on",
        "event_type": "su_failed",
        "severity": "medium"
    },
    {
        "pattern": r"pam_unix\(su:session\): session opened for user (\S+) by",
        "event_type": "su_session",
        "severity": "high"
    },
    {
        "pattern": r"useradd\[\d+\]: new user: name=(\S+),",
        "event_type": "user_added",
        "severity": "high"
    },
    {
        "pattern": r"userdel\[\d+\]: delete user '(\S+)'",
        "event_type": "user_deleted",
        "severity": "high"
    },
    {
        "pattern": r"groupadd\[\d+\]: new group: name=(\S+),",
        "event_type": "group_added",
        "severity": "medium"
    },
    {
        "pattern": r"usermod\[\d+\]: add '(\S+)' to group '(\S+)'",
        "event_type": "group_modified",
        "severity": "high",
        "fields": {"username": 1, "group": 2}
    },
    {
        "pattern": r"(?:passwd|chpasswd)\[\d+\]: password changed for (\S+)",
        "event_type": "password_changed",
        "severity": "medium"
    },
    {
        "pattern": r"login\[\d+\]: FAILED LOGIN .* FOR '(\S+)'",
        "event_type": "login_failed",
        "severity": "medium"
    },
    {
        "pattern": r"pam_unix\(login:session\): session opened for user (\S+)",
        "event_type": "login_session",
        "severity": "info"
    },
]


def send_log(username, ip, raw_line, event_type, severity):
    payload = {
        "agent_id": socket.gethostname(),
        "username": username,
        "message": raw_line,
        "source": "linux-auth",
        "event_type": event_type,
        "source_ip": ip,
        "severity": severity
    }
    
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": API_KEY,
        "User-Agent": "LogSec-Agent",
        "Accept": "application/json"
    }
    
    try:
        response = requests.post(SERVER_URL, headers=headers, json=payload, timeout=5)
        
        if response.status_code == 200:
            print(f"[+] Sent {event_type}: {username} from {ip}")
        else:
            print(f"[-] Error: {response.status_code}: {response.text}")
            
    except requests.exceptions.RequestException as e:
        print(f"[!] Network error, could not reach server: {e}")

def tail_file(filepath, rule_set):
    try:
        with open(filepath, "r") as f:
            f.seek(0, 2)
            while True:
                line = f.readline()
                if not line:
                    time.sleep(0.5)
                    continue
                
                process_line(line, rule_set)
                
    except FileNotFoundError:
        print(f"[!] Error: The file {filepath} does not exist.")
    except PermissionError:
        print(f"[!] Error: Permission denied. Run the agent with sudo.")
    except Exception as e:
        print(f"[!] Unexpected error reading file: {e}")
        
def process_line(line, rule_set):
    for rule in rule_set:
        match = re.search(rule["pattern"], line)
        if not match:
            continue

        fields = rule.get("fields", {"username": 1, "source_ip": 2})
        groups = match.groups()

        username = "unknown"
        if "username" in fields and fields["username"] <= len(groups):
            username = groups[fields["username"] - 1]

        ip = "localhost"
        if "source_ip" in fields and fields["source_ip"] <= len(groups):
            ip = groups[fields["source_ip"] - 1]

        send_log(username, ip, line.strip(), rule["event_type"], rule["severity"])
        break

if __name__ == "__main__":
    print(f"[*] Watching {LOG_FILE}...")
    try:
        tail_file(LOG_FILE, AUTH_RULES)
    except KeyboardInterrupt:
        print("\n[*] Agent stopped.")
