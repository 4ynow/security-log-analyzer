const app = document.getElementById("app");
const allSidebarItems = document.querySelectorAll(".sidebar-item");
const homeBtn = document.getElementById("nav-home");
const eventsBtn = document.getElementById("nav-events");
const searchBtn = document.getElementById("nav-search");
const metricsBtn = document.getElementById("nav-metrics");
const tracesBtn = document.getElementById("nav-traces");
const siemBtn = document.getElementById("nav-siem");
const settingsBtn = document.getElementById("nav-settings");
const logoBtn = document.querySelector(".logo");

let routeToken = 0;

function setActiveItem(selectedItem) {
    allSidebarItems.forEach((item) => item.classList.remove("active"));
    if (selectedItem) selectedItem.classList.add("active");
}

async function loadHomeView() {
    const token = ++routeToken;
    try {
        const response = await fetch("home/home.html");
        if (!response.ok) {
            if (token === routeToken) app.textContent = "Failed to load home view.";
            return;
        }
        const html = await response.text();
        if (token !== routeToken) return;
        app.innerHTML = html;
        setActiveItem(homeBtn);
        if (typeof initHome === "function") initHome();
    } catch (e) {
        if (token === routeToken) app.textContent = "Failed to load home view.";
    }
}

async function loadEventsView() {
    const token = ++routeToken;
    try {
        const response = await fetch("events/events.html");
        if (!response.ok) {
            if (token === routeToken) app.textContent = "Failed to load events view.";
            return;
        }
        const html = await response.text();
        if (token !== routeToken) return;
        app.innerHTML = html;
        setActiveItem(eventsBtn);
        if (typeof initEvents === "function") initEvents();
    } catch (e) {
        if (token === routeToken) app.textContent = "Failed to load events view.";
    }
}

async function loadSearchView() {
    const token = ++routeToken;
    try {
        const response = await fetch("search/search.html");
        if (!response.ok) {
            if (token === routeToken) app.textContent = "Failed to load search view.";
            return;
        }
        const html = await response.text();
        if (token !== routeToken) return;
        app.innerHTML = html;
        setActiveItem(searchBtn);
        if (typeof initSearchPage === "function") initSearchPage();
    } catch (e) {
        if (token === routeToken) app.textContent = "Failed to load search view.";
    }
}

async function loadMetricsView() {
    const token = ++routeToken;
    try {
        const response = await fetch("metrics/metrics.html");
        if (!response.ok) {
            if (token === routeToken) app.textContent = "Failed to load metrics view.";
            return;
        }
        const html = await response.text();
        if (token !== routeToken) return;
        app.innerHTML = html;
        setActiveItem(metricsBtn);
        if (typeof initMetrics === "function") initMetrics();
    } catch (e) {
        if (token === routeToken) app.textContent = "Failed to load metrics view.";
    }
}

async function loadTracesView() {
    const token = ++routeToken;
    try {
        const response = await fetch("traces/traces.html");
        if (!response.ok) {
            if (token === routeToken) app.textContent = "Failed to load traces view.";
            return;
        }
        const html = await response.text();
        if (token !== routeToken) return;
        app.innerHTML = html;
        setActiveItem(tracesBtn);
        if (typeof initTraces === "function") initTraces();
    } catch (e) {
        if (token === routeToken) app.textContent = "Failed to load traces view.";
    }
}

async function loadSiemView() {
    const token = ++routeToken;
    try {
        const response = await fetch("siem/siem.html");
        if (!response.ok) {
            if (token === routeToken) app.textContent = "Failed to load SIEM view.";
            return;
        }
        const html = await response.text();
        if (token !== routeToken) return;
        app.innerHTML = html;
        setActiveItem(siemBtn);
        if (typeof initSiem === "function") initSiem();
    } catch (e) {
        if (token === routeToken) app.textContent = "Failed to load SIEM view.";
    }
}

async function loadSettingsView() {
    const token = ++routeToken;
    try {
        const response = await fetch("settings/settings.html");
        if (!response.ok) {
            if (token === routeToken) app.textContent = "Failed to load settings view.";
            return;
        }
        const html = await response.text();
        if (token !== routeToken) return;
        app.innerHTML = html;
        setActiveItem(settingsBtn);
        if (typeof initSettings === "function") initSettings();
    } catch (e) {
        if (token === routeToken) app.textContent = "Failed to load settings view.";
    }
}

function handleRoute() {
    const hash = window.location.hash || "#home";
    if (hash.startsWith("#search")) {
        loadSearchView();
    } else if (hash === "#metrics") {
        loadMetricsView();
    } else if (hash === "#traces") {
        loadTracesView();
    } else if (hash === "#siem") {
        loadSiemView();
    } else if (hash === "#settings") {
        loadSettingsView();
    } else if (hash === "#events") {
        loadEventsView();
    } else {
        loadHomeView();
    }
}

function navigateTo(hash) {
    if (window.location.hash === hash) {
        handleRoute();
    } else {
        window.location.hash = hash;
    }
}

window.addEventListener("hashchange", handleRoute);

homeBtn.addEventListener("click", () => navigateTo("#home"));

if (eventsBtn) {
    eventsBtn.addEventListener("click", () => navigateTo("#events"));
}

if (searchBtn) {
    searchBtn.addEventListener("click", () => navigateTo("#search"));
}

if (metricsBtn) {
    metricsBtn.addEventListener("click", () => navigateTo("#metrics"));
}

if (tracesBtn) {
    tracesBtn.addEventListener("click", () => navigateTo("#traces"));
}

if (siemBtn) {
    siemBtn.addEventListener("click", () => navigateTo("#siem"));
}

if (settingsBtn) {
    settingsBtn.addEventListener("click", () => navigateTo("#settings"));
}

if (logoBtn) {
    logoBtn.addEventListener("click", () => navigateTo("#home"));
}

allSidebarItems.forEach((item) => {
    item.addEventListener("click", () => {
        if (item !== homeBtn && item !== eventsBtn && item !== searchBtn && item !== metricsBtn && item !== tracesBtn && item !== siemBtn && item !== settingsBtn) {
            setActiveItem(item);
        }
    });
});

handleRoute();

