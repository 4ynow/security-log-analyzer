function initSiem() {
    const refreshBtn = document.getElementById('refresh-btn');
    const canvas = document.getElementById('siem-chart');
    const total = document.getElementById('siem-total');
    const stats = document.getElementById('siem-stats');
    const recent = document.getElementById('siem-recent');
    const types = document.getElementById('siem-types');

    if (!canvas || !total || !stats || !recent || !types) return;

    Chart.defaults.font.family = "'Roboto', sans-serif";
    Chart.defaults.color = '#64748b';

    let chart;
    let token = 0;

    async function load() {
        const t = ++token;
        try {
            const res = await fetch('/server/api/siem.php');
            if (!res.ok) { console.error('SIEM HTTP', res.status); return; }
            const data = await res.json();
            if (t !== token) return;
            renderChart(data.months);
            renderTotals(data);
            renderRecent(data.recent);
            renderTypes(data.types);
        } catch (e) { console.error(e); }
    }

    function renderChart(months) {
        const counts = {};
        months.forEach(m => { counts[m.month] = Number(m.count); });

        const labels = [];
        const values = [];

        if (months.length) {
            const now = new Date();
            let [y, m] = months[0].month.split('-').map(Number);
            while (y < now.getUTCFullYear() || (y === now.getUTCFullYear() && m <= now.getUTCMonth() + 1)) {
                const key = `${y}-${String(m).padStart(2, '0')}`;
                labels.push(new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }));
                values.push(counts[key] || 0);
                m++;
                if (m > 12) { m = 1; y++; }
            }
        }

        if (chart) chart.destroy();
        chart = new Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    data: values,
                    borderColor: '#0078d4',
                    backgroundColor: 'rgba(0, 120, 212, 0.08)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0,
                    pointRadius: 3,
                    pointHoverRadius: 5,
                    pointBackgroundColor: '#0078d4',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { intersect: false, mode: 'index' },
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 12 }, grid: { display: false }, border: { display: false } },
                    y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9', drawTicks: false }, border: { display: false } }
                }
            }
        });
    }

    function renderTotals(data) {
        total.textContent = data.total.toLocaleString();

        const items = [
            [data.today, 'Today'],
            [data.week, '7 Days'],
            [data.month, 'Month'],
            [data.year, 'Year'],
            [data.critical, 'Critical'],
            [data.high, 'High'],
            [data.medium, 'Medium'],
            [data.agents, 'Agents']
        ];

        stats.innerHTML = '';
        items.forEach(([value, label]) => {
            const box = document.createElement('div');
            box.className = 'siem-stat';

            const val = document.createElement('span');
            val.className = 'avg-value';
            val.textContent = value.toLocaleString();

            const lab = document.createElement('span');
            lab.className = 'avg-label';
            lab.textContent = label;

            box.appendChild(val);
            box.appendChild(lab);
            stats.appendChild(box);
        });
    }

    function showEmpty(el, text) {
        const empty = document.createElement('p');
        empty.className = 'empty-state';
        empty.textContent = text;
        el.appendChild(empty);
    }

    function renderRecent(logs) {
        recent.innerHTML = '';
        if (!logs.length) {
            showEmpty(recent, 'No events yet.');
            return;
        }

        logs.forEach(log => {
            const row = document.createElement('div');
            row.className = 'siem-row';

            const dot = document.createElement('span');
            dot.className = `siem-dot sev-text-${(log.severity || 'info').toLowerCase()}`;

            const name = document.createElement('div');
            name.className = 'siem-name';
            name.textContent = log.event_type;

            const sub = document.createElement('div');
            sub.className = 'siem-sub';
            sub.textContent = `${log.source_ip || 'localhost'} · ${log.username || 'unknown'}`;

            const time = document.createElement('div');
            time.className = 'siem-time';
            time.textContent = log.timestamp;

            row.appendChild(dot);
            row.appendChild(name);
            row.appendChild(sub);
            row.appendChild(time);
            recent.appendChild(row);
        });
    }

    function renderTypes(list) {
        types.innerHTML = '';
        if (!list.length) {
            showEmpty(types, 'No events yet.');
            return;
        }

        list.forEach(item => {
            const row = document.createElement('div');
            row.className = 'siem-row';

            const name = document.createElement('div');
            name.className = 'siem-name';
            name.textContent = item.event_type;

            const count = document.createElement('div');
            count.className = 'siem-count';
            count.textContent = Number(item.count).toLocaleString();

            row.appendChild(name);
            row.appendChild(count);
            types.appendChild(row);
        });
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', load);
    }

    load();

    if (typeof initSearch === 'function') initSearch();
}
