import sys
import time
import re
import platform
import socket
import xml.etree.ElementTree as ET
 
import requests
 
try:
    import win32evtlog
except ImportError:
    print("[!] pywin32 is required: pip install pywin32")
    sys.exit(1)
 
try:
    sys.stdout.reconfigure(errors="replace")
except Exception:
    pass
 
SERVER_URL = "http://127.0.0.1:8080/server/ingest.php"
API_KEY = "key123"
 
OS_NAME = platform.system().lower()
NS = "{http://schemas.microsoft.com/win/2004/08/events/event}"
 
IGNORED_USERS = re.compile(r"^(SYSTEM|LOCAL SERVICE|NETWORK SERVICE|ANONYMOUS LOGON|DWM-\d+|UMFD-\d+|-)$|\$$", re.I)
 
 
def logon_ok(d):
    return d.get("LogonType") not in ("0", "4", "5") and not IGNORED_USERS.search(d.get("TargetUserName", "-"))
 
 
SECURITY_RULES = {
    4625: {"event_type": "logon_failed", "severity": "medium", "user": "TargetUserName", "ip": "IpAddress"},
    4624: {"event_type": "logon_success", "severity": "info", "user": "TargetUserName", "ip": "IpAddress", "filter": logon_ok},
    4740: {"event_type": "account_lockout", "severity": "high", "user": "TargetUserName"},
    4720: {"event_type": "user_added", "severity": "high", "user": "TargetUserName"},
    4726: {"event_type": "user_deleted", "severity": "high", "user": "TargetUserName"},
    4732: {"event_type": "group_modified", "severity": "high", "user": "SubjectUserName"},
    4697: {"event_type": "service_installed", "severity": "high", "user": "SubjectUserName"},
    4698: {"event_type": "task_created", "severity": "high", "user": "SubjectUserName"},
    1102: {"event_type": "audit_log_cleared", "severity": "critical", "user": "SubjectUserName"},
}
 
SYSTEM_RULES = {
    7045: {"event_type": "service_installed", "severity": "high", "user": "AccountName"},
    104: {"event_type": "log_cleared", "severity": "critical", "user": "SubjectUserName"},
}
 
LOG_SOURCES = [
    {"channel": "Security", "source": "windows-security", "rules": SECURITY_RULES},
    {"channel": "System", "source": "windows-system", "rules": SYSTEM_RULES},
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
    if not ip or ip in ("-", "::", "0.0.0.0"):
        return "localhost"
    if ip.startswith("::ffff:"):
        ip = ip[7:]
    return ip
 
 
def parse_event(xml_text):
    root = ET.fromstring(xml_text)
    event_id = int(root.find(NS + "System").find(NS + "EventID").text)
    data = {}
    for section in ("EventData", "UserData"):
        node = root.find(NS + section)
        if node is None:
            continue
        for el in node.iter():
            if len(el) == 0 and el is not node and el.text:
                name = el.get("Name") or el.tag.split("}")[-1]
                data[name] = el.text.strip()
    return event_id, data
 
 
def process_event(xml_text, source, rule_set):
    event_id, data = parse_event(xml_text)
    rule = rule_set.get(event_id)
    if not rule:
        return
    if "filter" in rule and not rule["filter"](data):
        return
 
    username = data.get(rule["user"], "unknown")
    if not username or username == "-":
        username = "unknown"
 
    ip = clean_ip(data.get(rule["ip"], "")) if "ip" in rule else "localhost"
 
    details = ", ".join(f"{k}={v}" for k, v in data.items() if v and v != "-")
    message = f"EventID {event_id} {rule['event_type']}: {details}"[:2000]
 
    send_log(username, ip, message, source, rule["event_type"], rule["severity"])
 
 
def make_callback(source, rule_set):
    def callback(action, context, event):
        if action != win32evtlog.EvtSubscribeActionDeliver:
            return 0
        try:
            xml_text = win32evtlog.EvtRender(event, win32evtlog.EvtRenderEventXml)
            process_event(xml_text, source, rule_set)
        except Exception as e:
            print(f"[!] error processing event from {source}: {e}")
        return 0
    return callback
 
 
def main():
    handles = []
    for watcher in LOG_SOURCES:
        query = "*[System[(" + " or ".join(f"EventID={i}" for i in watcher["rules"]) + ")]]"
        try:
            handle = win32evtlog.EvtSubscribe(
                watcher["channel"],
                win32evtlog.EvtSubscribeToFutureEvents,
                None,
                Callback=make_callback(watcher["source"], watcher["rules"]),
                Context=None,
                Query=query,
            )
            handles.append(handle)
            print(f"[*] watching {watcher['channel']} ({watcher['source']})")
        except Exception as e:
            print(f"[!] cannot watch {watcher['channel']} (run as Administrator?): {e}")
 
    if not handles:
        sys.exit(1)
 
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n[*] agent stopped.")
 
 
if __name__ == "__main__":
    main()
 
