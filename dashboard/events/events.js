const EVENT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

async function initEvents() {
    const tbody = document.getElementById('events-body');
    const monthSelect = document.getElementById('event-month');
    const yearSelect = document.getElementById('event-year');
    const refreshBtn = document.getElementById('event-refresh-btn');
    const detailsContent = document.getElementById('event-details-content');
    const selectAll = document.getElementById('select-all');
    const deleteBtn = document.getElementById('delete-selected-btn');
    const exportSelectedBtn = document.getElementById('export-selected-btn');

    const exportBtn = document.getElementById('export-csv-btn');
    const modal = document.getElementById('export-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const downloadBtn = document.getElementById('modal-download-btn');
    const csvPreview = document.getElementById('csv-preview');

    if (!tbody || !monthSelect || !yearSelect || !refreshBtn || !detailsContent) return;

    let currentData = [];
    const selected = new Set();

    monthSelect.innerHTML = '';
    yearSelect.innerHTML = '';

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    EVENT_MONTHS.forEach((m, i) => {
        const opt = document.createElement('option');
        opt.value = i + 1;
        opt.textContent = m;
        if (i + 1 === currentMonth) opt.selected = true;
        monthSelect.appendChild(opt);
    });

    for (let y = currentYear - 2; y <= currentYear + 2; y++) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        if (y === currentYear) opt.selected = true;
        yearSelect.appendChild(opt);
    }

    const CSV_HEADERS = ['last_seen', 'event_type', 'severity', 'source_ip', 'agent_id', 'os', 'count', 'message'];

    function eventKey(event) {
        return [event.event_type, event.severity, event.source_ip ?? '', event.agent_id].join('\u0001');
    }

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
        return currentData.filter(e => selected.has(eventKey(e)));
    }

    function downloadCsv(csv) {
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `events-${yearSelect.value}-${monthSelect.value}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    let fetchToken = 0;

    async function fetchEvents() {
        const token = ++fetchToken;
        const month = monthSelect.value;
        const year = yearSelect.value;

        try {
            const response = await fetch(`/server/api/events.php?month=${month}&year=${year}`);
            if (!response.ok) return;
            const data = await response.json();
            if (token !== fetchToken) return;

            currentData = data;
            selected.clear();
            if (selectAll) selectAll.checked = false;

            tbody.innerHTML = '';
            detailsContent.innerHTML = '<p class="empty-state">Select an event from the list to view details.</p>';

            data.forEach(renderRow);
        } catch (e) {
            if (token === fetchToken) {
                detailsContent.innerHTML = '<p class="empty-state">Failed to load events.</p>';
            }
        }
    }

    function renderRow(event) {
        const severity = (event.severity || 'info').toLowerCase();
        const key = eventKey(event);
        const tr = document.createElement('tr');

        const tdCheck = document.createElement('td');
        tdCheck.className = 'check-col';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.className = 'row-check';
        cb.addEventListener('click', (e) => e.stopPropagation());
        cb.addEventListener('change', () => {
            if (cb.checked) selected.add(key);
            else selected.delete(key);
        });
        tdCheck.appendChild(cb);
        tr.appendChild(tdCheck);

        const values = [
            event.last_seen,
            event.event_type,
            severity.toUpperCase(),
            event.source_ip || 'localhost',
            event.os || 'unknown',
            event.count
        ];

        values.forEach((value, idx) => {
            const td = document.createElement('td');
            td.textContent = value;
            if (idx === 2) td.className = `sev-text-${severity}`;
            tr.appendChild(td);
        });

        tr.addEventListener('click', () => {
            tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected-row'));
            tr.classList.add('selected-row');

            const fields = [
                { label: 'Event Type', value: event.event_type },
                { label: 'Severity', value: severity.toUpperCase() },
                { label: 'Last Occurred', value: event.last_seen },
                { label: 'Origin (IP)', value: event.source_ip || 'localhost' },
                { label: 'Agent', value: event.agent_id },
                { label: 'Host OS', value: event.os || 'unknown' },
                { label: 'Occurrences', value: event.count },
                { label: 'Sample Message', value: event.message }
            ];

            detailsContent.innerHTML = '';
            fields.forEach(f => {
                const row = document.createElement('div');
                row.className = 'detail-row';
                const label = document.createElement('div');
                label.className = 'detail-label';
                label.textContent = f.label;
                const val = document.createElement('div');
                val.className = 'detail-value';
                val.textContent = f.value;
                row.appendChild(label);
                row.appendChild(val);
                detailsContent.appendChild(row);
            });
        });

        tbody.appendChild(tr);
    }

    if (selectAll) {
        selectAll.addEventListener('change', () => {
            selected.clear();
            if (selectAll.checked) {
                currentData.forEach(e => selected.add(eventKey(e)));
            }
            tbody.querySelectorAll('.row-check').forEach(cb => { cb.checked = selectAll.checked; });
        });
    }

    if (deleteBtn) {
        deleteBtn.addEventListener('click', async () => {
            if (selected.size === 0) return;
            const keys = selectedRows().map(e => ({
                event_type: e.event_type,
                severity: e.severity,
                source_ip: e.source_ip ?? null,
                agent_id: e.agent_id
            }));
            if (!confirm(`Delete ${keys.length} selected event(s)?`)) return;
            try {
                const response = await fetch('/server/api/delete.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-API-Key': 'key123' },
                    body: JSON.stringify(keys)
                });
                if (response.ok) fetchEvents();
            } catch (e) {}
        });
    }

    if (exportSelectedBtn) {
        exportSelectedBtn.addEventListener('click', () => {
            const rows = selected.size > 0 ? selectedRows() : currentData;
            if (rows.length === 0) return;
            downloadCsv(buildCsv(rows));
        });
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

        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('active');
        });
    }

    monthSelect.addEventListener('change', fetchEvents);
    yearSelect.addEventListener('change', fetchEvents);
    refreshBtn.addEventListener('click', fetchEvents);

    fetchEvents();
    initSearch();
}
