const app = document.getElementById("app");
const allSidebarItems = document.querySelectorAll(".sidebar-item");
const homeBtn = document.getElementById("nav-home");
const eventsBtn = document.getElementById("nav-events");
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

function handleRoute() {
    const hash = window.location.hash || "#home";
    if (hash === "#events") {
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
if (logoBtn) {
    logoBtn.addEventListener("click", () => navigateTo("#home"));
}

allSidebarItems.forEach((item) => {
    item.addEventListener("click", () => {
        if (item !== homeBtn && item !== eventsBtn) {
            setActiveItem(item);
        }
    });
});

handleRoute();
