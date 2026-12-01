const EVENT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

async function initEvents() {
    const tbody = document.getElementById('events-body');
    const monthSelect = document.getElementById('event-month');
    const yearSelect = document.getElementById('event-year');
    const refreshBtn = document.getElementById('event-refresh-btn');
    const detailsContent = document.getElementById('event-details-content');

    if (!tbody || !monthSelect || !yearSelect || !refreshBtn || !detailsContent) return;

    const exportBtn = document.getElementById('export-csv-btn');
    const modal = document.getElementById('export-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const downloadBtn = document.getElementById('modal-download-btn');
    const csvPreview = document.getElementById('csv-preview');

    let currentData = [];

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

    const CSV_HEADERS = ['last_seen', 'event_type', 'severity', 'source_ip', 'agent_id', 'count', 'message'];

    function buildCsv() {
        const esc = (v) => {
            const s = String(v ?? '');
            return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        };
        const lines = [CSV_HEADERS.join(',')];
        currentData.forEach(r => lines.push(CSV_HEADERS.map(h => esc(r[h])).join(',')));
        return lines.join('\n');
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

            tbody.innerHTML = '';
            detailsContent.innerHTML = '<p class="empty-state">Select an event from the list to view details.</p>';

            data.forEach(event => {
                const severity = (event.severity || 'info').toLowerCase();
                const tr = document.createElement('tr');
                const values = [
                    event.last_seen,
                    event.event_type,
                    severity.toUpperCase(),
                    event.source_ip || 'localhost',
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
            });
        } catch (e) {
            if (token === fetchToken) {
                detailsContent.innerHTML = '<p class="empty-state">Failed to load events.</p>';
            }
        }
    }

    if (exportBtn && modal && closeModalBtn && downloadBtn && csvPreview) {
        exportBtn.addEventListener('click', () => {
            const csv = buildCsv();
            const lines = csv.split('\n');
            csvPreview.textContent = lines.slice(0, 8).join('\n') + (lines.length > 8 ? '\n…' : '');
            modal.classList.add('active');
        });

        downloadBtn.addEventListener('click', () => {
            downloadCsv(buildCsv());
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
}
