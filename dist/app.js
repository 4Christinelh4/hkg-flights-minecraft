"use strict";
// ============================================================
// HKG → Asia Cheap Flights Finder — Minecraft Edition
// Fetches live data from Kiwi Tequila API on every page load
// ============================================================
// ─── Constants ────────────────────────────────────────────────
const KIWI_API = "https://api.tequila.kiwi.com/v2/search";
const AIRLINE_MAP = {
    CX: "Cathay Pacific",
    NH: "ANA",
    JL: "JAL",
    SQ: "Singapore Airlines",
    KE: "Korean Air",
    TG: "Thai Airways",
    MH: "Malaysia Airlines",
    CZ: "China Southern",
    CA: "Air China",
    BR: "EVA Air",
};
const MAJOR_AIRLINE_CODES = new Set(Object.keys(AIRLINE_MAP));
const AIRLINE_COLORS = {
    CX: "#006564",
    NH: "#0033A0",
    JL: "#CC0000",
    SQ: "#003594",
    KE: "#8B0000",
    TG: "#6D1D8E",
    MH: "#CC0001",
    CZ: "#003DA5",
    CA: "#CC0000",
    BR: "#005A32",
};
const DESTINATIONS = [
    { code: "TYO", name: "Tokyo", flag: "⛩️", label: "Tokyo (NRT/HND)" },
    { code: "SEL", name: "Seoul", flag: "🏯", label: "Seoul (ICN/GMP)" },
    { code: "SIN", name: "Singapore", flag: "🦁", label: "Singapore (SIN)" },
    { code: "BKK", name: "Bangkok", flag: "🐘", label: "Bangkok (BKK/DMK)" },
    { code: "KUL", name: "Kuala Lumpur", flag: "🗼", label: "KL (KLIA/klia2)" },
    { code: "TPE", name: "Taipei", flag: "🏙️", label: "Taipei (TPE)" },
    { code: "OSA", name: "Osaka", flag: "🌸", label: "Osaka (KIX/ITM)" },
];
const LS_KEY_APIKEY = "kiwi_api_key";
const LS_KEY_DATE = "search_date";
// ─── Utilities ────────────────────────────────────────────────
function fmt(dateStr) {
    const d = new Date(dateStr);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${month}/${day} ${hh}:${mm}`;
}
function fmtDuration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}h${m > 0 ? ` ${m}m` : ""}`;
}
function toKiwiDate(d) {
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return `${dd}/${mm}/${d.getFullYear()}`;
}
function getSearchDates() {
    const today = new Date();
    const from = new Date(today);
    from.setDate(from.getDate() + 3);
    const to = new Date(from);
    to.setDate(to.getDate() + 14);
    return { from: toKiwiDate(from), to: toKiwiDate(to) };
}
function arrivalHour(localArrival) {
    return new Date(localArrival).getHours();
}
function isInArrivalWindow(localArrival) {
    const h = arrivalHour(localArrival);
    return h >= 13 && h < 20;
}
function isMajorAirline(airlines) {
    return airlines.some((a) => MAJOR_AIRLINE_CODES.has(a));
}
function primaryAirline(airlines) {
    return airlines.find((a) => MAJOR_AIRLINE_CODES.has(a)) ?? airlines[0] ?? "??";
}
function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
// ─── API ──────────────────────────────────────────────────────
async function fetchFlights(apiKey, dest, dateFrom, dateTo) {
    const params = new URLSearchParams({
        fly_from: "HKG",
        fly_to: dest.code,
        date_from: dateFrom,
        date_to: dateTo,
        adults: "1",
        curr: "HKD",
        limit: "50",
        sort: "price",
        vehicle_type: "aircraft",
        atime_from: "13:00",
        atime_to: "20:00",
        max_stopovers: "2",
        partner_market: "hk",
    });
    const res = await fetch(`${KIWI_API}?${params}`, {
        headers: { apikey: apiKey },
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
    }
    const json = await res.json();
    return (json.data ?? [])
        .filter((f) => isMajorAirline(f.airlines) && isInArrivalWindow(f.local_arrival))
        .map((f) => {
        const code = primaryAirline(f.airlines);
        return {
            id: f.id,
            airline: AIRLINE_MAP[code] ?? code,
            airlineCode: code,
            flyFrom: f.flyFrom,
            flyTo: f.flyTo,
            cityFrom: f.cityFrom,
            cityTo: f.cityTo,
            localDeparture: f.local_departure,
            localArrival: f.local_arrival,
            durationMin: Math.round((f.duration?.total ?? 0) / 60),
            price: f.price,
            currency: "HKD",
            deepLink: f.deep_link,
            stops: Math.max(0, (f.route?.length ?? 1) - 1),
            destinationLabel: dest.label,
            destinationFlag: dest.flag,
        };
    });
}
// ─── Render helpers ───────────────────────────────────────────
function stopsLabel(n) {
    if (n === 0)
        return "✈ DIRECT";
    if (n === 1)
        return "1 STOP";
    return `${n} STOPS`;
}
function renderCard(f) {
    const color = AIRLINE_COLORS[f.airlineCode] ?? "#555";
    const isDirect = f.stops === 0;
    return `
  <article class="flight-card ${isDirect ? "direct" : ""}" data-price="${f.price}">
    <div class="card-airline-bar" style="background:${color}">
      <span class="airline-name">${escapeHtml(f.airline)}</span>
      <span class="airline-code">${escapeHtml(f.airlineCode)}</span>
    </div>
    <div class="card-body">
      <div class="route-row">
        <span class="city">${escapeHtml(f.flyFrom)}</span>
        <span class="arrow">──✈──▶</span>
        <span class="city">${escapeHtml(f.flyTo)}</span>
      </div>
      <div class="times-row">
        <span class="time dep">${fmt(f.localDeparture)}</span>
        <span class="duration">[${fmtDuration(f.durationMin)}]</span>
        <span class="time arr">${fmt(f.localArrival)}</span>
      </div>
      <div class="meta-row">
        <span class="stops-badge ${isDirect ? "direct-badge" : "stop-badge"}">${stopsLabel(f.stops)}</span>
        <span class="dest-flag">${f.destinationFlag} ${escapeHtml(f.cityTo)}</span>
      </div>
    </div>
    <div class="card-footer">
      <span class="price">HK$${f.price.toLocaleString()}</span>
      <a class="book-btn" href="${escapeHtml(f.deepLink)}" target="_blank" rel="noopener">
        ⛏ BOOK NOW
      </a>
    </div>
  </article>`;
}
function renderSection(title, flights) {
    if (flights.length === 0)
        return "";
    return `
  <section class="result-section">
    <h2 class="section-title">${escapeHtml(title)}</h2>
    <div class="cards-grid">
      ${flights.map(renderCard).join("")}
    </div>
  </section>`;
}
// ─── UI state ─────────────────────────────────────────────────
function showScreen(id) {
    document.querySelectorAll(".screen").forEach((el) => {
        el.style.display = "none";
    });
    const target = document.getElementById(id);
    if (target)
        target.style.display = "block";
}
function setStatus(msg, isError = false) {
    const el = document.getElementById("status-msg");
    if (!el)
        return;
    el.textContent = msg;
    el.className = isError ? "status-error" : "status-ok";
}
function setProgress(current, total) {
    const bar = document.getElementById("progress-bar");
    const label = document.getElementById("progress-label");
    if (bar)
        bar.style.width = `${Math.round((current / total) * 100)}%`;
    if (label)
        label.textContent = `LOADING ${current}/${total} DESTINATIONS...`;
}
// ─── Main search flow ─────────────────────────────────────────
async function runSearch(apiKey) {
    showScreen("screen-loading");
    setProgress(0, DESTINATIONS.length);
    const { from, to } = getSearchDates();
    const allFlights = [];
    const errors = [];
    for (let i = 0; i < DESTINATIONS.length; i++) {
        const dest = DESTINATIONS[i];
        setStatus(`⛏ Mining prices for ${dest.flag} ${dest.name}...`);
        try {
            const flights = await fetchFlights(apiKey, dest, from, to);
            allFlights.push(...flights);
        }
        catch (err) {
            errors.push(`${dest.name}: ${err instanceof Error ? err.message : String(err)}`);
        }
        setProgress(i + 1, DESTINATIONS.length);
    }
    // Sort all by price
    allFlights.sort((a, b) => a.price - b.price);
    renderResults(allFlights, errors, from, to);
    showScreen("screen-results");
}
function renderResults(flights, errors, from, to) {
    const container = document.getElementById("results-container");
    const meta = document.getElementById("results-meta");
    meta.innerHTML = `
    <span class="meta-chip">📅 ${from} → ${to}</span>
    <span class="meta-chip">🛫 From HKG</span>
    <span class="meta-chip">⏰ Arrival 13:00–20:00</span>
    <span class="meta-chip">✅ ${flights.length} flights found</span>
    ${errors.length ? `<span class="meta-chip error-chip">⚠ ${errors.length} errors</span>` : ""}
  `;
    if (flights.length === 0) {
        container.innerHTML = `
      <div class="no-results">
        <div class="creeper-face">👾</div>
        <p>NO FLIGHTS FOUND IN THE NETHER</p>
        <p class="sub">Try adjusting your dates or check your API key.</p>
        ${errors.length ? `<details><summary>Errors</summary><pre>${errors.join("\n")}</pre></details>` : ""}
      </div>`;
        return;
    }
    // Group: cheapest (bottom 25%), then by destination
    const cheapCut = flights[Math.floor(flights.length * 0.25)]?.price ?? Infinity;
    const cheap = flights.filter((f) => f.price <= cheapCut).slice(0, 6);
    // Fastest per destination
    const fastest = [];
    const seen = new Set();
    const byDest = new Map();
    for (const f of flights) {
        if (!byDest.has(f.cityTo))
            byDest.set(f.cityTo, []);
        byDest.get(f.cityTo).push(f);
    }
    byDest.forEach((fs, city) => {
        const best = [...fs].sort((a, b) => a.durationMin - b.durationMin)[0];
        if (best && !cheap.find((c) => c.id === best.id)) {
            fastest.push(best);
            seen.add(best.id);
        }
    });
    const cheapIds = new Set(cheap.map((f) => f.id));
    const fastIds = new Set(fastest.map((f) => f.id));
    const rest = flights.filter((f) => !cheapIds.has(f.id) && !fastIds.has(f.id)).slice(0, 18);
    container.innerHTML = [
        renderSection("💎 CHEAPEST FINDS", cheap),
        renderSection("⚡ FASTEST ROUTES", fastest.sort((a, b) => a.durationMin - b.durationMin)),
        renderSection("📦 MORE FLIGHTS", rest),
    ].join("");
    if (errors.length) {
        container.innerHTML += `
      <details class="error-details">
        <summary>⚠ ${errors.length} destination(s) failed to load</summary>
        <pre>${errors.map(escapeHtml).join("\n")}</pre>
      </details>`;
    }
}
// ─── Setup screen ─────────────────────────────────────────────
function initSetupScreen() {
    const savedKey = localStorage.getItem(LS_KEY_APIKEY) ?? "";
    const input = document.getElementById("api-key-input");
    if (input && savedKey)
        input.value = savedKey;
    const form = document.getElementById("setup-form");
    form?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const key = document.getElementById("api-key-input").value.trim();
        if (!key)
            return;
        localStorage.setItem(LS_KEY_APIKEY, key);
        await runSearch(key);
    });
}
// ─── Refresh button ───────────────────────────────────────────
function initResultsScreen() {
    document.getElementById("btn-refresh")?.addEventListener("click", async () => {
        const key = localStorage.getItem(LS_KEY_APIKEY) ?? "";
        if (!key) {
            showScreen("screen-setup");
            return;
        }
        await runSearch(key);
    });
    document.getElementById("btn-change-key")?.addEventListener("click", () => {
        showScreen("screen-setup");
    });
}
// ─── Boot ─────────────────────────────────────────────────────
async function main() {
    initSetupScreen();
    initResultsScreen();
    const savedKey = localStorage.getItem(LS_KEY_APIKEY);
    if (savedKey) {
        await runSearch(savedKey);
    }
    else {
        showScreen("screen-setup");
    }
}
document.addEventListener("DOMContentLoaded", main);
