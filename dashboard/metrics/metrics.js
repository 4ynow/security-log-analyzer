const METRIC_BLUE = {
    darkest: '#003b66',
    dark:    '#005a9e',
    base:    '#0078d4',
    mid:     '#2b88d8',
    light:   '#5aa8e6',
    pale:    '#8ec9f0',
    faint:   '#c3e2f7'
};
 
const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'];
 
const SEVERITY_COLORS = {
    critical: '#b91c1c',
    high:     '#ea580c',
    medium:   '#f59e0b',
    low:      METRIC_BLUE.base,
    info:     '#94a3b8'
};
 
const charts = {};
 
function initMetrics() {
    Chart.defaults.font.family = "'Roboto', sans-serif";
    Chart.defaults.color = '#64748b';
 
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', loadAll);
 
    loadAll();
 
    if (typeof initSearch === 'function') initSearch();
}
 
function loadAll() {
    loadSeverityCharts();
    loadLatestLogs();
    loadTotalLogs();
    loadMachineStatus();
    loadAvgPerMonth();
}
 
async function fetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(url + ' -> ' + res.status);
    return res.json();
}
 
function destroyChart(key) {
    if (charts[key]) { charts[key].destroy(); delete charts[key]; }
}
 
function renderBar(id, key, labels, values, colors, opts) {
    opts = opts || {};
    const canvas = document.getElementById(id);
    if (!canvas) return;
    destroyChart(key);
 
    charts[key] = new Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                hoverBackgroundColor: colors,
                borderWidth: 0,
                borderRadius: 0,
                borderSkipped: false,
                maxBarThickness: opts.maxBarThickness || 40
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: {
                    grid: { display: false },
                    border: { display: false },
                    ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }
                },
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                    grid: { color: '#f1f5f9', drawTicks: false },
                    border: { display: false }
                }
            }
        }
    });
}
 
async function loadSeverityCharts(range = '30d') {
    try {
        const data = await fetchJSON('/server/api/severity.php?range=' + range);
        const counts = {};
        data.forEach(d => { counts[d.severity] = d.count; });
 
        const present = SEVERITY_ORDER.filter(s => counts[s] != null);
        const labels  = present.map(s => s.toUpperCase());
        const values  = present.map(s => counts[s]);
        const colors  = present.map(s => SEVERITY_COLORS[s]);
 
        renderBar('severity-bar-chart', 'bar', labels, values, colors, { maxBarThickness: 44 });
        renderSeverityPie(labels, values, colors);
    } catch (e) { console.error('severity charts', e); }
}
 
function renderSeverityPie(labels, values, colors) {
    const canvas = document.getElementById('severity-pie-chart');
    if (!canvas) return;
    destroyChart('pie');
    charts.pie = new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                hoverBackgroundColor: colors,
                borderWidth: 1,
                borderColor: '#ffffff',
                hoverOffset: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '60%',
            plugins: {
                legend: {
                    position: 'right',
                    labels: { usePointStyle: true, boxWidth: 10, padding: 16, font: { size: 12 } }
                }
            }
        }
    });
}
 
async function loadLatestLogs(range = '24h') {
    try {
        const data = await fetchJSON('/server/api/timeline.php?range=' + range);
        const counts = {};
        data.forEach(d => { counts[d.time] = d.count; });
 
        const HOUR = 3600000;
        const start = Math.floor(Date.now() / HOUR) * HOUR - 23 * HOUR;
 
        const labels = [];
        const values = [];
        for (let i = 0; i < 24; i++) {
            const iso = new Date(start + i * HOUR).toISOString();
            const key = iso.slice(0, 10) + ' ' + iso.slice(11, 13) + ':00:00';
            labels.push(iso.slice(11, 16));
            values.push(counts[key] || 0);
        }
 
        renderBar('latest-logs-chart', 'latest', labels, values, METRIC_BLUE.base, { maxBarThickness: 18 });
    } catch (e) { console.error('latest logs', e); }
}
 
async function loadTotalLogs() {
    try {
        const data = await fetchJSON('/server/api/logs_all_time.php');
        renderLine('total-logs-chart', 'total',
            data.map(d => d.time),
            data.map(d => d.count),
            { fill: true, points: false });
    } catch (e) { console.error('total logs', e); }
}
 
function renderLine(id, key, labels, values, opts) {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    destroyChart(key);
    charts[key] = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
            labels,
            datasets: [{
                data: values,
                borderColor: METRIC_BLUE.base,
                backgroundColor: 'rgba(0, 120, 212, 0.08)',
                borderWidth: 2,
                fill: opts.fill !== false,
                tension: 0,
                pointRadius: opts.points ? 2 : 0,
                pointHoverRadius: opts.points ? 4 : 0,
                pointBackgroundColor: METRIC_BLUE.base,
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
                x: { ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }, grid: { display: false }, border: { display: false } },
                y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9', drawTicks: false }, border: { display: false } }
            }
        }
    });
}
 
async function loadMachineStatus() {
    try {
        const data = await fetchJSON('/server/api/machines.php');
        const list = document.getElementById('machine-status-list');
        if (!list) return;
 
        list.innerHTML = '';
        if (!data.length) {
            list.innerHTML = '<p class="empty-state">No machines reporting.</p>';
            return;
        }
 
        const now = Date.now();
        const ONLINE_MS = 24 * 60 * 60 * 1000;
 
        data.forEach(m => {
            const lastSeen = m.last_seen ? new Date(m.last_seen.replace(' ', 'T') + 'Z').getTime() : 0;
            const online = now - lastSeen < ONLINE_MS;
 
            const row = document.createElement('div');
            row.className = 'machine-row';
 
            const dot = document.createElement('span');
            dot.className = 'machine-dot ' + (online ? 'online' : 'offline');
 
            const info = document.createElement('div');
            info.className = 'machine-info';
 
            const name = document.createElement('div');
            name.className = 'machine-name';
            name.textContent = m.hostname || m.agent_id || 'unknown';
 
            const os = document.createElement('div');
            os.className = 'machine-os';
            os.textContent = m.os || 'unknown';
 
            info.append(name, os);
 
            const count = document.createElement('div');
            count.className = 'machine-count';
            count.textContent = (m.count || 0) + ' logs';
 
            row.append(dot, info, count);
            list.appendChild(row);
        });
    } catch (e) { console.error('machine status', e); }
}
 
async function loadAvgPerMonth() {
    try {
        const data = await fetchJSON('/server/api/avg_logs.php');
        const h2 = document.querySelector('.avg-metric-wrapper h2');
        if (h2) h2.textContent = data.avg ?? 0;
 
        const spans = document.querySelectorAll('.avg-breakdown > span');
        const keys = ['Medium', 'High', 'Critical'];
        spans.forEach((span, i) => {
            const val = data[keys[i].toLowerCase()] ?? 0;
            span.innerHTML = '<span class="avg-value">' + val + '</span>' +
                             '<span class="avg-label">' + keys[i] + '</span>';
        });
    } catch (e) { console.error('avg per month', e); }
}
 
