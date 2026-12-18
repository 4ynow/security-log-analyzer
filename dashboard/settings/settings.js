function initSettings() {
    const navItems = document.querySelectorAll('.settings-nav-item');
    const panels = document.querySelectorAll('.settings-panel');

    navItems.forEach((item, i) => {
        item.addEventListener('click', () => {
            navItems.forEach((n) => n.classList.remove('active'));
            panels.forEach((p) => p.classList.remove('active'));
            item.classList.add('active');
            if (panels[i]) panels[i].classList.add('active');
        });
    });

    document.querySelectorAll('[data-copy]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            let ok = false;
            try {
                await navigator.clipboard.writeText(btn.dataset.copy);
                ok = true;
            } catch (e) {}
            showTooltip(btn, ok ? 'Copied to clipboard' : 'Copy failed');
        });
    });

    function showTooltip(anchor, text) {
        anchor.querySelectorAll('.copy-tooltip').forEach((t) => t.remove());
        const tip = document.createElement('span');
        tip.className = 'copy-tooltip';
        tip.textContent = text;
        anchor.appendChild(tip);
        setTimeout(() => tip.remove(), 1500);
    }

    const countEl = document.getElementById('settings-log-count');
    if (countEl) {
        fetch('/server/api/export.php')
            .then((res) => res.json())
            .then((logs) => { countEl.textContent = logs.length; })
            .catch(() => { countEl.textContent = '—'; });
    }

    const exportJson = document.getElementById('settings-export-json');
    const exportCsv = document.getElementById('settings-export-csv');
    if (exportJson) exportJson.addEventListener('click', () => doExport('json'));
    if (exportCsv) exportCsv.addEventListener('click', () => doExport('csv'));

    async function doExport(format) {
        try {
            const res = await fetch('/server/api/export.php');
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const logs = await res.json();
            const stamp = new Date().toISOString().slice(0, 10);
            if (format === 'csv') {
                downloadCsv(logs, 'logsec-' + stamp + '.csv');
            } else {
                downloadText(JSON.stringify(logs, null, 2), 'logsec-' + stamp + '.json', 'application/json');
            }
            showMsg(exportJson, 'Exported ' + logs.length + ' logs.', true);
        } catch (e) {
            showMsg(exportJson, 'Export failed: ' + e.message, false);
        }
    }

    const clearBtn = document.getElementById('settings-clear');
    if (clearBtn) {
        clearBtn.addEventListener('click', async () => {
            if (!confirm('Delete every log? This cannot be undone.')) return;
            try {
                const res = await fetch('/server/api/clear.php', {
                    method: 'POST',
                    headers: { 'X-API-Key': 'key123' }
                });
                const data = await res.json();
                if (res.ok && data.ok) {
                    showMsg(clearBtn, 'All logs cleared.', true);
                    if (countEl) countEl.textContent = '0';
                } else {
                    showMsg(clearBtn, 'Clear failed.', false);
                }
            } catch (e) {
                showMsg(clearBtn, 'Clear failed: ' + e.message, false);
            }
        });
    }

    function showMsg(anchor, text, ok) {
        const panel = anchor.closest('.settings-panel');
        const msg = panel ? panel.querySelector('.settings-message') : null;
        if (!msg) return;
        clearTimeout(msg._timer);
        msg.textContent = text;
        msg.classList.remove('ok', 'error');
        msg.classList.add(ok ? 'ok' : 'error');
        msg._timer = setTimeout(() => {
            msg.textContent = '';
            msg.classList.remove('ok', 'error');
        }, 3000);
    }

    function downloadText(text, filename, type) {
        const blob = new Blob([text], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function downloadCsv(rows, filename) {
        if (!rows.length) { showMsg(exportJson, 'No logs to export.', false); return; }
        const headers = ['id', 'timestamp', 'severity', 'event_type', 'source', 'source_ip', 'username', 'agent_id', 'os', 'message'];
        const esc = (v) => {
            const s = String(v ?? '');
            return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        };
        const lines = [headers.join(',')];
        rows.forEach((r) => lines.push(headers.map((h) => esc(r[h])).join(',')));
        downloadText(lines.join('\n'), filename, 'text/csv');
    }
}
