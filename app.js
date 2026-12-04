"use strict";

/* ---------- languages ---------- */
const UI = {
  hu: {
    htmlTitle: "Karácsonyi menük – Saskatoon", h1: "🎄 Karácsonyi menük", sub: "Saskatoon és környéke · 2026",
    list: "Lista", map: "Térkép", search: "Keresés (név, étel, cím)…",
    all: "Mind", before: "Karácsony előtt", eve: "Szenteste", day: "Karácsony napja", after: "Dec. 26.",
    dinein: "🍽 Étteremben", takeout: "🥡 Elvitelre", event: "🎟 Rendezvény",
    sortBy: "Rendezés", s_date: "dátum", s_price: "ár", s_deadline: "határidő", s_name: "név",
    foot: "Az árak kanadai dollárban, általában adó és borravaló nélkül. Foglalás előtt érdemes rákattintani a forrásra – az éttermek változtathatnak.",
    from: (p) => `${p}-tól`, noPrice: "Ár: nincs megadva", free: "Ingyenes", past: "Ez már elmúlt", prices: "Árak", source: "Forrás ↗",
    noDeadline: "Határidő: nincs megadva", deadlinePast: (d) => `Határidő lejárt (${d})`,
    deadline: (d, left) => `⏰ Rendelés/foglalás: ${d} · ${left}`, today: "ma!", daysLeft: (n) => `még ${n} nap`,
    book: { dinein: "Foglalás", takeout: "Rendelés", event: "Jegy" },
    appleMaps: "Apple Térkép", onMap: "Térképen", empty: "Nincs találat ezekkel a szűrőkkel.",
    checked: (d, n) => `Utoljára ellenőrizve: ${d} · ${n} ajánlat`, loadErr: "Nem sikerült betölteni az adatokat. Próbáld újra később.",
  },
  en: {
    htmlTitle: "Christmas menus – Saskatoon", h1: "🎄 Christmas menus", sub: "Saskatoon & area · 2026",
    list: "List", map: "Map", search: "Search (name, dish, address)…",
    all: "All", before: "Before Christmas", eve: "Christmas Eve", day: "Christmas Day", after: "Dec 26",
    dinein: "🍽 Dine-in", takeout: "🥡 Takeout", event: "🎟 Event",
    sortBy: "Sort by", s_date: "date", s_price: "price", s_deadline: "deadline", s_name: "name",
    foot: "Prices in Canadian dollars, usually before tax and tip. Check the source before booking – restaurants may change their offers.",
    from: (p) => `from ${p}`, noPrice: "Price not stated", free: "Free", past: "This has passed", prices: "Prices", source: "Source ↗",
    noDeadline: "Deadline: not stated", deadlinePast: (d) => `Deadline passed (${d})`,
    deadline: (d, left) => `⏰ Order/book by: ${d} · ${left}`, today: "today!", daysLeft: (n) => `${n} day${n === 1 ? "" : "s"} left`,
    book: { dinein: "Book", takeout: "Order", event: "Tickets" },
    appleMaps: "Apple Maps", onMap: "On map", empty: "No matches for these filters.",
    checked: (d, n) => `Last checked: ${d} · ${n} offers`, loadErr: "Could not load the data. Please try again later.",
  },
  es: {
    htmlTitle: "Menús navideños – Saskatoon", h1: "🎄 Menús navideños", sub: "Saskatoon y alrededores · 2026",
    list: "Lista", map: "Mapa", search: "Buscar (nombre, plato, dirección)…",
    all: "Todo", before: "Antes de Navidad", eve: "Nochebuena", day: "Día de Navidad", after: "26 dic.",
    dinein: "🍽 En el restaurante", takeout: "🥡 Para llevar", event: "🎟 Evento",
    sortBy: "Ordenar por", s_date: "fecha", s_price: "precio", s_deadline: "fecha límite", s_name: "nombre",
    foot: "Precios en dólares canadienses, normalmente sin impuestos ni propina. Consulta la fuente antes de reservar: los restaurantes pueden cambiar sus ofertas.",
    from: (p) => `desde ${p}`, noPrice: "Precio no indicado", free: "Gratis", past: "Ya pasó", prices: "Precios", source: "Fuente ↗",
    noDeadline: "Fecha límite: no indicada", deadlinePast: (d) => `Fecha límite vencida (${d})`,
    deadline: (d, left) => `⏰ Pedir/reservar antes del: ${d} · ${left}`, today: "¡hoy!", daysLeft: (n) => `quedan ${n} día${n === 1 ? "" : "s"}`,
    book: { dinein: "Reservar", takeout: "Pedir", event: "Entradas" },
    appleMaps: "Apple Maps", onMap: "En el mapa", empty: "No hay resultados con estos filtros.",
    checked: (d, n) => `Última revisión: ${d} · ${n} ofertas`, loadErr: "No se pudieron cargar los datos. Inténtalo más tarde.",
  },
};
const LANGS = Object.keys(UI);
function pickLang() {
  const q = new URLSearchParams(location.search).get("lang");
  if (LANGS.includes(q)) return q;
  const saved = localStorage.getItem("lang");
  if (LANGS.includes(saved)) return saved;
  const nav = (navigator.language || "en").slice(0, 2);
  return LANGS.includes(nav) ? nav : "en";
}

const HU_MONTHS = ["jan.", "febr.", "márc.", "ápr.", "máj.", "jún.", "júl.", "aug.", "szept.", "okt.", "nov.", "dec."];
const HU_DAYS = ["vasárnap", "hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat"];
const state = { items: [], checked: null, day: "all", kind: "all", sort: "date", q: "", map: null, markers: [], lang: pickLang() };
const t = () => UI[state.lang];

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* translated item text: it.tr[lang][field] falls back to the Hungarian original */
function tx(it, field) { const tr = it.tr && it.tr[state.lang]; return (tr && tr[field]) || it[field]; }
function txArr(it, field, i, fallback) { const tr = it.tr && it.tr[state.lang]; return (tr && tr[field] && tr[field][i]) || fallback; }

function parseDay(iso) { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); }
function today() { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
function daysUntil(iso) { return Math.round((parseDay(iso) - today()) / 86400000); }
function fmtDate(iso) {
  const d = parseDay(iso);
  if (state.lang === "hu") return `${HU_MONTHS[d.getMonth()]} ${d.getDate()}. (${HU_DAYS[d.getDay()]})`;
  const loc = state.lang === "es" ? "es-ES" : "en-CA";
  const day = d.toLocaleDateString(loc, { month: "short", day: "numeric" });
  const wd = d.toLocaleDateString(loc, { weekday: "long" });
  return `${day} (${wd})`;
}
function money(n) { return "$" + (Number.isInteger(n) ? n : n.toFixed(2)); }
function fromText(it) {
  const L = t();
  if (it.price_from == null) return L.noPrice;
  return it.price_from === 0 ? L.free : L.from(money(it.price_from));
}

function mapsQuery(it) { return it.maps_query || `${it.name}, ${it.address}`; }
function googleUrl(it) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(mapsQuery(it)); }
function appleUrl(it) {
  return `https://maps.apple.com/?q=${encodeURIComponent(it.name)}&address=${encodeURIComponent(it.address)}&ll=${it.lat},${it.lon}`;
}

function dayTags(it) {
  // Derived from the dates (date … until), so a range like Dec 1 – Dec 24 counts as Christmas Eve too.
  const t = new Set();
  const y = (it.dates[0] && it.dates[0].date.slice(0, 4)) || "2026";
  const eve = `${y}-12-24`, day = `${y}-12-25`, after = `${y}-12-26`;
  for (const d of it.dates) {
    const a = d.date, b = d.until || d.date;
    if (a < eve) t.add("before");
    if (a <= eve && eve <= b) t.add("eve");
    if (a <= day && day <= b) t.add("day");
    if (b >= after) t.add("after");
  }
  return t.size ? [...t] : it.tags;
}

function endOf(d) { return d.until || d.date; }
function firstUpcoming(it) {
  const td = today().toISOString().slice(0, 10);
  const up = it.dates.filter((d) => daysUntil(endOf(d)) >= 0)
    .map((d) => (daysUntil(d.date) >= 0 ? d.date : td)).sort();
  return up[0] || null;
}
function fmtRange(d) { return d.until ? `${fmtDate(d.date)} – ${fmtDate(d.until)}` : fmtDate(d.date); }
const PIN = { dinein: "🎄", takeout: "🥡", event: "🎟" };
function isPast(it) { return !firstUpcoming(it); }

function deadlineBadge(it) {
  const L = t();
  if (!it.deadline) return `<span class="badge soft">${L.noDeadline}</span>`;
  const n = daysUntil(it.deadline);
  if (n < 0) return `<span class="badge past">${L.deadlinePast(fmtDate(it.deadline))}</span>`;
  const left = n === 0 ? L.today : L.daysLeft(n);
  return `<span class="badge ${n <= 7 ? "hot" : "warn"}">${L.deadline(fmtDate(it.deadline), left)}</span>`;
}

function card(it) {
  const L = t();
  const past = isPast(it);
  const dates = it.dates.map((d, i) => {
    const gone = daysUntil(endOf(d)) < 0;
    return `<li class="${gone ? "gone" : ""}"><b>${fmtRange(d)}</b> ${esc(txArr(it, "times", i, d.time))}</li>`;
  }).join("");
  const prices = it.prices.map((p, i) => `<li><span>${esc(txArr(it, "labels", i, p.label))}</span><b>${money(p.amount)}</b></li>`).join("");
  const verb = L.book[it.kind] || L.book.dinein;
  const book = it.booking_url.startsWith("tel:") ? `📞 ${verb}: ${esc(it.phone)}` : verb;
  const extra = it.booking_url2
    ? `<a class="btn" href="${esc(it.booking_url2.url)}" target="_blank" rel="noopener">${esc(tx(it, "link2") || it.booking_url2.label)}</a>` : "";
  const phone = it.phone && !it.booking_url.startsWith("tel:")
    ? `<a href="tel:${esc(it.phone.replace(/\D/g, ""))}">📞 ${esc(it.phone)}</a>` : "";
  const notes = tx(it, "notes"), dnote = tx(it, "deadline_note"), pnote = tx(it, "price_note");
  return `
  <article class="card${past ? " is-past" : ""}" id="c-${esc(it.id)}">
    <div class="card-head">
      <span class="kind">${L[it.kind] || L.dinein}</span>
      <span class="from${it.price_from == null ? " price-unknown" : ""}">${fromText(it)}</span>
    </div>
    <h2>${esc(it.name)}</h2>
    <p class="title">${esc(tx(it, "title"))}</p>
    ${past ? `<p class="badge past">${L.past}</p>` : ""}
    <ul class="dates">${dates}</ul>
    ${deadlineBadge(it)}
    ${dnote ? `<p class="small">${esc(dnote)}</p>` : ""}
    <details class="prices"><summary>${L.prices}</summary><ul>${prices}</ul>${pnote ? `<p class="small">${esc(pnote)}</p>` : ""}</details>
    <div class="actions">
      <a class="btn primary" href="${esc(it.booking_url)}" ${it.booking_url.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>${book}</a>
      ${extra}
    </div>
    <p class="addr">📍 ${esc(tx(it, "address"))}</p>
    <div class="actions">
      <a class="btn" href="${googleUrl(it)}" target="_blank" rel="noopener">Google Maps</a>
      <a class="btn" href="${appleUrl(it)}" target="_blank" rel="noopener">${L.appleMaps}</a>
      <button class="btn ghost" data-show="${esc(it.id)}">${L.onMap}</button>
    </div>
    <p class="meta">${phone}${notes ? ` <span>${esc(notes)}</span>` : ""}</p>
    <p class="meta"><a href="${esc(it.source_url)}" target="_blank" rel="noopener">${L.source}</a></p>
  </article>`;
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  const list = state.items.filter((it) =>
    (state.day === "all" || it.tags.includes(state.day)) &&
    (state.kind === "all" || it.kind === state.kind) &&
    (!q || JSON.stringify([it.name, it.title, it.address, it.notes, it.price_note, it.prices, it.dates, it.tr || ""]).toLowerCase().includes(q))
  );
  const key = {
    date: (it) => firstUpcoming(it) || "9999",
    price: (it) => (it.price_from == null ? 1e9 : it.price_from),
    deadline: (it) => (it.deadline && daysUntil(it.deadline) >= 0 ? it.deadline : "9999"),
    name: (it) => it.name.toLowerCase(),
  }[state.sort];
  list.sort((a, b) => (isPast(a) - isPast(b)) || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  return list;
}

function render() {
  const list = filtered();
  $("#list").innerHTML = list.length ? list.map(card).join("") : `<p class="empty">${t().empty}</p>`;
  if (state.checked) $("#checked").textContent = t().checked(fmtDate(state.checked), state.items.length);
  if (state.map) drawMarkers(list);
}

function popup(it) {
  const L = t();
  return `<b>${esc(it.name)}</b><br>${esc(tx(it, "title"))}<br>${fromText(it)} · ${it.dates.map(fmtRange).join(", ")}<br>
    <a href="${esc(it.booking_url)}" target="_blank" rel="noopener">${L.book[it.kind] || L.book.dinein}</a> ·
    <a href="${googleUrl(it)}" target="_blank" rel="noopener">Google</a> ·
    <a href="${appleUrl(it)}" target="_blank" rel="noopener">Apple</a>`;
}

function drawMarkers(list) {
  state.markers.forEach((m) => m.remove());
  state.markers = list.map((it) => {
    const icon = L.divIcon({ className: "pin", html: PIN[it.kind] || "🎄", iconSize: [34, 34], iconAnchor: [17, 17] });
    const m = L.marker([it.lat, it.lon], { icon }).addTo(state.map).bindPopup(popup(it));
    m._id = it.id;
    return m;
  });
}

function ensureMap() {
  if (state.map || typeof L === "undefined") return;
  state.map = L.map("map").setView([52.12, -106.67], 11);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(state.map);
  drawMarkers(filtered());
}

function showView(view, focusId) {
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x.dataset.view === view));
  $("#list").hidden = view !== "list";
  $("#mapWrap").hidden = view !== "map";
  if (view === "map") {
    ensureMap();
    if (!state.map) return;
    setTimeout(() => {
      state.map.invalidateSize();
      const m = focusId && state.markers.find((x) => x._id === focusId);
      if (m) { state.map.setView(m.getLatLng(), 14); m.openPopup(); }
      else if (state.markers.length) state.map.fitBounds(L.featureGroup(state.markers).getBounds().pad(0.15));
    }, 50);
  }
}

/* static texts marked with data-i18n / data-i18n-ph */
function applyLang() {
  const L = t();
  document.documentElement.lang = state.lang;
  document.title = L.htmlTitle;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = L[el.dataset.i18n]; });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = L[el.dataset.i18nPh]; });
  document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("active", b.dataset.lang === state.lang));
  render();
}

function bindChips(sel, attr, keyName) {
  document.querySelectorAll(`${sel} .chip`).forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(`${sel} .chip`).forEach((x) => x.classList.toggle("active", x === b));
    state[keyName] = b.dataset[attr];
    render();
  }));
}

async function init() {
  bindChips("#dayChips", "day", "day");
  bindChips("#kindChips", "kind", "kind");
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; render(); });
  $("#q").addEventListener("input", (e) => { state.q = e.target.value; render(); });
  document.querySelectorAll(".tab").forEach((x) => x.addEventListener("click", () => showView(x.dataset.view)));
  document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => {
    state.lang = b.dataset.lang;
    localStorage.setItem("lang", state.lang);
    applyLang();
  }));
  $("#list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-show]");
    if (b) { showView("map", b.dataset.show); window.scrollTo({ top: 0, behavior: "smooth" }); }
  });
  applyLang();
  try {
    const res = await fetch("data.json?t=" + Date.now(), { cache: "no-store" });
    const data = await res.json();
    state.items = data.items.map((it) => ({ ...it, tags: dayTags(it) }));
    state.checked = data.checked;
    render();
    if (location.hash === "#map") showView("map");
  } catch (err) {
    $("#list").innerHTML = `<p class="empty">${t().loadErr}</p>`;
  }
}

init();
