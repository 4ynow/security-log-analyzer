let timelineChartInstance = null;
let metricChartInstance = null;

Chart.defaults.font.family = "'Roboto', sans-serif";
Chart.defaults.color = '#64748b';

function buildExpectedLabels(range) {
    const now = Date.now();
    const HOUR = 3600000;
    const DAY = 86400000;
    const labels = [];

    if (range === '24h') {
        const start = Math.floor((now - 24 * HOUR) / HOUR) * HOUR;
        for (let i = 0; i < 25; i++) {
            const iso = new Date(start + i * HOUR).toISOString();
            labels.push({
                key: iso.slice(0, 10) + ' ' + iso.slice(11, 13) + ':00:00',
                display: iso.slice(11, 16)
            });
        }
    } else {
        const days = range === '7d' ? 7 : 30;
        const start = Math.floor((now - days * DAY) / DAY) * DAY;
        for (let i = 0; i <= days; i++) {
            const dateStr = new Date(start + i * DAY).toISOString().slice(0, 10);
            labels.push({ key: dateStr, display: dateStr });
        }
    }
    return labels;
}

async function updateTimelineChart(range) {
    const response = await fetch(`/server/api/timeline.php?range=${range}`);
    const data = await response.json();

    const expected = buildExpectedLabels(range);
    const counts = {};
    data.forEach(item => { counts[item.time] = item.count; });

    const canvas = document.getElementById('events-chart');

    if (timelineChartInstance && timelineChartInstance.canvas !== canvas) {
        timelineChartInstance.destroy();
        timelineChartInstance = null;
    }

    const chartLabels = expected.map(e => e.display);
    const chartData = expected.map(e => counts[e.key] || 0);

    if (timelineChartInstance) {
        timelineChartInstance.data.labels = chartLabels;
        timelineChartInstance.data.datasets[0].data = chartData;
        timelineChartInstance.update();
        return;
    }

    timelineChartInstance = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
            labels: chartLabels,
            datasets: [{
                data: chartData,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.08)',
                borderWidth: 2,
                fill: true,
                tension: 0.3,
                pointRadius: 3,
                pointHoverRadius: 5,
                pointBackgroundColor: '#3b82f6',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 1.5,
                pointHoverBackgroundColor: '#ffffff',
                pointHoverBorderColor: '#3b82f6',
                pointHoverBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { intersect: false, mode: 'index' },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#1e293b',
                    titleColor: '#f1f5f9',
                    bodyColor: '#cbd5e1',
                    padding: 10,
                    cornerRadius: 8,
                    displayColors: false
                }
            },
            scales: {
                x: {
                    ticks: { maxRotation: 0, minRotation: 0, autoSkip: true, maxTicksLimit: 8, color: '#64748b', padding: 8 },
                    grid: { display: false },
                    border: { display: false }
                },
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0, color: '#64748b', padding: 8 },
                    grid: { color: '#eef2f6', drawTicks: false },
                    border: { display: false }
                }
            }
        }
    });
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function makeEmptyBox() {
    const box = document.createElement('div');
    box.className = 'calendar-box empty';
    return box;
}

async function renderCalendar(month, year) {
    const response = await fetch(`/server/api/calendar.php?month=${month}&year=${year}`);
    const data = await response.json();

    const dateData = {};
    data.forEach(item => {
        dateData[item.date] = {
            severity: item.top_severity,
            count: item.total_events
        };
    });

    const calendarView = document.getElementById('calendar-view');
    calendarView.innerHTML = '';

    const daysInMonth = new Date(year, month, 0).getDate();
    const firstDayIndex = new Date(year, month - 1, 1).getDay();

    for (let i = 0; i < firstDayIndex; i++) {
        calendarView.appendChild(makeEmptyBox());
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const info = dateData[dateStr];

        const box = document.createElement('div');
        box.className = 'calendar-box';
        box.textContent = day;

        const now = new Date();
        const isToday = day === now.getDate() && Number(month) === now.getMonth() + 1 && Number(year) === now.getFullYear();
        if (isToday) box.classList.add('today');

        if (info) {
            box.classList.add(`cal-${info.severity}`);
            box.title = `${dateStr} · ${info.count} events`;
        } else {
            box.title = `${dateStr} · No events`;
        }

        calendarView.appendChild(box);
    }

    const totalCells = Math.ceil((firstDayIndex + daysInMonth) / 7) * 7;
    const trailing = totalCells - firstDayIndex - daysInMonth;
    for (let i = 0; i < trailing; i++) {
        calendarView.appendChild(makeEmptyBox());
    }
}

function initCalendar() {
    const monthSelect = document.getElementById('cal-month');
    const yearSelect = document.getElementById('cal-year');
    if (!monthSelect || !yearSelect) return;

    monthSelect.innerHTML = '';
    yearSelect.innerHTML = '';

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    MONTHS.forEach((m, i) => {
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

    const refresh = () => renderCalendar(monthSelect.value, yearSelect.value);
    monthSelect.onchange = refresh;
    yearSelect.onchange = refresh;

    renderCalendar(currentMonth, currentYear);
}

async function updateMetricChart(range) {
    const canvas = document.getElementById('event-metric-chart');
    const legendContainer = document.getElementById('metric-legend');
    if (!canvas || !legendContainer) return;

    const response = await fetch(`/server/api/severity.php?range=${range}`);
    const data = await response.json();

    const colorMap = {
        critical: '#b91c1c',
        high:     '#ea580c',
        medium:   '#f59e0b',
        low:      '#0078d4',
        info:     '#94a3b8'
    };

    const severities = ['critical', 'high', 'medium', 'low', 'info'];

    const labels = [];
    const counts = [];
    const colors = [];

    let total = 0;
    data.forEach(item => { total += parseInt(item.count); });

    legendContainer.innerHTML = '';

    severities.forEach(sev => {
        const found = data.find(d => d.severity.toLowerCase() === sev);
        const count = found ? parseInt(found.count) : 0;
        const percent = total > 0 ? Math.round((count / total) * 100) : 0;

        labels.push(sev.toUpperCase());
        counts.push(count);
        colors.push(colorMap[sev]);

        const legendItem = document.createElement('div');
        legendItem.className = 'legend-item';

        const dot = document.createElement('div');
        dot.className = 'legend-dot';
        dot.style.backgroundColor = colorMap[sev];

        legendItem.appendChild(dot);
        legendItem.appendChild(document.createTextNode(`${sev.toUpperCase()} (${percent}%)`));

        legendContainer.appendChild(legendItem);
    });

    if (metricChartInstance) {
        metricChartInstance.destroy();
    }

    metricChartInstance = new Chart(canvas.getContext('2d'), {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: counts,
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
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#1e293b',
                    titleColor: '#f1f5f9',
                    bodyColor: '#cbd5e1',
                    padding: 10,
                    cornerRadius: 6,
                    displayColors: false
                }
            }
        }
    });
}

async function updateSummaryTable(range) {
    const tbody = document.getElementById('summary-body');
    if (!tbody) return;

    const response = await fetch(`/server/api/summary.php?range=${range}`);
    const data = await response.json();

    tbody.innerHTML = '';

    if (data.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 3;
        td.textContent = "No events found.";
        td.style.textAlign = "center";
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
    }

    data.forEach(item => {
        const tr = document.createElement('tr');
        const tdRule = document.createElement('td');
        tdRule.className = 'rule-col';
        tdRule.textContent = item.rule;
        tdRule.title = item.rule;
        tr.appendChild(tdRule);

        const tdSev = document.createElement('td');
        const sev = (item.severity || 'info').toLowerCase();
        tdSev.textContent = sev.toUpperCase();
        tdSev.className = `sev-text-${sev}`;
        tr.appendChild(tdSev);

        const tdCount = document.createElement('td');
        tdCount.textContent = item.count;
        tr.appendChild(tdCount);

        tbody.appendChild(tr);
    });
}

function initHome() {
    const timeRange = document.getElementById('time-range');
    const canvas = document.getElementById('events-chart');
    const refreshBtn = document.getElementById('refresh-btn');

    if (timeRange && canvas) {
        timeRange.addEventListener('change', (e) => {
            const selectedRange = e.target.value;
            updateTimelineChart(selectedRange);
            updateMetricChart(selectedRange);
            updateSummaryTable(selectedRange);
        });

        updateTimelineChart('24h');
        updateMetricChart('24h');
        updateSummaryTable('24h');
    }

    initCalendar();

    if (refreshBtn) {
        refreshBtn.addEventListener("click", () => {
            const currentRange = timeRange ? timeRange.value : '24h';
            updateTimelineChart(currentRange);
            updateMetricChart(currentRange);
            updateSummaryTable(currentRange);
            initCalendar();
        });
    }
    initSearch();
}
