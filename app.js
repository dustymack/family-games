(() => {
const API = (window.FAMILY_GAMES_CONFIG || {}).API_URL || "";
const TIERS = ["S","A","B","C","D","F"];
const POINTS = {S:5,A:4,B:3,C:2,D:1,F:0};
const TIER_LABELS = {S:"Best game ever",A:"Love it",B:"Like it",C:"It's okay",D:"Prefer not to",F:"Never will","?":"Haven't played"};
const GENRES = ["Party","Family","Strategy","Cooperative","Card","Word","Trivia","Puzzle","Classic","Kids","Active","RPG"];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

let games = [];          // catalogue + games added through the form
let ratings = {};        // ratings[player][gameId] = tier ("S".."F" or "?")
let me = localStorage.getItem("fg_me") || "";

// ---------- data ----------
async function load() {
  const base = await fetch("data/games.json", {cache:"no-cache"}).then(r => r.json());
  let extra = [], rows = [];
  if (API) {
    try {
      const d = await fetch(API + "?action=all").then(r => r.json());
      rows = d.ratings || []; extra = d.games || [];
    } catch (e) { banner("Couldn't reach the ratings sheet. Showing the catalogue only. Try refreshing."); }
  } else {
    banner("Try-it-out mode: ratings are saved only on this device until the Google Sheet is connected.");
    rows = JSON.parse(localStorage.getItem("fg_local_ratings") || "[]");
    extra = JSON.parse(localStorage.getItem("fg_local_games") || "[]");
  }
  const ids = new Set(base.map(g => g.id));
  games = base.concat(extra.filter(g => g && g.id && !ids.has(g.id)).map(normalizeAdded));
  ratings = {};
  for (const r of rows) {
    if (!r.player || !r.gameId) continue;
    (ratings[r.player] ||= {});
    if (r.tier) ratings[r.player][r.gameId] = r.tier; else delete ratings[r.player][r.gameId];
  }
}
function normalizeAdded(g) {
  const n = v => (v === "" || v == null) ? null : Number(v);
  return {id:g.id, name:g.name, minPlayers:n(g.minPlayers), maxPlayers:n(g.maxPlayers), minTime:n(g.minTime),
    maxTime:n(g.maxTime), minAge:n(g.minAge), genre:g.genre || "Family",
    tags:Array.isArray(g.tags) ? g.tags : String(g.tags || "").split(",").map(s => s.trim()).filter(Boolean),
    photo:"", notes:g.notes || "", added:true};
}
async function send(body) {
  if (!API) {
    if (body.action === "rate") {
      const rows = JSON.parse(localStorage.getItem("fg_local_ratings") || "[]");
      rows.push({player:body.player, gameId:body.gameId, tier:body.tier});
      localStorage.setItem("fg_local_ratings", JSON.stringify(rows));
    } else if (body.action === "addGame") {
      const gs = JSON.parse(localStorage.getItem("fg_local_games") || "[]");
      gs.push(body.game); localStorage.setItem("fg_local_games", JSON.stringify(gs));
    }
    return {ok:true};
  }
  // text/plain keeps this a "simple" request so Apps Script accepts it without a CORS preflight.
  const r = await fetch(API, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(body)});
  return r.json();
}
function banner(msg) { const b = $("#banner"); b.textContent = msg; b.hidden = false; }
const players = () => Object.keys(ratings).filter(p => Object.keys(ratings[p]).length).sort((a,b) => a.localeCompare(b));

// ---------- helpers ----------
const fmtPlayers = g => g.minPlayers == null ? "" : (g.minPlayers === g.maxPlayers ? `${g.minPlayers}` : `${g.minPlayers}–${g.maxPlayers}`) + " players";
const fmtTime = g => g.maxTime == null ? "" : (g.minTime && g.minTime !== g.maxTime ? `${g.minTime}–${g.maxTime}` : `${g.maxTime}`) + " min";
const fmtAge = g => g.minAge == null ? "" : `${g.minAge}+`;
const facts = g => [fmtPlayers(g), fmtTime(g), fmtAge(g)].filter(Boolean).join(" · ");
const bggLink = g => `https://boardgamegeek.com/geeksearch.php?action=search&objecttype=boardgame&q=${encodeURIComponent(g.name.replace(/\(.*?\)/g,""))}`;
const imgFor = g => g.image || (g.photo ? `images/${g.id}.jpg` : "");
const thumb = (g, cls) => { const u = imgFor(g); return u ? `<img class="${cls}" src="${esc(u)}" alt="" loading="lazy">` : `<div class="${cls} noimg">🎲</div>`; };
const legendHTML = () => `<div class="legend">${TIERS.concat("?").map(t => `<span><b class="t-${t==="?"?"Q":t}">${t}</b> ${TIER_LABELS[t]}</span>`).join("")}</div>`;
const tierBadge = t => `<span class="badge t-${t === "?" ? "Q" : t}">${t}</span>`;
function groupScore(g, who) {
  const vals = who.map(p => ratings[p]?.[g.id]).filter(t => t && t !== "?").map(t => POINTS[t]);
  if (!vals.length) return null;
  return vals.reduce((a,b) => a+b, 0) / vals.length;
}
function scoreToTier(s) { return s == null ? "" : s >= 4.5 ? "S" : s >= 3.5 ? "A" : s >= 2.5 ? "B" : s >= 1.5 ? "C" : s >= 0.5 ? "D" : "F"; }

// ---------- tabs ----------
document.querySelectorAll("nav button").forEach(b => b.onclick = () => {
  document.querySelectorAll("nav button").forEach(x => x.classList.toggle("active", x === b));
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.id === "tab-" + b.dataset.tab));
  render();
});

// ---------- what to play ----------
const selected = new Set(JSON.parse(localStorage.getItem("fg_selected") || "[]"));
function renderWho() {
  const ps = players();
  $("#who").innerHTML = ps.length ? ps.map(p => `<button class="chip ${selected.has(p) ? "on" : ""}" data-p="${esc(p)}">${esc(p)}</button>`).join("")
    : `<span class="hint">Nobody has rated games yet. Head to <b>Rate games</b> first.</span>`;
  $("#who").querySelectorAll(".chip").forEach(c => c.onclick = () => {
    selected.has(c.dataset.p) ? selected.delete(c.dataset.p) : selected.add(c.dataset.p);
    localStorage.setItem("fg_selected", JSON.stringify([...selected])); renderPlay();
  });
}
function renderPlay() {
  renderWho();
  const who = players().filter(p => selected.has(p));
  const count = who.length + (Number($("#guests").value) || 0);
  const maxT = Number($("#maxtime").value) || 0;
  const young = $("#youngest").value === "" ? null : Number($("#youngest").value);
  const fit = $("#fitcount").checked;
  if (!who.length) { $("#picks").innerHTML = `<p class="hint">Tap the names of everyone who's playing.</p>`; setWheel([]); return; }
  const list = games.filter(g => {
    if (fit && count && g.minPlayers != null && (count < g.minPlayers || count > g.maxPlayers)) return false;
    if (maxT && g.maxTime != null && (g.minTime || g.maxTime) > maxT) return false;
    if (young != null && g.minAge != null && g.minAge > young + 2) return false;   // a little leeway for capable kids
    return true;
  }).map(g => {
    const ts = who.map(p => ratings[p]?.[g.id]);
    const known = ts.filter(t => t && t !== "?").map(t => POINTS[t]);
    const avg = known.length ? known.reduce((a,b)=>a+b,0)/known.length : null;
    const min = known.length ? Math.min(...known) : null;
    // Ranking: favour games everyone likes (average) but pull down anything somebody dislikes (lowest score).
    // Unrated/unplayed counts as a neutral 2.5 so a game nobody has rated doesn't win by default.
    const filled = ts.map(t => (t && t !== "?") ? POINTS[t] : 2.5);
    const fAvg = filled.reduce((a,b)=>a+b,0)/filled.length;
    const score = 0.65*fAvg + 0.35*Math.min(...filled);
    return {g, ts, avg, min, known:known.length, score};
  }).filter(x => x.known > 0).sort((a,b) => b.score - a.score || b.known - a.known);
  if (!list.length) { $("#picks").innerHTML = `<p class="hint">No rated games match. Try loosening the filters.</p>`; setWheel([]); return; }
  setWheel(list.slice(0, 8));
  $("#picks").innerHTML = `<p class="hint">${list.length} games fit ${count} player${count===1?"":"s"}. Best matches first.</p>` +
    list.slice(0, 15).map((x,i) => {
      const loved = x.known === who.length && x.min >= 4 ? ` <span class="tag">⭐ everyone loves it</span>` : "";
      const veto = x.min != null && x.min <= 1 ? ` <span class="tag" style="background:#fde8e8;color:#9b2c2c">someone's not keen</span>` : "";
      return `<div class="card pick"><div class="rank">${i+1}</div>${thumb(x.g,"pthumb")}<div>
        <b>${esc(x.g.name)}</b>${loved}${veto}<div class="hint" style="margin:2px 0">${esc(facts(x.g))} · ${esc(x.g.genre)}</div>
        <div class="who">${who.map((p,j) => { const t = x.ts[j] || "–"; return `<span class="t-${t==="?"?"Q":t==="–"?"Q":t}" title="${esc(TIER_LABELS[t] || "Not rated yet")}">${esc(p)} ${t}</span>`; }).join("")}</div>
      </div></div>`;
    }).join("");
}
// ---------- spinner ----------
const WHEEL_COLORS = ["#e45858","#f0954a","#f2c94c","#7cc47f","#4fb3a9","#6aa6d8","#9b8fc7","#d77fb3"];
let wheel = [], wheelAngle = 0, spinning = false;
function setWheel(items) {
  // Slice size grows with how well the group likes the game, so favourites come up more often.
  wheel = items.map(x => ({g:x.g, w:Math.pow(Math.max(0.3, x.score - 1), 2)}));
  $("#spin-card").hidden = wheel.length < 2;
  if (!spinning) drawWheel();
}
function drawWheel() {
  const c = $("#wheel"), ctx = c.getContext("2d"), r = c.width / 2;
  ctx.clearRect(0, 0, c.width, c.height);
  const total = wheel.reduce((a, x) => a + x.w, 0); let a = wheelAngle;
  wheel.forEach((x, i) => {
    const sweep = x.w / total * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(r, r); ctx.arc(r, r, r - 4, a, a + sweep); ctx.closePath();
    ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length]; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); ctx.translate(r, r); ctx.rotate(a + sweep / 2); ctx.textAlign = "right"; ctx.fillStyle = "#fff";
    ctx.font = "bold 13px system-ui, sans-serif"; ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 3;
    let label = x.g.name; if (label.length > 20) label = label.slice(0, 19) + "…";
    ctx.fillText(label, r - 16, 5); ctx.restore();
    a += sweep;
  });
  ctx.beginPath(); ctx.arc(r, r, 26, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
  ctx.font = "26px system-ui"; ctx.textAlign = "center"; ctx.fillText("🎲", r, r + 9);
}
function spin() {
  if (spinning || wheel.length < 2) return;
  spinning = true; $("#spin-result").innerHTML = "&nbsp;"; $("#spin-btn").disabled = true;
  const total = wheel.reduce((a, x) => a + x.w, 0);
  let pick = Math.random() * total, idx = 0;
  while (pick > wheel[idx].w) { pick -= wheel[idx].w; idx++; }
  // Where the chosen slice sits relative to the wheel's start, plus a random spot inside it.
  const before = wheel.slice(0, idx).reduce((a, x) => a + x.w, 0) / total * Math.PI * 2;
  const sweep = wheel[idx].w / total * Math.PI * 2;
  const inside = before + sweep * (0.15 + Math.random() * 0.7);
  const pointer = -Math.PI / 2;                       // arrow at the top
  const start = wheelAngle, turns = 5 + Math.floor(Math.random() * 3);
  let end = pointer - inside; while (end < start) end += Math.PI * 2; end += turns * Math.PI * 2;
  const t0 = performance.now(), dur = 4200;
  const step = now => {
    const t = Math.min(1, (now - t0) / dur), ease = 1 - Math.pow(1 - t, 4);
    wheelAngle = start + (end - start) * ease; drawWheel();
    if (t < 1) return requestAnimationFrame(step);
    wheelAngle %= Math.PI * 2; spinning = false; $("#spin-btn").disabled = false;
    const g = wheel[idx].g;
    $("#spin-result").innerHTML = `🎉 Tonight's game: <b>${esc(g.name)}</b><div class="hint">${esc(facts(g))}</div>`;
  };
  requestAnimationFrame(step);
}
$("#spin-btn").onclick = spin;

["#guests","#maxtime","#youngest","#fitcount"].forEach(s => $(s).addEventListener("input", renderPlay));

// ---------- rate ----------
function renderMe() {
  const ps = players(); if (me && !ps.includes(me)) ps.push(me);
  $("#me").innerHTML = `<option value="">— pick your name —</option>` + ps.sort().map(p => `<option ${p===me?"selected":""}>${esc(p)}</option>`).join("") + `<option value="__new">+ I'm new here</option>`;
}
$("#me").onchange = e => {
  if (e.target.value === "__new") { $("#newname-wrap").hidden = false; $("#newname").focus(); return; }
  me = e.target.value; localStorage.setItem("fg_me", me); $("#newname-wrap").hidden = true; renderRate();
};
$("#newname-ok").onclick = () => {
  const n = $("#newname").value.trim().replace(/\s+/g," "); if (!n) return;
  me = n.charAt(0).toUpperCase() + n.slice(1); localStorage.setItem("fg_me", me);
  $("#newname-wrap").hidden = true; $("#newname").value = ""; renderMe(); renderRate();
};
$("#rate-search").oninput = () => renderRate();
$("#only-unrated").onchange = () => renderRate();
function renderRate() {
  renderMe();
  if (!me) { $("#rate-list").innerHTML = `<p class="hint">Pick your name above to start rating.</p>`; $("#rate-progress").textContent = ""; $("#mytier").innerHTML = ""; return; }
  const mine = ratings[me] || {};
  const q = $("#rate-search").value.trim().toLowerCase();
  const only = $("#only-unrated").checked;
  const done = games.filter(g => mine[g.id]).length;
  $("#rate-progress").textContent = `${me}: ${done} of ${games.length} rated.`;
  let html = "";
  for (const genre of GENRES.concat([...new Set(games.map(g => g.genre))].filter(x => !GENRES.includes(x)))) {
    const gs = games.filter(g => g.genre === genre && (!q || g.name.toLowerCase().includes(q)) && (!only || !mine[g.id]))
      .sort((a,b) => a.name.localeCompare(b.name));
    if (!gs.length) continue;
    html += `<div class="card"><h3 class="genre-h">${esc(genre)}</h3>` + gs.map(g => `
      <div class="game-row"><div class="gname">${thumb(g,"rthumb")}<div><div>${esc(g.name)}</div><div class="meta">${esc(facts(g))}</div></div></div>
      <div class="tiers" data-id="${esc(g.id)}">${TIERS.concat("?").map(t => `<button data-t="${t}" class="${mine[g.id]===t ? "on t-"+(t==="?"?"Q":t) : ""}" title="${t} = ${TIER_LABELS[t]}">${t}</button>`).join("")}</div></div>`).join("") + `</div>`;
  }
  $("#rate-list").innerHTML = html || `<p class="hint">Nothing left to rate here. 🎉</p>`;
  $("#rate-list").querySelectorAll(".tiers button").forEach(b => b.onclick = async () => {
    const id = b.parentElement.dataset.id, t = b.dataset.t;
    const cur = (ratings[me] ||= {})[id];
    const next = cur === t ? "" : t;               // tap again to clear
    if (next) ratings[me][id] = next; else delete ratings[me][id];
    b.parentElement.querySelectorAll("button").forEach(x => x.className = (x.dataset.t === next) ? "on t-" + (next==="?"?"Q":next) : "");
    $("#rate-progress").textContent = `${me}: ${games.filter(g => ratings[me][g.id]).length} of ${games.length} rated. Saving…`;
    try { const r = await send({action:"rate", player:me, gameId:id, tier:next}); if (!r.ok) throw new Error(r.error);
      $("#rate-progress").textContent = `${me}: ${games.filter(g => ratings[me][g.id]).length} of ${games.length} rated. Saved ✓`;
    } catch (e) { $("#rate-progress").textContent = "⚠️ Couldn't save that one. Check your connection and tap it again."; }
    renderMyTier();
  });
  renderMyTier();
}
function renderMyTier() {
  const mine = ratings[me] || {};
  $("#mytier").innerHTML = `<div class="tierlist">` + TIERS.map(t => {
    const gs = games.filter(g => mine[g.id] === t).map(g => `<span>${esc(g.name)}</span>`).join("");
    return `<div class="lvl"><b class="t-${t}" title="${TIER_LABELS[t]}">${t}</b><div><i class="hint" style="width:100%;margin:0">${TIER_LABELS[t]}</i>${gs}</div></div>`;
  }).join("") + `</div>`;
}

// ---------- all games ----------
$("#g-genre").innerHTML += GENRES.map(g => `<option>${g}</option>`).join("");
document.querySelector("#add-form [name=genre]").innerHTML = GENRES.map(g => `<option>${g}</option>`).join("");
["#g-search","#g-genre","#g-players","#g-sort"].forEach(s => $(s).addEventListener("input", renderGames));
function renderGames() {
  const q = $("#g-search").value.trim().toLowerCase(), genre = $("#g-genre").value, n = Number($("#g-players").value) || 0;
  const all = players();
  let gs = games.filter(g => (!genre || g.genre === genre) && (!n || g.minPlayers == null || (n >= g.minPlayers && n <= g.maxPlayers)) &&
    (!q || g.name.toLowerCase().includes(q) || g.tags.some(t => t.toLowerCase().includes(q))));
  const sc = new Map(gs.map(g => [g.id, groupScore(g, all)]));
  const sort = $("#g-sort").value;
  gs.sort(sort === "score" ? (a,b) => (sc.get(b.id) ?? -1) - (sc.get(a.id) ?? -1) : sort === "time" ? (a,b) => (a.maxTime ?? 999) - (b.maxTime ?? 999) : (a,b) => a.name.localeCompare(b.name));
  $("#g-count").textContent = `${gs.length} games`;
  $("#game-grid").innerHTML = gs.map(g => {
    const s = sc.get(g.id), t = scoreToTier(s);
    const n = all.filter(p => ratings[p]?.[g.id] && ratings[p][g.id] !== "?").length;
    return `<div class="g">${thumb(g,"gimg")}<h4>${esc(g.name)} ${t ? tierBadge(t) : ""}</h4>
      <div class="facts">${esc(facts(g))}</div>
      <div class="facts">${esc(g.genre)}${n ? ` · family rating from ${n} ${n===1?"person":"people"}` : ""}</div>
      ${g.notes ? `<div class="facts"><i>${esc(g.notes)}</i></div>` : ""}
      <div>${g.tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      <div class="facts" style="margin-top:4px"><a href="${bggLink(g)}" target="_blank" rel="noopener">BoardGameGeek ↗</a></div></div>`;
  }).join("");
}

// ---------- add ----------
$("#add-form").onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(e.target), name = f.get("name").trim(); if (!name) return;
  const id = name.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/&/g,"and").replace(/'/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  if (games.some(g => g.id === id)) { $("#add-status").textContent = "That game is already in the list."; return; }
  const game = {id, name, minPlayers:f.get("minPlayers"), maxPlayers:f.get("maxPlayers") || f.get("minPlayers"), minTime:"", maxTime:f.get("maxTime"),
    minAge:f.get("minAge"), genre:f.get("genre"), tags:f.get("tags"), notes:f.get("notes"), addedBy:me};
  $("#add-status").textContent = "Saving…";
  try { const r = await send({action:"addGame", game}); if (!r.ok) throw new Error(r.error);
    games.push(normalizeAdded(game)); e.target.reset(); $("#add-status").textContent = `Added ${name} ✓`;
  } catch (err) { $("#add-status").textContent = "⚠️ Couldn't save. Try again."; }
};

document.querySelectorAll(".legend-slot").forEach(el => el.innerHTML = legendHTML());
function render() { renderPlay(); renderRate(); renderGames(); }
load().then(render).catch(e => banner("Something went wrong loading the games: " + e.message));
})();
