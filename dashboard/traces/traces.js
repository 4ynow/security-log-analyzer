function initTraces() {
    const input = document.getElementById('search-input');
    const month = document.getElementById('time-month');
    const year = document.getElementById('time-year');
    const refreshBtn = document.getElementById('refresh-btn');
    const timeline = document.getElementById('timeline');
    const count = document.getElementById('result-count');
    const pager = document.getElementById('pager');
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    const pageInfo = document.getElementById('page-info');

    if (!input || !month || !year || !timeline) return;

    let token = 0;
    let timer;
    let page = 1;

    const now = new Date();
    for (let y = now.getUTCFullYear(); y > now.getUTCFullYear() - 5; y--) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        year.appendChild(opt);
    }
    year.value = now.getUTCFullYear();
    month.value = now.getUTCMonth() + 1;

    function periodLabel() {
        const m = month.value === '0' ? '' : `${month.options[month.selectedIndex].text} `;
        return `${m}${year.value}`;
    }

    function updatePager(data) {
        if (count) {
            count.textContent = data
                ? `${periodLabel()} · ${data.total.toLocaleString()} ${data.total === 1 ? 'event' : 'events'}`
                : '';
        }
        if (!pager || !prevBtn || !nextBtn || !pageInfo) return;
        pager.style.display = data && data.pages > 1 ? '' : 'none';
        if (!data) return;
        pageInfo.textContent = `Page ${data.page} of ${data.pages}`;
        prevBtn.disabled = data.page <= 1;
        nextBtn.disabled = data.page >= data.pages;
    }

    function load(keepPage) {
        if (!keepPage) page = 1;
        search();
    }

    async function search() {
        const t = ++token;
        const q = input.value.trim();
        if (!q) {
            timeline.innerHTML = '<div class="empty-state">Enter a user, IP or machine to see its events.</div>';
            updatePager(null);
            return;
        }
        try {
            const res = await fetch(`/server/api/traces.php?entity=${encodeURIComponent(q)}&year=${year.value}&month=${month.value}&page=${page}`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (t !== token) return;
            page = data.page;
            render(data.logs);
            updatePager(data);
        } catch (e) {
            if (t !== token) return;
            console.error(e);
            timeline.innerHTML = '';
            const err = document.createElement('div');
            err.className = 'empty-state';
            err.textContent = `Failed to load traces: ${e.message}`;
            timeline.appendChild(err);
            updatePager(null);
        }
    }

    function render(logs) {
        timeline.innerHTML = '';
        if (timeline.parentElement) timeline.parentElement.scrollTop = 0;

        if (!logs.length) {
            const empty = document.createElement('div');
            empty.className = 'empty-state';
            empty.textContent = `No events found for ${periodLabel()}.`;
            timeline.appendChild(empty);
            return;
        }

        logs.forEach(log => {
            const event = document.createElement('div');
            event.className = 'timeline-event';

            const marker = document.createElement('div');
            marker.className = 'timeline-marker';

            const dot = document.createElement('span');
            dot.className = `timeline-dot sev-text-${(log.severity || 'info').toLowerCase()}`;

            marker.appendChild(dot);

            const body = document.createElement('div');
            body.className = 'timeline-card-body';

            const header = document.createElement('div');
            header.className = 'timeline-header';

            const time = document.createElement('span');
            time.className = 'timeline-time';
            time.textContent = log.timestamp;

            const type = document.createElement('span');
            type.className = 'timeline-type';
            type.textContent = log.event_type;

            const origin = document.createElement('span');
            origin.className = 'timeline-origin';
            origin.textContent = log.source_ip || log.username || log.agent_id || 'unknown';

            header.appendChild(time);
            header.appendChild(type);
            header.appendChild(origin);

            const message = document.createElement('div');
            message.className = 'timeline-message';
            message.textContent = log.message || '';

            body.appendChild(header);
            body.appendChild(message);

            event.appendChild(marker);
            event.appendChild(body);
            timeline.appendChild(event);
        });
    }

    input.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => load(false), 300);
    });

    month.addEventListener('change', () => load(false));
    year.addEventListener('change', () => load(false));

    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => load(true));
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            page = Math.max(1, page - 1);
            load(true);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            page += 1;
            load(true);
        });
    }

    load(false);
}
