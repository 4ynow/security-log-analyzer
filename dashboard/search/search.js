function initSearch() {
    const input = document.getElementById('search-input');
    if (!input) return;

    let dropdown = document.getElementById('search-dropdown');
    if (!dropdown) {
        dropdown = document.createElement('div');
        dropdown.id = 'search-dropdown';
        dropdown.className = 'search-dropdown';
        document.body.appendChild(dropdown);
    }

    function positionDropdown() {
        const rect = input.getBoundingClientRect();
        dropdown.style.position = 'fixed';
        dropdown.style.top = (rect.bottom + 6) + 'px';
        dropdown.style.left = rect.left + 'px';
        dropdown.style.width = rect.width + 'px';
        dropdown.style.right = 'auto';
    }

    let token = 0;

    input.addEventListener('input', () => {
        const q = input.value.trim();
        if (!q) {
            dropdown.innerHTML = '';
            dropdown.classList.remove('active');
            return;
        }
        positionDropdown();
        search(q);
    });

    window.addEventListener('resize', () => {
        if (dropdown.classList.contains('active')) positionDropdown();
    });

    document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && e.target !== input) {
            dropdown.classList.remove('active');
        }
    });

    async function search(q) {
        const t = ++token;
        try {
            const res = await fetch(`/server/api/search.php?q=${encodeURIComponent(q)}`);
            if (!res.ok) { console.error('Search HTTP', res.status); return; }
            if (t !== token) return;
            const data = await res.json();
            render(data);
        } catch (e) { console.error(e); }
    }

    function render(logs) {
        dropdown.innerHTML = '';
        if (!logs.length) {
            const empty = document.createElement('div');
            empty.className = 'search-empty';
            empty.textContent = 'No results';
            dropdown.appendChild(empty);
            dropdown.classList.add('active');
            return;
        }

        logs.forEach(log => {
            const item = document.createElement('div');
            item.className = 'search-item';

            const top = document.createElement('div');
            top.className = 'search-item-top';

            const sev = document.createElement('span');
            sev.className = `sev-text-${(log.severity || 'info').toLowerCase()}`;
            sev.textContent = (log.severity || 'info').toUpperCase();

            const type = document.createElement('span');
            type.className = 'search-item-type';
            type.textContent = log.event_type;

            const time = document.createElement('span');
            time.className = 'search-item-time';
            time.textContent = log.timestamp;

            top.appendChild(sev);
            top.appendChild(type);
            top.appendChild(time);

            const sub = document.createElement('div');
            sub.className = 'search-item-sub';
            sub.textContent = `${log.source_ip || 'localhost'} · ${log.username || 'unknown'} · ${log.source}`;

            const msg = document.createElement('div');
            msg.className = 'search-item-msg';
            msg.textContent = log.message;

            item.appendChild(top);
            item.appendChild(sub);
            item.appendChild(msg);

            item.addEventListener('click', () => {
                window.location.hash = `#search?q=${encodeURIComponent(input.value.trim())}`;
            });

            dropdown.appendChild(item);
        });

        dropdown.classList.add('active');
    }
}

function initSearchPage() {
    const input = document.getElementById('search-input');
    const tbody = document.getElementById('search-results');
    const refreshBtn = document.getElementById('search-refresh-btn');
    const selectAll = document.getElementById('search-select-all');
    const deleteBtn = document.getElementById('search-delete-btn');
    const exportBtn = document.getElementById('search-export-btn');
    const modal = document.getElementById('search-export-modal');
    const closeModalBtn = document.getElementById('search-close-modal');
    const downloadBtn = document.getElementById('search-download-btn');
    const csvPreview = document.getElementById('search-csv-preview');
    const detailModal = document.getElementById('search-detail-modal');
    const detailClose = document.getElementById('search-detail-close');
    const detailTitle = document.getElementById('search-detail-title');
    const detailContent = document.getElementById('search-detail-content');

    if (!input || !tbody) return;

    let currentData = [];
    const selected = new Set();
    let token = 0;

    input.addEventListener('input', () => {
        const q = input.value.trim();
        if (!q) {
            tbody.innerHTML = '';
            return;
        }
        search(q);
    });

    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            const q = input.value.trim();
            if (q) search(q);
        });
    }

    async function search(q) {
        const t = ++token;
        try {
            const res = await fetch(`/server/api/search.php?q=${encodeURIComponent(q)}`);
            if (!res.ok) { console.error('Search HTTP', res.status); return; }
            if (t !== token) return;
            const data = await res.json();
            currentData = data;
            selected.clear();
            if (selectAll) selectAll.checked = false;
            tbody.innerHTML = '';
            data.forEach(renderRow);
        } catch (e) { console.error(e); }
    }

    function renderRow(log) {
        const severity = (log.severity || 'info').toLowerCase();
        const tr = document.createElement('tr');

        const tdCheck = document.createElement('td');
        tdCheck.className = 'check-col';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'row-check';
        cb.addEventListener('click', (e) => e.stopPropagation());
        cb.addEventListener('change', () => {
            if (cb.checked) selected.add(log.id);
            else selected.delete(log.id);
        });
        tdCheck.appendChild(cb);
        tr.appendChild(tdCheck);

        const cells = [
            log.timestamp,
            log.event_type,
            severity.toUpperCase(),
            log.source_ip || 'localhost',
            log.os || 'unknown',
            log.username || 'unknown',
            log.message || ''
        ];

        cells.forEach((value, idx) => {
            const td = document.createElement('td');
            td.textContent = value;
            if (idx === 2) td.className = `sev-text-${severity}`;
            tr.appendChild(td);
        });

        tr.addEventListener('click', () => showDetail(log));
        tbody.appendChild(tr);
    }

    function showDetail(log) {
        if (!detailModal || !detailTitle || !detailContent) return;
        detailTitle.textContent = log.event_type || 'unknown';
        detailContent.innerHTML = '';
        const fields = [
            ['Severity', (log.severity || 'info').toUpperCase()],
            ['Timestamp', log.timestamp],
            ['Source', log.source],
            ['Origin (IP)', log.source_ip || 'localhost'],
            ['Username', log.username || 'unknown'],
            ['Agent', log.agent_id],
            ['OS', log.os || 'unknown'],
            ['Message', log.message]
        ];
        fields.forEach(([label, value]) => {
            const row = document.createElement('div');
            row.className = 'detail-row';
            const l = document.createElement('div');
            l.className = 'detail-label';
            l.textContent = label;
            const v = document.createElement('div');
            v.className = 'detail-value';
            v.textContent = value;
            row.appendChild(l);
            row.appendChild(v);
            detailContent.appendChild(row);
        });
        detailModal.classList.add('active');
    }

    if (selectAll) {
        selectAll.addEventListener('change', () => {
            selected.clear();
            if (selectAll.checked) {
                currentData.forEach(log => selected.add(log.id));
            }
            tbody.querySelectorAll('.row-check').forEach(cb => { cb.checked = selectAll.checked; });
        });
    }

    if (deleteBtn) {
        deleteBtn.addEventListener('click', async () => {
            if (selected.size === 0) return;
            if (!confirm(`Delete ${selected.size} selected log(s)?`)) return;
            try {
                const res = await fetch('/server/api/delete.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-API-Key': 'key123' },
                    body: JSON.stringify(Array.from(selected).map(id => ({ id })))
                });
                if (res.ok) {
                    const q = input.value.trim();
                    if (q) search(q);
                }
            } catch (e) { console.error(e); }
        });
    }

    const CSV_HEADERS = ['timestamp', 'event_type', 'severity', 'source_ip', 'os', 'username', 'message'];

    function buildCsv(rows) {
        const esc = (v) => {
            const s = String(v ?? '');
            return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        };
        const lines = [CSV_HEADERS.join(',')];
        rows.forEach(r => lines.push(CSV_HEADERS.map(h => esc(r[h])).join(',')));
        return lines.join('\n');
    }

    function selectedRows() {
        return currentData.filter(log => selected.has(log.id));
    }

    function downloadCsv(csv) {
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'search-results.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    if (exportBtn && modal && closeModalBtn && downloadBtn && csvPreview) {
        exportBtn.addEventListener('click', () => {
            const rows = selected.size > 0 ? selectedRows() : currentData;
            const csv = buildCsv(rows);
            const lines = csv.split('\n');
            csvPreview.textContent = lines.slice(0, 8).join('\n') + (lines.length > 8 ? '\n…' : '');
            modal.classList.add('active');
        });

        downloadBtn.addEventListener('click', () => {
            const rows = selected.size > 0 ? selectedRows() : currentData;
            downloadCsv(buildCsv(rows));
            modal.classList.remove('active');
        });

        closeModalBtn.addEventListener('click', () => modal.classList.remove('active'));
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });
    }

    if (detailModal && detailClose) {
        detailClose.addEventListener('click', () => detailModal.classList.remove('active'));
        detailModal.addEventListener('click', (e) => { if (e.target === detailModal) detailModal.classList.remove('active'); });
    }

    const m = window.location.hash.match(/[?&]q=([^&]+)/);
    if (m) {
        input.value = decodeURIComponent(m[1]);
        search(input.value);
    }
}
