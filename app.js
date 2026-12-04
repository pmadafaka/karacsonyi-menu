"use strict";

const HU_MONTHS = ["jan.", "febr.", "márc.", "ápr.", "máj.", "jún.", "júl.", "aug.", "szept.", "okt.", "nov.", "dec."];
const HU_DAYS = ["vasárnap", "hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat"];
const state = { items: [], day: "all", kind: "all", sort: "date", q: "", map: null, markers: [] };

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function parseDay(iso) { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); }
function today() { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
function daysUntil(iso) { return Math.round((parseDay(iso) - today()) / 86400000); }
function fmtDate(iso) { const d = parseDay(iso); return `${HU_MONTHS[d.getMonth()]} ${d.getDate()}. (${HU_DAYS[d.getDay()]})`; }
function money(n) { return "$" + (Number.isInteger(n) ? n : n.toFixed(2)); }

function mapsQuery(it) { return it.maps_query || `${it.name}, ${it.address}`; }
function googleUrl(it) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(mapsQuery(it)); }
function appleUrl(it) {
  return `https://maps.apple.com/?q=${encodeURIComponent(it.name)}&address=${encodeURIComponent(it.address)}&ll=${it.lat},${it.lon}`;
}

function endOf(d) { return d.until || d.date; }
function firstUpcoming(it) {
  const t = today().toISOString().slice(0, 10);
  const up = it.dates.filter((d) => daysUntil(endOf(d)) >= 0)
    .map((d) => (daysUntil(d.date) >= 0 ? d.date : t)).sort();
  return up[0] || null;
}
function fmtRange(d) { return d.until ? `${fmtDate(d.date)} – ${fmtDate(d.until)}` : fmtDate(d.date); }
const KIND = { dinein: "🍽 Étteremben", takeout: "🥡 Elvitelre", event: "🎟 Rendezvény" };
const PIN = { dinein: "🎄", takeout: "🥡", event: "🎟" };
function isPast(it) { return !firstUpcoming(it); }

function deadlineBadge(it) {
  if (!it.deadline) return `<span class="badge soft">Határidő: nincs megadva</span>`;
  const n = daysUntil(it.deadline);
  if (n < 0) return `<span class="badge past">Határidő lejárt (${fmtDate(it.deadline)})</span>`;
  const left = n === 0 ? "ma!" : `még ${n} nap`;
  const cls = n <= 7 ? "hot" : "warn";
  return `<span class="badge ${cls}">⏰ Rendelés/foglalás: ${fmtDate(it.deadline)} · ${left}</span>`;
}

function card(it) {
  const past = isPast(it);
  const kind = KIND[it.kind] || KIND.dinein;
  const dates = it.dates.map((d) => {
    const gone = daysUntil(endOf(d)) < 0;
    return `<li class="${gone ? "gone" : ""}"><b>${fmtRange(d)}</b> ${esc(d.time)}</li>`;
  }).join("");
  const prices = it.prices.map((p) => `<li><span>${esc(p.label)}</span><b>${money(p.amount)}</b></li>`).join("");
  const verb = it.kind === "takeout" ? "Rendelés" : it.kind === "event" ? "Jegy" : "Foglalás";
  const book = it.booking_url.startsWith("tel:") ? `📞 ${verb}: ${esc(it.phone)}` : verb;
  const extra = it.booking_url2 ? `<a class="btn" href="${esc(it.booking_url2.url)}" target="_blank" rel="noopener">${esc(it.booking_url2.label)}</a>` : "";
  const phone = it.phone && !it.booking_url.startsWith("tel:")
    ? `<a href="tel:${esc(it.phone.replace(/\D/g, ""))}">📞 ${esc(it.phone)}</a>` : "";
  return `
  <article class="card${past ? " is-past" : ""}" id="c-${esc(it.id)}">
    <div class="card-head">
      <span class="kind">${kind}</span>
      <span class="from">${money(it.price_from)}-tól</span>
    </div>
    <h2>${esc(it.name)}</h2>
    <p class="title">${esc(it.title)}</p>
    ${past ? `<p class="badge past">Ez már elmúlt</p>` : ""}
    <ul class="dates">${dates}</ul>
    ${deadlineBadge(it)}
    ${it.deadline_note ? `<p class="small">${esc(it.deadline_note)}</p>` : ""}
    <details class="prices"><summary>Árak</summary><ul>${prices}</ul>${it.price_note ? `<p class="small">${esc(it.price_note)}</p>` : ""}</details>
    <div class="actions">
      <a class="btn primary" href="${esc(it.booking_url)}" ${it.booking_url.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>${book}</a>
      ${extra}
    </div>
    <p class="addr">📍 ${esc(it.address)}</p>
    <div class="actions">
      <a class="btn" href="${googleUrl(it)}" target="_blank" rel="noopener">Google Maps</a>
      <a class="btn" href="${appleUrl(it)}" target="_blank" rel="noopener">Apple Térkép</a>
      <button class="btn ghost" data-show="${esc(it.id)}">Térképen</button>
    </div>
    <p class="meta">${phone}${it.notes ? ` <span>${esc(it.notes)}</span>` : ""}</p>
    <p class="meta"><a href="${esc(it.source_url)}" target="_blank" rel="noopener">Forrás ↗</a></p>
  </article>`;
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  let list = state.items.filter((it) =>
    (state.day === "all" || it.tags.includes(state.day)) &&
    (state.kind === "all" || it.kind === state.kind) &&
    (!q || JSON.stringify([it.name, it.title, it.address, it.notes, it.price_note, it.prices, it.dates]).toLowerCase().includes(q))
  );
  const key = {
    date: (it) => firstUpcoming(it) || "9999",
    price: (it) => it.price_from,
    deadline: (it) => (it.deadline && daysUntil(it.deadline) >= 0 ? it.deadline : "9999"),
    name: (it) => it.name.toLowerCase(),
  }[state.sort];
  list.sort((a, b) => (isPast(a) - isPast(b)) || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  return list;
}

function render() {
  const list = filtered();
  $("#list").innerHTML = list.length ? list.map(card).join("") : `<p class="empty">Nincs találat ezekkel a szűrőkkel.</p>`;
  if (state.map) drawMarkers(list);
}

function popup(it) {
  return `<b>${esc(it.name)}</b><br>${esc(it.title)}<br>${money(it.price_from)}-tól · ${it.dates.map(fmtRange).join(", ")}<br>
    <a href="${esc(it.booking_url)}" target="_blank" rel="noopener">Foglalás</a> ·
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
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === view));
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
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => showView(t.dataset.view)));
  $("#list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-show]");
    if (b) { showView("map", b.dataset.show); window.scrollTo({ top: 0, behavior: "smooth" }); }
  });
  try {
    const res = await fetch("data.json?t=" + Date.now(), { cache: "no-store" });
    const data = await res.json();
    state.items = data.items;
    $("#checked").textContent = `Utoljára ellenőrizve: ${fmtDate(data.checked)} · ${data.items.length} ajánlat`;
    render();
    if (location.hash === "#map") showView("map");
  } catch (err) {
    $("#list").innerHTML = `<p class="empty">Nem sikerült betölteni az adatokat. Próbáld újra később.</p>`;
  }
}

init();
