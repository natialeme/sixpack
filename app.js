// Six Pack 26/27 · the new season screens (24.10.2026, design/*.html). Loaded by app.html after season.js and news.js:
// the functions here replace their renderers; the data and the rules stay theirs (seasonState, ALR, toggleLock...).
// Colours (Nati, 24.10): you are orange, everyone else graphite, lime = act now, red/amber = injuries only.
// The look is app-light.css (02.11.2026, design/*-light.html): light by default, a dark switch in the rail, indigo = the model's numbers.

const PF = id => `https://sleepercdn.com/content/nba/players/${id}.jpg`;     // the larger cut-out
const XI = {
  check: '<path d="M20 6 9 17l-5-5"/>', ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>', alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  star: '<path d="M12 3.6l2.55 5.17 5.7.83-4.12 4.02.97 5.68L12 16.6l-5.1 2.7.97-5.68L3.75 9.6l5.7-.83z"/>',
  news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  tv: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="m17 2-5 5-5-5"/>',
  chev: '<path d="m15 18-6-6 6-6"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
};
const xi = (n, s) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${s ? ` style="width:${s}px;height:${s}px"` : ""}>${XI[n] || RI[n] || ""}</svg>`;
const hsI = (id, s = 32) => `<img class="hs" src="${img(id)}" alt="" loading="lazy" style="width:${s}px;height:${s}px" onerror="this.style.visibility='hidden'">`;
const tlI = (t, s) => t && t !== "FA" ? `<img class="tl" src="${logo(t)}" alt="${esc(t)}" loading="lazy"${s ? ` style="width:${s}px;height:${s}px"` : ""}>` : "";
const uAvSrc = (D, uid) => { const u = uOf(D, uid) || {}, m = u.metadata || {}; return m.avatar || (u.avatar ? `https://sleepercdn.com/avatars/thumbs/${u.avatar}` : ""); };
const uAvI = (D, uid, s) => `<img src="${uAvSrc(D, uid)}" alt="" style="width:${s}px;height:${s}px;border-radius:50%;object-fit:cover;background:#25252b" onerror="this.style.visibility='hidden'">`;
const nn = v => v == null ? `<span class="dim">·</span>` : f1(v);
const lastName = n => String(n || "").split(" ").slice(-1)[0];
const PAGE_T = {archive:"ארכיון דראפט", watch:"נעילות והרכב", week: "השבוע שלי", fa: "שוק חופשי", inj: "שחקנים ופציעות", live: "הליגה שלנו", news: "חדשות ועדכונים", draft: "דראפט", teams: "קבוצות", plan: "תכנון", league: "עונה שעברה"};
// the colour of a manager: you orange, the others one graphite family told apart by shade
const GRAPH = ["#8a93a1", "#6d7684", "#a9b0bb", "#5c6470", "#c3c8d0"];
function mgrCol(D, uid){
  if (uid === MY_USER_ID) return "#d95926";
  const others = D.rosters.map(r => r.owner_id).filter(u => u !== MY_USER_ID).sort();
  return GRAPH[Math.max(0, others.indexOf(uid)) % GRAPH.length];
}
function xGate(out){
  if (SEA.d && SEA.sch) return false;
  out.innerHTML = SEA.err ? `<section class="blk s12"><div class="bh"><h2>לא הצלחתי למשוך נתונים מ-Sleeper</h2></div><p class="mut">${esc(SEA.err)}. בודקים חיבור לאינטרנט ולוחצים על רענון.</p><button class="btn" onclick="refreshAll()">רענון</button></section>`
    : `<section class="blk s12"><p class="mut">מושך את השבוע מ-Sleeper</p></section>`;
  maybeFetchSeason();
  return true;
}
// minutes to a tip-off, as the countdown in the lime card
const cdTxt = t => { const m = Math.max(0, Math.round((t - Date.now()) / 60000)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
setInterval(() => document.querySelectorAll("[data-cd]").forEach(el => { el.textContent = cdTxt(+el.dataset.cd); }), 30e3);
// the family name, also for "Jaime Jaquez Jr."
const surname = n => { const p = String(n || "").split(" "); return p.length > 2 && /^(Jr\.?|Sr\.?|II|III|IV)$/.test(p[p.length - 1]) ? p[p.length - 2] : p[p.length - 1]; };

// ---------- an alert as a row: "מה לעשות עכשיו" and the bell's popover draw the same rows (24.10.2026) ----------
const AGRP = a => ({lock: ["נעילות", "lock"], lineup: ["הרכב", "swap"], injury: ["פציעות", "shield"], fa: ["שוק", "userplus"], news: ["עדכונים", "news"]}[a.kind] || ["עוד", "list"]);
// a lineup change carries its players in its id (season.js): swap|week|date|in,in>out,out
const swapIds = a => { const m = /^swap\|\d+\|[\d-]+\|([^>]*)>(.*)$/.exec(a.id); return m ? {ins: m[1].split(",").filter(Boolean), outs: m[2].split(",").filter(Boolean)} : null; };
function aActs(a, cls){
  return a.act.map(x => `<button class="btn ${x.primary ? cls : "g"}" onclick="${x.ack ? `ackAlert('${esc(a.id)}')` : esc(x.fn)}">${x.primary ? xi("check", 14) : ""}${esc(x.t)}</button>`).join("");
}
function aWho(a){
  if (a.pid) return `<span class="pa">${hsI(a.pid, 32)}${tlI(teamOf(a.pid))}</span>`;
  const sw = swapIds(a), slot = /^empty\|\d+\|(\d+)$/.exec(a.id);
  if (sw && sw.ins.length) return `<span class="pa stk">${sw.ins.slice(0, 2).map(id => hsI(id, 26)).join("")}</span>`;
  if (slot) return `<span class="ico slot n">${SLOTS[+slot[1]]}</span>`;
  return `<span class="ico" style="background:var(--s3);color:var(--tx2)">${xi(a.ic === "target" ? "alert" : a.ic, 16)}</span>`;
}
function aRow(a){
  const sw = swapIds(a), nm = ids => ids.map(id => esc(surname(pOf(id).n))).join(", ");
  const small = sw ? `להכניס ${nm(sw.ins)} במקום ${sw.outs.length ? nm(sw.outs) : "המשבצת הריקה"}` : strip(a.body);
  const soon = a.due && a.due.t - Date.now() < 3 * 3600e3;
  return `<div class="it">${aWho(a)}<div class="tx" title="${esc(strip(a.body))}"><b>${strip(a.title)}</b><small>${small}</small></div>
    ${a.due ? `<span class="dl ${soon ? "now" : ""}">${xi("clock")}${a.due.live ? "משחק עכשיו" : esc(a.due.txt)}</span>` : ""}${aActs(a, "lime")}</div>`;
}
function openRoleMarket(){
  Object.assign(SEA.fa,{role:true, healthy:true, q:"", pos:"ALL", watch:false, team:""});
  setTab("fa");
  setPT("fa","free");
}
function compactAlerts(list){
  const roles = list.filter(a => a.id.startsWith("role|"));
  if (!roles.length) return list;
  const summary = {id:"role-summary", kind:"fa", pri:3, ic:"trend",
    title:"שינוי דקות אצל "+roles.length+" שחקנים פנויים",
    body:roles.slice(0,3).map(a => a.title.replace(/^למעקב: /,"")).join(" · "),
    act:[{t:"לרשימה",fn:"openRoleMarket()"}]};
  return [...list.filter(a => !a.id.startsWith("role|")), summary];
}
function aGroups(list){
  const groups = [];
  list.forEach(a => { const [g, ic] = AGRP(a); let G = groups.find(x => x.g === g); if (!G) groups.push(G = {g, ic, list: []}); G.list.push(a); });
  return groups.map(G => `<div class="grp">${xi(G.ic)}${G.g}${G.list.length > 1 ? ` · ${G.list.length}` : ""}</div>${G.list.map(aRow).join("")}`).join("");
}

// ---------- the bell's popover: the same list as "מה לעשות עכשיו", on paper (design/sketches-settings.html #b) ----------
// The actions stay season.js's (ackAlert, clearAllAlerts, undoClearAll, toggleLock), and so does closing on an outside click.
function renderAlertsPop(){
  const list = openAlerts(), n1 = list.filter(a => a.pri === 1).length, n2 = list.filter(a => a.pri === 2).length;
  const perm = window.Notification ? Notification.permission : "";
  const nt = !perm ? "" : perm === "granted" && S.sound ? `<span class="dim">התראות דפדפן פעילות</span>`
    : perm === "denied" ? `<span class="dim">התראות הדפדפן חסומות</span>`
    : `<button class="lnk" type="button" onclick="enableNotifications()">${xi("bell", 13)}הפעלת התראות דפדפן</button>`;
  if (list.length) lastCleared = null;   // the undo is for the clear that just emptied the list
  const clr = list.length > 1 ? `<button class="btn" type="button" onclick="clearAllAlerts()">ניקוי הכל</button>`
    : lastCleared && lastCleared.length ? `<button class="btn" type="button" onclick="undoClearAll()">ביטול הניקוי</button>` : "";
  $("alertsPop").innerHTML = `<div class="paper apw">
    <div class="bh"><h2>התראות</h2><span class="meta">${list.length ? `${list.length} פתוחות` : "אין התראות פתוחות"}</span>${n1 ? `<span class="chip red">${n1} דחופים</span>` : ""}${n2 ? `<span class="chip amb">${n2} לבדוק</span>` : ""}<span class="sp"></span>${clr}<button class="x" type="button" aria-label="סגירה" onclick="closeAlertsPop()">${IC.x}</button></div>
    <div class="apl">${list.length ? aGroups(compactAlerts(list)) : `<p class="mut ape">${SEA.d ? "הכל מסודר. כשיהיה משחק לנעול, שינוי להרכב או החתמה ששווה לעשות, זה יופיע כאן." : "מושך את השבוע מ-Sleeper…"}</p>`}</div>
    <div class="apf">${inSeason() ? lockSyncChip().replace(' id="lockSync"', "") : ""}${nt}<span class="sp"></span><button class="lnk" type="button" onclick="closeAlertsPop();setTab('week')">למסך "השבוע שלי"</button></div></div>`;
}
// the phone's state is drawn in three places now: "מה לעשות עכשיו", the popover and the settings
paintLockSync = function(){
  document.querySelectorAll(".lsync").forEach(b => { b.outerHTML = lockSyncChip().replace(b.id ? "" : ' id="lockSync"', ""); });
  if ($("settings").open) paintSettings();
};

// ---------- the settings: the parts that change while it is open (design/sketches-settings.html #a) ----------
function paintSettings(){
  const st = LSYNC.topic ? LSYNC.state : "off";
  const [dot, txt] = {on: ["", "מחובר"], busy: ["busy", "מתחבר…"], bad: ["bad", "החיבור נפל · מנסה שוב"], off: ["off", "לא מחובר"]}[st];
  $("phoneState").innerHTML = `<span class="chip"><i class="sdot ${dot}"></i>${txt}</span>`;
  const q = (S.lockOut || []).length;
  $("phoneQ").textContent = q ? `${q === 1 ? "נעילה אחת מחכה" : `${q} נעילות מחכות`} לשליחה לטלפון` : "";
  const perm = window.Notification ? Notification.permission : "";
  $("permState").innerHTML = perm === "granted" ? `<span class="chip">מותרת</span>`
    : perm === "denied" ? `<span class="chip">חסומה</span><span class="dim">פותחים בסמל המנעול שליד הכתובת</span>`
    : perm === "default" ? `<button class="btn" type="button" onclick="enableNotifications().then(paintSettings)">לאפשר</button><span class="dim">הדפדפן ישאל פעם אחת</span>`
    : `<span class="dim">הדפדפן הזה לא שולח התראות</span>`;
  $("riskLbl").textContent = $("riskRange").value + "%";
  // the model's date from board.js ("2026-10-22 18:59", Israel time on the laptop that ran refresh_data.bat)
  const gen = (window.BOARD && BOARD.generated) || "", gd = gen ? new Date(gen.replace(" ", "T")) : null;
  const days = gd ? Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(gd).setHours(0, 0, 0, 0)) / 864e5) : 0;
  const ago = SEA.at ? Math.round((Date.now() - SEA.at) / 60000) : 0, D = SEA.d;
  const rows = [
    ["Sleeper", SEA.err ? `<i class="sdot bad"></i>${esc(SEA.err)}` : SEA.at ? `<i class="sdot"></i>עודכן ${ago ? `לפני ${ago} דק'` : "עכשיו"}<span class="dim">· כל 2 דקות, וכל 5 כשהדף ברקע</span>` : `<i class="sdot busy"></i>עוד לא נמשך`],
    ["המודל", gd ? `<span class="n">${gd.getDate()}.${gd.getMonth() + 1} ${gen.slice(11, 16)}</span><span class="dim">· ${days === 0 ? "היום" : days === 1 ? "אתמול" : `לפני ${days} ימים`} · מתעדכן ב-<span dir="ltr">refresh_data.bat</span></span>` : `<span class="dim">אין <span dir="ltr">board.js</span></span>`],
    ["שיטת הניקוד", !D ? `<span class="dim">·</span>` : scoringChanged(D.lg) ? `<i class="sdot busy"></i>השתנתה ב-Sleeper. מריצים <span dir="ltr">refresh_data.bat</span>` : "תואמת ל-Sleeper"]];
  $("dataRows").innerHTML = rows.map(([k, v]) => `<div class="kv"><span class="k2">${k}</span><span class="v">${v}</span></div>`).join("");
  $("draftSum").textContent = `מיקום ${S.mySlot || "—"} · ${S.names.length} קבוצות${S.draftId ? ` · Draft ID …${S.draftId.slice(-4)}` : ""}`;
}

// ---------- the phone (03.11.2026, design/*-phone.html, approved by Nati) ----------
// Up to 820px each screen splits into sub-tabs: a block carries data-pt (the sub-tab it lives in) and the others get .ph-off.
// The blocks that change shape on a phone (tables into lists, game cards into rows) are drawn twice from the same data:
// .dk-only for the computer, .ph-only for the phone. app-phone.css holds all of it; above 820px nothing changes.
const PHONE = matchMedia("(max-width:820px)");
PHONE.addEventListener("change", () => { if (typeof rerenderSeason === "function") rerenderSeason(); });
const PT = {
  week: [["now", "השבוע"], ["season", "העונה"], ["locks", "ניצול"]],
  watch: [["dec", "החלטות"], ["board", "הלוח"], ["vs", "היריב"]],
  fa: [["stream", "הלילה"], ["swap", "החלפות"], ["free", "פנויים"], ["mine", "הסגל שלי"]],
  live: [["mu", "מאצ'אפים"], ["tbl", "טבלה"], ["mv", "מהלכים"]],
  news: [["games", "משחקים"], ["arts", "כתבות"], ["next", "שבוע הבא"]],
  inj: [["mine", "שלך"], ["back", "חוזרים"], ["opp", "הזדמנויות"], ["lg", "בליגה"]],
};
const PT_OUT = {week: "xWeek", watch: "xWatch", fa: "xFa", live: "xLive", news: "xNews", inj: "xInj"};
// ?tab=fa&pt=free opens a sub-tab directly (for links and for the QA captures)
let qPt = new URLSearchParams(location.search).get("pt");
function ptOf(t){
  if (qPt && new URLSearchParams(location.search).get("tab") === t && PT[t].some(p => p[0] === qPt)) { S.ptab = Object.assign({}, S.ptab, {[t]: qPt}); qPt = null; }
  const k = (S.ptab || {})[t];
  return PT[t].some(p => p[0] === k) ? k : PT[t][0][0];
}
const ptabsHtml = (t, counts = {}) => `<nav class="ptabs ph-only" aria-label="${esc(PAGE_T[t] || "")}"><div class="seg" role="tablist">${PT[t].map(([k, l]) =>
  `<button type="button" role="tab" data-k="${k}" aria-selected="${k === ptOf(t)}" onclick="setPT('${t}','${k}')">${l}${counts[k] != null ? ` <span class="n">${counts[k]}</span>` : ""}</button>`).join("")}</div></nav>`;
function applyPT(out, t){
  const k = ptOf(t);
  out.querySelectorAll("[data-pt]").forEach(b => b.classList.toggle("ph-off", !b.dataset.pt.split(" ").includes(k)));
  out.querySelectorAll(".ptabs [role=tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.k === k));
  applyDV(out, t);
}
function setPT(t, k){
  S.ptab = Object.assign({}, S.ptab, {[t]: k}); save();
  applyPT($(PT_OUT[t]), t);
  window.scrollTo(0, 0);
}
// the phone's action buttons: the primary one dark with a check, the others outlined, all on one row
const pActs = a => `<div class="pacts">${a.act.map(x => `<button type="button" class="btn${x.primary ? " pri" : ""}" onclick="${x.ack ? `ackAlert('${esc(a.id)}')` : esc(x.fn)}">${x.primary ? xi("check", 16) : ""}${esc(x.t)}</button>`).join("")}</div>`;

// ---------- the computer's views (24.12.2026, v2) ----------
// Above 820px every tab opens on one view that answers "what is going on now"; the rest is one press away. A block carries
// data-dv (the views it lives in), the others get .dv-off. ?tab=fa&view=free opens a view directly.
const DV = {
  week: [["now", "השבוע"], ["season", "העונה והפלייאוף"], ["locks", "ניצול הנעילות"]],
  watch: [["mine", "הפותחים"], ["bn", "ספסל ו-IR"], ["vs", "היריב"]],
  fa: [["stream", "הלילה"], ["swap", "החלפות"], ["free", "שחקנים פנויים"]],
  inj: [["mine", "שלך וחוזרים"], ["lg", "הזדמנויות והליגה"]],
  live: [["mu", "השבוע והטבלה"], ["mv", "העונה והמהלכים"]],
  news: [["games", "משחקים"], ["next", "השבוע הבא"], ["arts", "חדשות ומהלכים"]],
};
let qDv = new URLSearchParams(location.search).get("view");
const DV1 = {};      // the opening view of a tab while he has not picked one: the market opens on the swaps when no slot is open tonight
function dvOf(t){
  if (qDv && new URLSearchParams(location.search).get("tab") === t && DV[t].some(p => p[0] === qDv)) { S.dview = Object.assign({}, S.dview, {[t]: qDv}); qDv = null; }
  const k = (S.dview || {})[t];
  return DV[t].some(p => p[0] === k) ? k : DV1[t] || DV[t][0][0];
}
// counts: {view: number or short text}; hot: the views where something waits for a decision
const dvHtml = (t, counts = {}, hot = [], side = "") => `<nav class="dvb s12 dk-only" aria-label="תצוגות של ${esc(PAGE_T[t] || "")}"><div class="seg" role="tablist">${DV[t].map(([k, l]) =>
  `<button type="button" role="tab" data-k="${k}" aria-selected="${k === dvOf(t)}" onclick="setDV('${t}','${k}')">${l}${counts[k] != null && counts[k] !== "" ? ` <span class="n${hot.includes(k) ? " hot" : ""}">${counts[k]}</span>` : ""}</button>`).join("")}</div>${side ? `<div class="dvs">${side}</div>` : ""}</nav>`;
function applyDV(out, t){
  if (!DV[t]) return;
  const k = dvOf(t);
  out.querySelectorAll("[data-dv]").forEach(b => b.classList.toggle("dv-off", !b.dataset.dv.split(" ").includes(k)));
  out.querySelectorAll(".dvb [role=tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.k === k));
}
function setDV(t, k){
  S.dview = Object.assign({}, S.dview, {[t]: k}); save();
  applyDV($(PT_OUT[t]), t);
  window.scrollTo(0, 0);
}
// from a line in one tab to the view of another tab that holds its details, on the computer and on the phone
function goTo(t, dv, pt){
  if (dv) S.dview = Object.assign({}, S.dview, {[t]: dv});
  if (pt) S.ptab = Object.assign({}, S.ptab, {[t]: pt});
  setTab(t);
}
// 1 to 7 open the tabs in the rail's order; not while typing and not over an open dialog
document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !/^[1-7]$/.test(e.key) || !inSeason() || document.querySelector("dialog[open]") || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target || {}).tagName)) return;
  const b = document.querySelectorAll("#tabs button[data-season]")[+e.key - 1]; if (b) b.click();
});
// the rail tells which tab has something waiting, so nothing has to be opened to find out
function railBadges(X){
  const put = (t, n, hot, tip) => { const b = document.querySelector(`#tabs button[data-t="${t}"]`); if (!b) return;
    let i = b.querySelector(".rbd"); if (!n) { if (i) i.remove(); b.removeAttribute("title"); return; }
    if (!i) { i = document.createElement("i"); i.className = "rbd"; b.appendChild(i); } i.textContent = n; i.classList.toggle("hot", !!hot); b.title = tip; };
  if (!X || !X.me) return;
  const act = ALR.list.filter(a => a.pri === 1 && /^(lock|conf|empty|out|nog|fin|swap)\|/.test(a.id) && !ackOf()[a.id] && !(a.due && a.due.live)).length;
  put("watch", act, true, act === 1 ? "החלטה אחת מחכה" : `${act} החלטות מחכות`);
  const sw = bestSwaps(X, 4).length; put("fa", sw, false, sw === 1 ? "החלפה אחת ששווה" : `${sw} החלפות ששוות`);
  const inj = [...X.me.st, ...X.me.bench, ...X.me.ir].filter(x => x && x.inj).length; put("inj", inj, false, `${inj} פצועים בסגל שלך`);
}

// ---------- the top bar ----------
let weekDatesMemo = {key: "", dates: []};
function weekDates(D){
  const key = `${D.season}|${D.week}|${SEA.schAt}`;
  if (weekDatesMemo.key !== key) weekDatesMemo = {key, dates: [...new Set((SEA.sch ? SEA.sch.games : []).filter(g => g.week === D.week).map(g => g.date))].sort()};
  return weekDatesMemo.dates;
}
function seasonHeader(){
  const clock = $("clock"), chip = $("syncChip"), D = SEA.d;
  $("pgTitle").textContent = PAGE_T[S.tab] || "";
  $("bellBtn").hidden = false;
  clock.className = "clock";
  chip.title = "לחיצה מושכת הכל עכשיו, כולל פציעות";
  if (!D) { $("pgSub").textContent = "עונה 26/27"; clock.innerHTML = ""; chip.innerHTML = `<i class="sdot ${SEA.err ? "bad" : "busy"}"></i>${SEA.err ? "Sleeper: שגיאה" : "טוען מ-Sleeper"}`; return; }
  const ds = weekDates(D), today = todayUS();
  $("pgSub").textContent = `שבוע ${D.week}${ds.length ? ` · ${dLbl(ds[0])} עד ${dLbl(ds[ds.length - 1])}` : ""} · היום ${WD[dObj(today).getUTCDay()]}'`;
  const myR = rosterOfUser(D, MY_USER_ID), mp = myR && D.matchups.find(m => m.roster_id === myR.roster_id);
  const op = mp && D.matchups.find(m => m.matchup_id === mp.matchup_id && m.roster_id !== mp.roster_id);
  const oppUid = op && (D.rosters.find(r => r.roster_id === op.roster_id) || {}).owner_id;
  if (SEA.sch) railBadges(seasonState());
  // the same score as the match card: the locked points only, as Sleeper shows them (07.11.2026, real locks from loadLegs)
  const X = op && SEA.sch ? seasonState() : null, pa = X && X.op ? X.me.cur : mp && mp.points || 0, pb = X && X.op ? X.op.cur : op && op.points || 0;
  clock.innerHTML = op ? `${uAvI(D, MY_USER_ID, 24)}<span>${esc(tName(D, MY_USER_ID))}</span><b class="n me">${f1(pa)}</b><span>:</span><b class="n op">${f1(pb)}</b><span>${esc(tName(D, oppUid))}</span>${uAvI(D, oppUid, 24)}${SEA.win != null ? `<span class="pc">${Math.round(SEA.win * 100)}%</span>` : ""}` : "";
  const ago = Math.round((Date.now() - SEA.at) / 60000);
  chip.innerHTML = `<i class="sdot ${SEA.loading ? "busy" : SEA.err ? "bad" : ""}"></i>${SEA.loading ? "מעדכן" : SEA.err ? `הרענון נכשל · מוצגים נתונים מלפני ${ago} דק׳` : ago ? `עודכן לפני ${ago} דק'` : "עודכן עכשיו"}`;
}

// a lock of the opponent's, marked by hand: the date of the game he locked, a second press takes it back. A lock Sleeper
// already counts (not marked here) is cancelled with false, as for your own players. This browser only, no phone.
function toggleOppLock(id, date){
  const X = seasonState(), w = X && X.myR && X.D.week; if (!w) return;
  // the real locks came from Sleeper (loadLegs): nothing to mark by hand, a mark would be overridden anyway
  if (X.D.legs) { toast("הנעילות של היריב נמשכות עכשיו ישר מ-Sleeper, אין צורך לסמן"); return; }
  // any other team's player: the opponent's board and the league's player-by-player matchup
  const x = X.D.rosters.filter(r => r.owner_id !== MY_USER_ID).map(r => teamWeek(X.D, X.Wm, r))
    .flatMap(T => [...T.st, ...T.bench, ...T.ir]).filter(Boolean).find(y => y.id === id);
  if (!x || !x.played.some(g => g.date === date)) return;
  S.locks = S.locks || {}; const wk = S.locks[w] = S.locks[w] || {};
  if (wk[id] === date) delete wk[id];
  else if (x.locked && x.lockedOn === date) wk[id] = false;
  else wk[id] = date;
  save(); refreshAlerts(); rerenderSeason();
}

// ---------- "השבוע שלי" (30.11.2026): a summary with charts, not a second copy of the other tabs ----------
// Nati: "בשבוע שלי עדיף שיהיה סיכומים גרפים ... להוריד כפיליות בטאבים". The lock board and the opponent's locks moved to
// "נעילות והרכב" (lockBoardHtml), tonight's games stay in "חדשות", the swaps in the market, the injuries in their tab.
// Here: the score and the race by day, one line per tab with what waits there, the season week by week from Sleeper's
// official points and max_points (loadLegPts in league_tabs.js), how much of the possible the locks kept, and where this
// week's points go.
function renderWeek(){
  const out = $("xWeek");
  startSeasonTimer();
  if (xGate(out)) return;
  const X = seasonState();
  if (!X || !X.myR) { out.innerHTML = `<section class="blk s12"><p class="mut">לא מצאתי את הקבוצה שלך בליגה הזאת.</p></section>`; return; }
  const {D, Wm, me, op, oppR, myR, plan} = X;
  SEA.win = op ? winP(me, op) : null;
  if (!LIVE.data && !LIVE.loading && !LIVE.err) fetchLive();
  const today = Wm.today, dates = Wm.dates;
  const countedOn = x => x ? (x.locked ? x.lockedOn : x.lastDate) : null;
  const sgn = v => `${v >= 0 ? "+" : "−"}${f1(Math.abs(v))}`;
  const LW = LIVE.data, MoW = LW ? liveModel(LW) : null, tmW = MoW && MoW.teams.find(t => t.uid === MY_USER_ID);
  const TWk = {}; if (LW && D.week === LW.week) D.rosters.forEach(r => { TWk[r.roster_id] = teamWeek(D, Wm, r); });
  const odds = tmW ? playoffOdds(LW, MoW, TWk) : null, myOdds = odds && odds[tmW.rid];
  const html = [ptabsHtml("week"), dvHtml("week", {season: myOdds ? poPct(myOdds.po) : ""}, [], myOdds ? `<span>סיכוי לפלייאוף <b class="n">${poPct(myOdds.po)}</b></span><span>מאזן צפוי <b class="n"><bdi>${f1(myOdds.wins)}-${f1(LW.reg - myOdds.wins)}</bdi></b></span>` : "")];
  const st = me.st.filter(Boolean);

  // ---- 1. the match, with the race by day ----
  if (op) {
    const pw = SEA.win, live = [...me.st, ...op.st].some(x => x && x.g.some(g => g.live));
    const started = [...me.st, ...op.st].some(x => x && x.played.length);
    const dots = T => T.st.map((x, i) => `<i class="${x && x.locked ? "on" : ""}" title="${SLOTS[i]}${x ? ` · ${esc(x.p.n)}${x.locked ? ` · נעול ${f1(x.pts || 0)}` : ""}` : ""}"></i>`).join("");
    const team = (T, R, uid, mine) => `<div class="lt ${mine ? "me" : "op"}">
        <div class="lth">${mine ? uAvI(D, uid, 60) : ""}<div><b>${esc(tName(D, uid))}</b><small>${mine ? "אתה · " : ""}${recOf(R)} · מקום ${rankOf(D, R.roster_id)}</small></div>${mine ? "" : uAvI(D, uid, 60)}</div>
        <div class="lbig n${started ? "" : " model"}" title="${started ? "הנעולים בלבד, כמו התוצאה ב-Sleeper" : "צפי לסוף השבוע"}">${f1(started ? T.cur : T.exp)}</div>
        <div class="ldots">${dots(T)}<small>נעול ${T.nLocked} מתוך ${SLOTS.length}${started ? ` · אם נגמר עכשיו <span class="n">${f1(T.prov)}</span>` : ""}</small></div></div>`;
    const gap = me.exp - op.exp;
    // the race: what counts now, summed by the day of the game it counts from; then a dashed line to the projection
    const cum = T => { let s = 0; return dates.map(d => (s += T.st.filter(x => x && countedOn(x) === d).reduce((a, x) => a + (x.pts || 0), 0))); };
    const n = dates.length, nDone = dates.filter(d => d <= today).length, VW = PHONE.matches ? 420 : 470;
    const cm = cum(me), co = cum(op), top = Math.max(me.exp, op.exp, cm[n - 1] || 0, co[n - 1] || 0, 1) * 1.1;
    const x = i => n < 2 ? VW / 2 : VW - 64 - i * ((VW - 150) / (n - 1)), y = v => 150 - v / top * 136;
    const step = top > 240 ? 100 : 50, ticks = Array.from({length: Math.floor(top / step) + 1}, (_, k) => k * step);
    // the two end labels: pushed apart when they would sit on each other
    const endV = (c, T) => started && nDone >= n ? c[n - 1] : T.exp, em = endV(cm, me), eo = endV(co, op);
    const off = Math.abs(y(em) - y(eo)) < 20 ? (20 - Math.abs(y(em) - y(eo))) / 2 : 0, offOf = mine => (mine === (em >= eo) ? -off : off);
    const line = (c, T, cls) => {
      const k = started ? nDone : 0, pts = c.slice(0, k).map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
      const end = k ? [x(k - 1), y(c[k - 1])] : [x(0) + 26, y(0)];
      const fin = k < n ? `<polyline points="${end[0].toFixed(1)},${end[1].toFixed(1)} ${x(n - 1).toFixed(1)},${y(T.exp).toFixed(1)}" class="dash"/>` : "";
      const v = k < n ? T.exp : c[n - 1];
      return `<g class="${cls}">${pts.length > 1 ? `<polyline points="${pts.join(" ")}"/>` : ""}${fin}${c.slice(0, k).map((v2, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v2).toFixed(1)}" r="3.5"><title>${esc(tName(D, T.uid))} · ${dLbl(dates[i])} · ${f1(v2)}</title></circle>`).join("")}<circle class="end" cx="${x(n - 1).toFixed(1)}" cy="${y(v).toFixed(1)}" r="5"/><text x="${(x(n - 1) - 10).toFixed(1)}" y="${(y(v) + 4 + offOf(cls === "me")).toFixed(1)}" text-anchor="end">${f1(v)}</text></g>`;
    };
    const race = `<svg class="wrace" viewBox="0 0 ${VW} 178" role="img" aria-label="המרוץ לפי ימים">
      ${ticks.map(t => `<line x1="40" x2="${VW - 44}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text class="ax" x="${VW - 4}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${t}</text>`).join("")}
      ${dates.map((d, i) => `<text class="day${d === today ? " td" : ""}" x="${x(i).toFixed(1)}" y="174" text-anchor="middle">${WD[dObj(d).getUTCDay()]}' ${dObj(d).getUTCDate()}</text>`).join("")}
      ${line(co, op, "op")}${line(cm, me, "me")}</svg>`;
    html.push(`<section class="blk lm lm2 s12 dk-only" data-dv="now" aria-label="המאץ'"><div class="lma"><div class="bh"><h2>המאץ'</h2><span class="meta">שבוע ${D.week} · מול ${esc(tName(D, op.uid))} · ${started ? "נעול, כמו ב-Sleeper" : "צפי לסוף השבוע"}</span><span class="sp"></span>${live ? `<span class="chip live"><i></i>חי</span>` : started ? "" : `<span class="chip">עוד לא התחיל</span>`}</div>
      <div class="lsb">${team(me, myR, MY_USER_ID, true)}
        <div class="lmid"><small>סיכוי לנצח</small><span class="n lpct">${Math.round(pw * 100)}%</span><div class="lsplit"><i style="width:${(pw * 100).toFixed(1)}%"></i></div>
          <small>צפי לסוף השבוע</small><small class="d"><span class="n" style="color:var(--model)">${f1(me.exp)} : ${f1(op.exp)}</span></small></div>
        ${team(op, oppR, op.uid, false)}</div>
      <div class="lstrip"><div><small>פער בצפי</small><span class="n ${gap >= 0 ? "pos" : "neg"}">${sgn(gap)}</span></div><div><small>משחקים שנשארו</small><span class="n">${me.nLeft} : ${op.nLeft}</span></div><div><small>משחקים היום</small><span class="n">${me.nToday} : ${op.nToday}</span></div><div><small>נעולים</small><span class="n">${me.nLocked} : ${op.nLocked}</span></div></div></div>
      <div class="lmb"><div class="wrc-h"><b>המרוץ לפי ימים</b><span class="lg"><i class="me"></i>אתה<i class="op"></i>${esc(tName(D, op.uid))}<i class="ds"></i>צפי</span></div>${race}</div></section>`);
    // the phone's score: the two numbers, the chance as one bar, three numbers below (design/week-phone.html)
    const pside = (T2, R, uid, mine) => `<div class="pside ${mine ? "me" : "op"}"><div class="pwho">${uAvI(D, uid, 38)}<div><b>${esc(tName(D, uid))}</b><small>${mine ? "אתה · " : ""}${recOf(R)} · מקום ${rankOf(D, R.roster_id)}</small></div></div><span class="pbig n${started ? "" : " model"}">${f1(started ? T2.cur : T2.exp)}</span></div>`;
    const pc = Math.round(pw * 100);
    html.push(`<section class="blk psc ph-only" data-pt="now" aria-label="התוצאה">
      <div class="psides">${pside(me, myR, MY_USER_ID, true)}<span class="pcol">:</span>${pside(op, oppR, op.uid, false)}</div>
      <div class="pwin"><span class="n">${pc}%</span><span class="lsplit"><i style="width:${(pw * 100).toFixed(1)}%"></i></span><span class="n op">${100 - pc}%</span></div>
      <div class="pwl">${live ? `<span class="chip live"><i></i>חי</span> ` : ""}סיכוי לנצח · ${started ? `נעול כמו ב-Sleeper · אם נגמר עכשיו <span class="n">${f1(me.prov)} : ${f1(op.prov)}</span>` : "עוד לא התחיל"}</div>
      <div class="pstrip"><div><small>צפי לסוף השבוע</small><span class="n mdl">${f1(me.exp)} : ${f1(op.exp)}</span></div><div><small>פער בצפי</small><span class="n ${gap >= 0 ? "pos" : "neg"}">${sgn(gap)}</span></div><div><small>נשארו</small><span class="n">${me.nLeft} : ${op.nLeft}</span></div></div>
      <div class="wrc-h"><b>המרוץ לפי ימים</b></div>${race}</section>`);
  } else html.push(`<section class="blk lm"><div class="bh"><h2>המאץ'</h2></div><p class="mut">אין מאץ'אפ לשבוע ${D.week} עדיין.</p></section>`);

  // ---- 2. what waits in each tab: one line each, the details are there ----
  {
    const live = x => x.g.some(g => g.live);
    const open = st.filter(x => !x.locked && (x.left.length || live(x)));
    const toLock = open.filter(x => x.act === "lock" && !x.pass && !live(x));
    const nextTip = x => x.left.length ? tipAt(x.team, x.left[0].date) : Infinity;
    const nx = open.filter(x => !live(x)).sort((a, b) => nextTip(a) - nextTip(b))[0];
    const when = x => { const t = tipOf(x.team, x.left[0].date); return t && t.t ? ilTime(t.t) : dLbl(x.left[0].date); };
    const nm = list => list.map(x => esc(surname(x.p.n))).join(", ");
    const sw = bestSwaps(X, 1)[0];
    const hurt = [...me.st, ...me.bench, ...me.ir].filter(x => x && x.inj);
    const hurtOut = hurt.filter(x => isOut(x.inj)), hurtSt = hurt.filter(x => me.st.includes(x) && !x.locked && isOut(x.inj));
    const rets = hurt.map(x => ({x, r: (espnInjOf(x.id) || {}).ret})).filter(o => o.r).sort((a, b) => a.r.localeCompare(b.r));
    const alerts = openAlerts().filter(a => a.pri <= 2).length, fyi = openAlerts().length - alerts;
    const HC = {lock: "c-lock", swap: "c-line", userplus: "c-fa", shield: "c-inj", bell: "c-bell"};
    const row = (ic, k, t, s, go, cls = "") => `<button type="button" class="whub-r ${HC[ic]}${cls}" onclick="${go}"><span class="ic">${xi(ic, 18)}</span><span class="tx"><small class="k">${k}</small><b>${t}</b><small>${s}</small></span>${xi("chev", 16)}</button>`;
    html.push(`<section class="blk s4 whub" data-pt="now" data-dv="now" aria-label="מה מחכה לך"><div class="bh"><h2>מה מחכה לך</h2><span class="meta">הפרטים בכל טאב</span></div>
      ${row("lock", "נעילות", toLock.length ? `${toLock.length === 1 ? "נעילה אחת" : `${toLock.length} נעילות`} עכשיו` : open.length ? `${open.length} פתוחים, אין מה לנעול כרגע` : "כל הפותחים נעולים או סיימו",
        nx ? `הבא: ${esc(surname(nx.p.n))} · ${esc(when(nx))}` : `${st.filter(x => x.locked).length} נעולים מתוך ${SLOTS.length}`, "goTo('watch','mine','dec')", toLock.length ? " hot" : "")}
      ${row("swap", "הרכב", plan.ins.length ? `להכניס ${nm(plan.ins.slice(0, 2))}` : "ההרכב מסודר", plan.ins.length ? `במקום ${plan.outs.length ? nm(plan.outs.slice(0, 2)) : "משבצת ריקה"}` : hurtSt.length ? `${nm(hurtSt)} בחוץ ועדיין בהרכב` : "אין שינוי לפני המשחקים הבאים", "goTo('watch','mine','dec')", plan.ins.length || hurtSt.length ? " hot" : "")}
      ${row("userplus", "שוק", sw ? `${esc(surname(sw.c.p.n))} במקום ${esc(surname(sw.d.p.n))}` : "אין החלפה ששווה עכשיו", sw ? `<span class="n">${sgn(sw.g)}</span> בשבועיים` : "המעקב ממשיך בשוק", "goTo('fa','swap','swap')")}
      ${row("shield", "פציעות", hurt.length ? `${hurtOut.length} בחוץ${hurt.length > hurtOut.length ? ` · ${hurt.length - hurtOut.length} בספק` : ""}` : "אין פצועים אצלך", rets.length ? `${esc(surname(rets[0].x.p.n))} חוזר ${ijDate(rets[0].r)}` : hurt.length ? "בלי תאריך חזרה" : "כל הסגל כשיר", "goTo('inj','mine','mine')", hurtSt.length ? " hot" : "")}
      ${row("bell", "התראות", alerts ? `${alerts === 1 ? "אחת" : alerts} לטיפול` : "אין מה לטפל", fyi ? `ועוד ${fyi} עדכונים לידיעה` : alerts ? "פתיחת הרשימה" : "הכל טופל", "toggleAlertsPop()")}</section>`);
  }

  // ---- 3. the season, week by week, and 4. how much of the possible the locks kept ----
  const L = LIVE.data, Mo = L ? liveModel(L) : null, tm = Mo && Mo.teams.find(t => t.uid === MY_USER_ID);
  if (!Mo || !tm) html.push(`<section class="blk s12 wssn" data-pt="season" data-dv="season"><div class="bh"><h2>העונה שלך</h2></div><p class="mut">${LIVE.err ? "לא הצלחתי למשוך את העונה מ-Sleeper." : "טוען את העונה מ-Sleeper"}</p></section>`);
  else if (!Mo.regDone) html.push(`<section class="blk s12 wssn" data-pt="season" data-dv="season"><div class="bh"><h2>העונה שלך</h2></div><p class="mut">מתמלא אחרי השבוע הראשון.</p></section>`);
  else {
    const n = Mo.regDone, rid = tm.rid, P = L.legPts || {};
    const wk = Array.from({length: n}, (_, i) => {
      const o = Mo.opp[rid][i], mx = P[i + 1] && P[i + 1][rid] ? P[i + 1][rid][1] : null;
      return {w: i + 1, a: Mo.pts[rid][i] || 0, b: o != null ? Mo.pts[o][i] || 0 : null, r: Mo.res[rid][i], mx};
    });
    const over = op && !me.nLeft && !op.nLeft && ![...me.st, ...op.st].some(x => x && x.g.some(g => g.live));
    const cur = op ? {w: D.week, a: over ? me.prov : me.exp, b: over ? op.prov : op.exp, cur: true, over} : null;
    const rows = cur && D.week > n ? [...wk, cur] : wk;
    // all-play: every week against every other team
    let apW = 0, apL = 0;
    for (let i = 0; i < n; i++) Mo.teams.forEach(t => { if (t.rid === rid) return; const a = Mo.pts[rid][i] || 0, b = Mo.pts[t.rid][i] || 0; if (a > b) apW++; else if (a < b) apL++; });
    const byPf = Mo.teams.slice().sort((a, b) => b.pf - a.pf), pfRank = byPf.findIndex(t => t.rid === rid) + 1;
    const byPa = Mo.teams.slice().sort((a, b) => b.pa - a.pa), paRank = byPa.findIndex(t => t.rid === rid) + 1;
    const xw = apW + apL ? apW / (apW + apL) * n : 0;
    const kpi = (k, v, s, cls = "") => `<div class="wk${cls}"><small>${k}</small><span class="n">${v}</span><small>${s}</small></div>`;
    // the dumbbell: you and the opponent each week, the line green on a win; a ring where Sleeper's max was
    const vals = rows.flatMap(r => [r.a, r.b, r.mx]).filter(v => v != null);
    const lo = Math.floor(Math.min(...vals) * 0.96 / 10) * 10, hi = Math.ceil(Math.max(...vals) * 1.02 / 10) * 10;
    const VW = PHONE.matches ? 420 : 900, N = rows.length, x = i => N < 2 ? VW / 2 : VW - 80 - i * ((VW - 150) / (N - 1)), VH = PHONE.matches ? 236 : 440, y = v => VH - 40 - (v - lo) / (hi - lo || 1) * (VH - 60);
    const gstep = hi - lo > 120 ? 40 : 20, grid = []; for (let v = Math.ceil(lo / gstep) * gstep; v <= hi; v += gstep) grid.push(v);
    const opName = i => { const o = Mo.opp[rid][i]; const t = o != null && Mo.byRid[o]; return t ? t.name : ""; };
    const svg = `<svg class="wdb" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="הניקוד שלך מול היריב בכל שבוע">
      ${grid.map(v => `<line x1="30" x2="${VW - 44}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="ax" x="${VW - 4}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v}</text>`).join("")}
      ${rows.map((r, i) => { const X1 = x(i).toFixed(1), win = r.cur ? r.a >= r.b : r.r === "W";
        return `<g class="wkg${r.cur ? " cur" : win ? " w" : " l"}"><title>שבוע ${r.w}${r.cur ? (r.over ? " · נגמר, Sleeper עוד לא סגר רשמית" : " · צפי") : ""} · אתה ${f1(r.a)} · ${esc(r.cur ? tName(D, op.uid) : opName(i))} ${r.b != null ? f1(r.b) : "·"}${r.mx ? ` · המקסימום ${f1(r.mx)}` : ""}</title>
          ${r.mx ? `<line class="mxl" x1="${X1}" x2="${X1}" y1="${y(r.a).toFixed(1)}" y2="${y(r.mx).toFixed(1)}"/><circle class="mx" cx="${X1}" cy="${y(r.mx).toFixed(1)}" r="5"/>` : ""}
          ${r.b != null ? `<line class="gp" x1="${X1}" x2="${X1}" y1="${y(r.a).toFixed(1)}" y2="${y(r.b).toFixed(1)}"/><circle class="o" cx="${X1}" cy="${y(r.b).toFixed(1)}" r="5.5"/>` : ""}
          <circle class="m" cx="${X1}" cy="${y(r.a).toFixed(1)}" r="6.5"/>
          <text class="wl" x="${X1}" y="${VH - 22}" text-anchor="middle">${PHONE.matches ? r.w : r.cur ? "השבוע" : `שבוע ${r.w}`}</text><text class="res" x="${X1}" y="${VH - 6}" text-anchor="middle">${r.cur ? (r.over ? (PHONE.matches ? "?" : win ? "ניצחון?" : "הפסד?") : "צפי") : PHONE.matches ? (win ? "נ" : "ה") : win ? "ניצחון" : "הפסד"}</text></g>`; }).join("")}</svg>`;
    html.push(`<section class="blk s8 wssn" data-pt="season" data-dv="season" aria-label="העונה שלך"><div class="bh"><h2>העונה שלך</h2><span class="meta">הניקוד הרשמי של Sleeper, שבוע אחרי שבוע</span></div>
      <div class="wkpi">${kpi("מאזן", `${tm.wins}-${tm.losses}`, `מקום ${tm.rank} מתוך ${Mo.teams.length}`)}${kpi("ממוצע לשבוע", f1(tm.pf), `${pfRank === 1 ? "הכי הרבה בליגה" : `מקום ${pfRank} בליגה`}`)}
        ${kpi("מול כל הליגה", `${apW}-${apL}`, `${f1(xw)} ניצחונות היו מגיעים לך`, xw - tm.wins >= 1 ? " luck" : "")}${kpi("נגדך בממוצע", f1(tm.pa), paRank === 1 ? "הכי הרבה בליגה" : `מקום ${paRank} בליגה`)}</div>
      <div class="wlg"><span><i class="m"></i>אתה</span><span><i class="o"></i>היריב</span><span><i class="mx"></i>המקסימום שהיה אפשר</span><span><i class="ln w"></i>ניצחון</span><span><i class="ln l"></i>הפסד</span></div>
      ${svg}</section>`);
    if (odds) html.push(oddsHtml(Mo, odds, L, "s4", 'data-pt="season" data-dv="season"'));
    // the locks: Sleeper's points against its max_points (the best game of each player in the best lineup, in hindsight)
    const eff = Mo.teams.map(t => { let a = 0, m = 0, k = 0; for (let w = 1; w <= n; w++) { const v = P[w] && P[w][t.rid]; if (v && v[1]) { a += v[0]; m += v[1]; k++; } } return {t, p: m ? a / m * 100 : null, gap: k ? (m - a) / k : null}; }).filter(e => e.p != null).sort((a, b) => b.p - a.p);
    const mine = eff.find(e => e.t.rid === rid);
    if (mine) {
      const rank = eff.indexOf(mine) + 1, best = eff[0];
      const lo2 = Math.floor(Math.min(...eff.map(e => e.p)) / 5) * 5 - 5, sc = v => (v - lo2) / (100 - lo2) * 100;
      const perWk = wk.filter(r => r.mx).map(r => ({w: r.w, p: r.a / r.mx * 100}));
      html.push(`<section class="blk s4 weff" data-pt="locks" data-dv="locks" aria-label="ניצול הנעילות"><div class="bh"><h2>ניצול הנעילות</h2><span class="meta">מה נספר מתוך המקסימום</span></div>
        <div class="wbig"><span class="n">${mine.p.toFixed(1)}%</span><small>מקום ${rank} מתוך ${eff.length} · נשארו בחוץ <span class="n">${f1(mine.gap)}</span> נק' בשבוע${best.t.rid !== rid ? `, אצל ${esc(best.t.name)} <span class="n">${f1(best.gap)}</span>` : ""}</small></div>
        <div class="wdots"><div class="ax"><span class="n">${lo2}%</span><span class="n">100%</span></div>${eff.map(e => `<div class="wdr${e.t.rid === rid ? " me" : ""}"><span class="nm">${esc(e.t.name)}</span><span class="tr"><i style="right:${sc(e.p).toFixed(1)}%"></i></span><span class="n">${e.p.toFixed(1)}%</span></div>`).join("")}</div>
        ${perWk.length ? `<div class="wwk"><small>אצלך לפי שבוע${perWk.length > 8 ? " · 8 האחרונים" : ""}</small><div>${perWk.slice(-8).map(r => `<span class="${r.p >= 95 ? "hi" : r.p < 90 ? "lo" : ""}"><small>${r.w}</small><b class="n">${Math.round(r.p)}%</b></span>`).join("")}</div></div>` : ""}
        <div class="note">המקסימום של Sleeper הוא המשחק הכי טוב של כל אחד מ-9 הפותחים בסוף השבוע, בדיעבד. הספסל לא נכלל, אז כל הפער הוא עיתוי הנעילות. הפירוק בהמשך העמוד.</div></section>`);
    } else html.push(`<section class="blk s4 weff" data-pt="locks" data-dv="locks"><div class="bh"><h2>ניצול הנעילות</h2></div><p class="mut">Sleeper עוד לא סגר שבוע. מתמלא אחרי השבוע הראשון.</p></section>`);
    // ---- where the points went (30.11.2026, Nati: "כן, לבנות"): every point between Sleeper's points and its max_points.
    // max_points = each final starter's best game (checked on 30 team-weeks), so the gap has three parts: a lock with a
    // better game after it, a higher score that passed without a lock, and an unlocked player who sat out his team's
    // last game: Sleeper counts the team's last game, so the slot is 0 (week 3: Sabonis) ----
    const LS = lockLoss(L), nW = new Set(LS.map(r => r.w)).size;
    if (LS.length && nW) {
      const sum = id => { const rs = LS.filter(r => r.rid === id); return {early: rs.reduce((a, r) => a + r.early, 0) / nW, late: rs.reduce((a, r) => a + r.late, 0) / nW, zero: rs.reduce((a, r) => a + r.zero, 0) / nW}; };
      const tms = Mo.teams.map(t => ({t, ...sum(t.rid)})).map(o => ({...o, tot: o.early + o.late + o.zero})).sort((a, b) => a.tot - b.tot);
      const me2 = tms.find(o => o.t.rid === rid), top = tms[0], mxT = Math.max(1, ...tms.map(o => o.tot));
      const seg = (v, cls) => v > 0.05 ? `<i class="${cls}" style="width:${(v / mxT * 100).toFixed(2)}%"></i>` : "";
      const lateShare = o => o.tot ? o.late / o.tot : 0;
      const insight = me2 && top && top.t.rid !== rid
        ? (lateShare(me2) > 0.5 && lateShare(top) < 0.5 ? `אצלך <b>${Math.round(lateShare(me2) * 100)}%</b> מהפער הוא ציונים גבוהים שעברו בלי נעילה. אצל ${esc(top.t.name)}, שמפסיד הכי מעט, רוב הפער הוא נעילה מוקדמת: הוא נועל מהר ולא נותן לציון טוב לברוח.`
          : `${esc(top.t.name)} מפסיד הכי מעט: <span class="n">${f1(top.tot)}</span> נק' בשבוע, מול <span class="n">${f1(me2.tot)}</span> אצלך.`)
        : me2 ? `אתה מפסיד הכי מעט בליגה: <span class="n">${f1(me2.tot)}</span> נק' בשבוע.` : "";
      const myMiss = LS.filter(r => r.rid === rid).flatMap(r => r.miss).sort((a, b) => b.loss - a.loss).slice(0, 6);
      const dd = d => `${WD[dObj(d).getUTCDay()]}' ${dObj(d).getUTCDate()}.${dObj(d).getUTCMonth() + 1}`;
      const missTxt = m => m.kind === "early" ? `נעול על <span class="n">${f1(m.c)}</span> ב-${dd(m.cd)}, ואחר כך <span class="n">${f1(m.best)}</span> ב-${dd(m.bd)}`
        : m.kind === "zero" ? `נספר <span class="n">${f1(m.c)}</span>, והמשחק הכי טוב שלו היה <span class="n">${f1(m.best)}</span>`
        : `<span class="n">${f1(m.best)}</span> ב-${dd(m.bd)} עבר בלי נעילה, ונספר <span class="n">${f1(m.c)}</span>${m.locked ? ` (נעול ב-${dd(m.cd)})` : ""}`;
      html.push(`<section class="blk s12 wloss" data-pt="locks" data-dv="locks" aria-label="איפה הלכו הנקודות"><div class="bh"><h2>איפה הלכו הנקודות</h2><span class="meta">כל נקודה בין מה שנספר למקסימום, ממוצע לשבוע · ${nW === 1 ? "שבוע אחד" : `${nW} שבועות`}</span></div>
        ${me2 ? `<div class="wlk3"><div class="e"><small>נעלת, ואחר כך בא משחק טוב יותר</small><span class="n">${f1(me2.early)}</span></div><div class="l"><small>ציון גבוה עבר בלי נעילה</small><span class="n">${f1(me2.late)}</span></div><div class="z"><small>נח במשחק האחרון, בלי נעילה</small><span class="n">${f1(me2.zero)}</span></div><div class="t"><small>סה"כ בשבוע</small><span class="n">${f1(me2.tot)}</span></div></div>` : ""}
        ${insight ? `<p class="wins">${insight}</p>` : ""}
        <div class="wlcols"><div><h3>כל הקבוצות</h3>${tms.map(o => `<div class="wtr${o.t.rid === rid ? " me" : ""}"><span class="nm">${esc(o.t.name)}</span><span class="st">${seg(o.early, "e")}${seg(o.late, "l")}${seg(o.zero, "z")}</span><span class="n">${f1(o.tot)}</span></div>`).join("")}
          <div class="wlg2"><span><i class="e"></i>נעילה מוקדמת</span><span><i class="l"></i>ציון שעבר</span><span><i class="z"></i>נח במשחק האחרון</span></div></div>
        <div><h3>הפספוסים הגדולים שלך</h3>${myMiss.map(m => `<div class="wmr">${hsI(m.pid, 34)}<div class="tx"><b><bdi>${esc(pOf(m.pid).n)}</bdi> <small>· שבוע ${m.w}</small></b><small>${missTxt(m)}</small></div><span class="n d ${m.kind}">−${f1(m.loss)}</span></div>`).join("") || `<p class="mut">אין פספוסים.</p>`}</div></div>
        <div class="note">מחושב מהניקוד הרשמי של Sleeper, מהנעילות שלו ומהמשחקים של 9 הפותחים בסוף כל שבוע. "בדיעבד": לא כל נעילה מוקדמת היא טעות, אבל ציון שעבר וחזר נמוך יותר הוא המקום לבדוק את הרף.</div></section>`);
    }
  }

  // ---- 5. where the points go this week: the slots against the opponent, and what each lock kept ----
  if (op) {
    const gaps = SLOTS.map((s, i) => { const a = me.st[i] ? me.st[i].exp : 0, b = op.st[i] ? op.st[i].exp : 0; return {s, a, b, d: a - b, i}; });
    const mxd = Math.max(1, ...gaps.map(g => Math.abs(g.d))), tot = me.exp - op.exp;
    const mark = x => !x ? "" : x.locked ? `<i class="lk" title="נעול">${xi("lock", 11)}</i>` : x.g.some(g => g.live) ? `<i class="lv" title="משחק עכשיו"></i>` : "";
    const nmS = x => `<span class="wnm dk-only">${x ? `${hsI(x.id, 28)}<b>${esc(surname(x.p.n))}</b>${mark(x)}` : `<em>ריק</em>`}</span>`;
    html.push(`<section class="blk s8 wgap" data-pt="now" data-dv="now" aria-label="משבצת מול משבצת"><div class="bh"><h2>משבצת מול משבצת</h2><span class="meta">הצפי שלך מול ${esc(tName(D, op.uid))} · <span class="n ${tot >= 0 ? "pos" : "neg"}">${sgn(tot)}</span> בסך הכל</span></div>
      <div class="wgr head"><span></span><span class="dk-only"></span><span>אתה</span><span class="c"><span>יותר אצלו</span><span>יותר אצלך</span></span><span>הוא</span><span class="dk-only"></span></div>
      ${gaps.map(g => `<div class="wgr" title="${esc(me.st[g.i] ? me.st[g.i].p.n : "ריק")} מול ${esc(op.st[g.i] ? op.st[g.i].p.n : "ריק")}"><span class="sl">${g.s}</span>${nmS(me.st[g.i])}<span class="n${g.d >= 0 ? " b" : ""}">${f1(g.a)}</span><span class="c"><i class="${g.d >= 0 ? "pos" : "neg"}" style="width:${(Math.abs(g.d) / mxd * 36).toFixed(1)}%"></i><b class="n ${g.d >= 0 ? "pos" : "neg"}">${sgn(g.d)}</b></span><span class="n${g.d < 0 ? " b" : ""}">${f1(g.b)}</span>${nmS(op.st[g.i])}</div>`).join("")}</section>`);
  }
  {
    // a starter counts once his week is decided (locked, or no games left): what counted against his best game this week
    const done = st.filter(x => x.played.length && (x.locked || !x.left.length));
    const rows = done.map(x => { const best = Math.max(...x.played.map(g => g.fp || 0)); return {x, c: x.locked ? x.pts || 0 : x.lastFp || 0, best}; }).sort((a, b) => (b.best - b.c) - (a.best - a.c));
    const sc = Math.max(1, ...rows.map(r => r.best)), C = rows.reduce((s, r) => s + r.c, 0), Bst = rows.reduce((s, r) => s + r.best, 0);
    html.push(`<section class="blk s8 wcnt" data-pt="locks" data-dv="locks" aria-label="מה נספר השבוע"><div class="bh"><h2>מה נספר השבוע</h2><span class="meta">${rows.length ? `${rows.length} פותחים שהשבוע שלהם נסגר` : "עוד אין פותח שנסגר"}</span></div>
      ${rows.length ? `<div class="wlsum"><span class="n">${f1(C)}</span><small>נספר מתוך <span class="n">${f1(Bst)}</span> אם כל אחד היה ננעל על המשחק הכי טוב שלו (<span class="n">${(C / Bst * 100).toFixed(0)}%</span>)</small></div>
      ${rows.map(r => `<div class="wlr">${hsI(r.x.id, 32)}<span class="nm"><b>${esc(surname(r.x.p.n))}</b><small>${r.x.locked ? `נעול ${dLbl(r.x.lockedOn)}` : "המשחק האחרון"}</small></span><span class="br"><i class="b" style="width:${(r.best / sc * 100).toFixed(1)}%"></i><i class="c" style="width:${(r.c / sc * 100).toFixed(1)}%"></i></span><span class="n v">${f1(r.c)}</span><span class="n d${r.best - r.c >= 5 ? " lo" : ""}">${r.best - r.c > 0.05 ? `−${f1(r.best - r.c)}` : "✓"}</span></div>`).join("")}
      <div class="note">הפס הכהה = מה שנספר, הבהיר = המשחק הכי טוב שלו השבוע. ✓ = ננעל על הכי טוב.</div>` : `<p class="mut">כשפותח ננעל או מסיים את השבוע, הוא מופיע כאן עם ההשוואה למשחק הכי טוב שלו.</p>`}</section>`);
  }
  out.innerHTML = html.join("");
  applyPT(out, "week");
  seasonHeader();
}

// the playoff odds, a row a team: the chance, and where it is likely to finish (playoff.js)
function oddsHtml(Mo, odds, L, span, attrs){
  const ptm = L.lg.settings.playoff_teams, ts = Mo.teams.slice().sort((a, b) => odds[b.rid].po - odds[a.rid].po || odds[b.rid].wins - odds[a.rid].wins);
  return `<section class="blk ${span} wodd" ${attrs} aria-label="הסיכוי לפלייאוף"><div class="bh"><h2>הסיכוי לפלייאוף</h2><span class="meta">${ptm} מתוך ${Mo.teams.length} עולות</span></div>
    ${ts.map(t => { const o = odds[t.rid], me = t.uid === MY_USER_ID, top = o.seeds.reduce((a, v, i) => a + v * (i + 1), 0);
      return `<div class="wor${me ? " me" : ""}" title="${o.seeds.map((v, i) => `מקום ${i + 1}: ${poPct(v)}`).join(" · ")}"><span class="nm"><b>${esc(t.name)}</b><small><bdi>${t.wins}-${t.losses}</bdi> עכשיו · צפוי <bdi>${f1(o.wins)}</bdi> ניצחונות</small></span><span class="n v">${poPct(o.po)}</span><span class="tr"><i style="width:${(o.po * 100).toFixed(1)}%"></i></span><small class="sd">בממוצע מקום ${f1(top)}</small></div>`; }).join("")}
    <div class="note">${PO.runs.toLocaleString("en-US")} הרצות של שאר הלוח, לפי הניקוד עד עכשיו והצפי של השבוע. הערכה, לא ודאות: היא לא יודעת על פציעות וטריידים שעוד יקרו.</div></section>`;
}

// every point between Sleeper's points and its max_points, per closed week and roster (30.11.2026). max_points = each final
// starter's best game, so: early = locked, then a better game; late = a higher game passed unlocked (or before the locked
// one); zero = unlocked, and he sat out his team's last game: Sleeper counts that game, so the slot is 0. Uses loadLegPts' starters and
// starters_games, the stats of HIST.weeks and the schedule's game_id -> date.
function lockLoss(L){
  const P = (L && L.legPts) || {}, gid = {}, out = [];
  (SEA.sch ? SEA.sch.games : []).forEach(g => { if (g.game_id != null) gid[String(g.game_id)] = g.date; });
  Object.entries(P).forEach(([w, R]) => {
    const H = HIST.weeks && HIST.weeks[w];
    if (!H) return;
    Object.entries(R).forEach(([rid, v]) => {
      const [pts, mx, st, sg] = v;
      if (!Array.isArray(st) || !st.length || pts == null) return;
      let calc = 0, early = 0, late = 0;
      const miss = [];
      st.forEach(pid => {
        const gs = (H[pid] || []).map(g => ({d: g[0], fp: g[1]})).sort((a, b) => a.d.localeCompare(b.d));
        if (!gs.length) return;
        const ld = sg && sg[pid] ? gid[String(sg[pid])] : null, c = (ld && gs.find(g => g.d === ld)) || gs[gs.length - 1];
        const b = gs.reduce((a, g) => g.fp > a.fp ? g : a), loss = b.fp - c.fp;
        calc += c.fp;
        if (loss > 0.01) {
          const kind = b.d > c.d ? "early" : "late";
          if (kind === "early") early += loss; else late += loss;
          miss.push({pid, w: +w, kind, best: b.fp, bd: b.d, c: c.fp, cd: c.d, locked: !!(ld && gs.find(g => g.d === ld)), loss});
        }
      });
      out.push({w: +w, rid: +rid, pts, mx, early, late, zero: Math.max(0, calc - pts), miss});
    });
  });
  return out;
}

// ---------- the lock board and the opponent's locks (in "נעילות והרכב" since 30.11.2026, before that in "השבוע שלי") ----------
function lockBoardHtml(X, H){
  const {D, Wm, me, op, plan} = X, html = [];
  const all = [...me.st.filter(Boolean), ...me.bench];
  const oppAll = op ? [...op.st.filter(Boolean), ...op.bench] : [];
  const stIds = new Set(me.st.filter(Boolean).map(x => x.id)), insIds = new Set(plan.ins.map(x => x.id)), outIds = new Set(plan.outs.map(x => x.id));
  const today = Wm.today, dates = Wm.dates, T = ALR.tonight;
  const countedOn = x => x ? (x.locked ? x.lockedOn : x.lastDate) : null;
  // ---- the lock board ----
  const F = S.wkF || "st";
  const cnt2 = (list, d) => list.filter(x => x.g.some(g => g.date === d)).length;
  const ACT = x => {
    const bench = !stIds.has(x.id);
    if (bench) return insIds.has(x.id) ? ["in", "להכניס הלילה"] : x.left.length ? ["off", "ספסל"] : ["off", "סיים את השבוע"];
    if (x.locked) return ["done", `${xi("lock", 12)}נעול`];
    if (x.pending) return ["lock", "נעלתי?"];     // Sleeper counts an earlier game of his and nothing here confirms it yet
    if (outIds.has(x.id)) return ["out", "לספסל הלילה"];
    if (x.g.some(g => g.live)) return ["wait", "משחק עכשיו"];     // too late to lock an earlier game (28.12.2026)
    if (x.pass) return ["wait", x.pass === "miss" ? "פספסת" : "מחכה"];
    return {lock: ["lock", "לנעול"], wait: ["wait", "לחכות"], ahead: ["wait", "עוד לא שיחק"], final: ["off", "סיים את השבוע"], nogames: ["out", "אין משחקים"], out: ["out", "פצוע"]}[x.act] || ["off", ""];
  };
  const cell = (x, d) => {
    const g = x.g.find(y => y.date === d), td = d === today ? "td" : "";
    if (!g) return `<td class="${td}"></td>`;
    const opp = `${g.home ? "" : "@"}${g.opp}`;
    if (g.live && g.fp != null) return `<td class="${td}"><span class="up now lvs2" title="${esc(opp)} · משחק עכשיו">${tlI(g.opp)}<b class="n">${f1(g.fp)}</b></span></td>`;
    if (g.done && g.fp != null) {
      const cls = x.lockedOn === d ? "k" : (x.pending && x.pending.date === d) || (!x.locked && d !== x.lastDate && x.uncertain && x.uncertain.some(v => Math.abs(v - g.fp) < 0.05)) ? "pk" : countedOn(x) === d && !x.locked ? (stIds.has(x.id) ? "av" : "bn") : "";
      // Every scored game is selectable, including the latest when an earlier API score is pending.
      if (stIds.has(x.id) && x.played.length >= 1)
        return `<td class="${td}"><button type="button" class="sc ${cls} pick" onclick="toggleLock('${x.id}','${d}')" title="${x.lockedOn === d ? `נעול על המשחק הזה (${esc(opp)}). לחיצה מבטלת` : `${esc(opp)} · ${cls === "pk" ? "Sleeper החזיר את הציון הזה. " : ""}לחיצה: נעלתי על המשחק הזה`}">${f1(g.fp)}</button></td>`;
      return `<td class="${td}"><span class="sc ${cls}" title="${esc(opp)}">${f1(g.fp)}</span></td>`;
    }
    if (g.done) return `<td class="${td}"><span class="dim" style="font-size:12px">לא שיחק</span></td>`;
    return `<td class="${td}"><span class="up${d === today ? " now" : ""}">${tlI(g.opp)}${esc(opp)}</span></td>`;
  };
  // one row a player (v2): his days, the score in hand against the bar, what locking now is worth, what to do and the button.
  // Until 24.12.2026 it was two tables with the same nine players.
  const brow = (x, slot) => {
    const bench = !stIds.has(x.id), live = x.g.some(g => g.live);
    const bar = !x.locked && x.lastFp != null && x.thr != null ? x.thr : !x.locked ? x.thrNext : null, pts = x.locked ? x.pts : x.lastFp;
    const scale = Math.max(45, (x.V[3] ?? x.V.at(-1)) * 1.4), w = v => Math.min(v / scale, 1) * 100;
    const bul = `<div class="bul${bench ? " bn" : ""}">${pts != null ? `<i class="${x.locked || (bar != null && pts >= bar) ? "ok" : ""}" style="width:${w(pts)}%"></i>` : ""}${bar != null ? `<u style="right:${w(bar)}%"></u>` : ""}</div>`;
    const o = bench || x.locked ? null : H.diff(x), d = bench ? null : x.locked ? null : H.dec(x), [cls, txt] = ACT(x);
    const what = bench ? `<span class="wrec ${cls === "in" ? "lock" : ""}"><i></i>${txt}</span><small class="waf">${x.left.length ? `${esc(H.when(x))} · נשארו ${x.left.length}` : ""}</small>`
      : x.locked ? `<span class="wrec"><i></i>נעול${x.lockedOn ? ` על ${dLbl(x.lockedOn)}` : ""}</span>`
      : `${H.chip(d)}<small class="waf">${H.after(x)}</small>${H.miss(x)}`;
    return `<tr class="${H.cur && x.id === H.cur.id ? "wnx" : x.locked ? "wlkd" : ""}"><td><div class="pl"><span class="sl${slot === "BN" || slot === "IR" ? " BN" : ""}">${slot}</span>${hsI(x.id, 36)}<div><b>${pName(x)}</b><small>${esc(x.team)}${!bench && !x.locked && x.left.length && !live ? ` · ${esc(H.when(x))}` : ""}${x.inj ? ` · <span class="q">${esc(injTxt(x.inj))}</span>` : ""}</small></div></div></td>
      ${dates.map(q => cell(x, q)).join("")}<td class="num b${bench ? " hyp" : ""}">${nn(pts)}</td><td class="num pj${bench ? " hyp" : ""}">${nn(bar)}</td><td>${bul}</td>
      ${bench ? "" : `<td class="wgp">${o ? `<span class="n ${o.d >= 0 ? "gd" : "lo"}"${o.a != null ? ` title="הסיכוי לנצח: ${pctW(o.a)} אם מחכים, ${pctW(o.b)} אם נועלים"` : ""}>${o.d >= 0 ? "+" : "−"}${f1(Math.abs(o.d))}</span>` : `<span class="dim">·</span>`}</td>`}<td class="wdo">${what}</td>${bench ? "" : `<td class="wbt">${H.choice(x)}</td>`}</tr>`;
  };
  const rowOf = x => brow(x, SLOTS[me.st.indexOf(x)]);
  const head = bench => `<tr><th style="width:${bench ? 260 : 212}px">שחקן</th>${dates.map(d => `<th class="${d === today ? "td" : ""}">${d === today ? `היום ${WD[dObj(d).getUTCDay()]}'` : dLbl(d)}<b title="כמה משחקים: אתה · היריב">${cnt2(all, d)} · ${cnt2(oppAll, d)}</b></th>`).join("")}<th title="הניקוד שאפשר לנעול עכשיו">ביד</th><th title="מהניקוד הזה ומעלה נועלים">סף</th><th style="width:56px"></th>${bench ? "" : `<th title="כמה נקודות צפויות מרוויחים או מפסידים אם נועלים עכשיו במקום לחכות">לנעול עכשיו</th>`}<th style="width:${bench ? 170 : 150}px">מה לעשות</th>${bench ? "" : `<th style="width:96px">הבחירה</th>`}</tr>`;
  const lgd = `<div class="lgd"><span><span class="sc k">40</span>נעול</span><span><span class="sc av">21</span>נספר, אפשר לנעול</span><span><u class="bar"></u>סף</span></div>`;
  html.push(`<section class="blk s12 lboard wbd dk-only" data-dv="mine" aria-label="הפותחים שלך השבוע"><div class="bh"><h2>הפותחים שלך השבוע</h2><span class="meta">${H.sum}</span><span class="sp"></span>${lgd}</div>
    <div class="tsc"><table class="tb"><thead>${head(false)}</thead><tbody>${[...H.open, ...H.done].map(rowOf).join("")}${H.locks.length ? `<tr class="sec"><td colspan="${dates.length + 7}">נעולים · ${H.locks.length}</td></tr>${H.locks.map(rowOf).join("")}` : ""}</tbody></table></div>
    <div class="note">מתחת לסף מחכים ולא לוחצים על כלום. "לנעול עכשיו" = הניקוד שביד פחות מה שצפוי אם מחכים. נעלת על משחק קודם? לחיצה על הציון שלו מסמנת.</div></section>
  <section class="blk s12 lboard wbd dk-only" data-dv="bn" aria-label="ספסל ו-IR"><div class="bh"><h2>ספסל ו-IR</h2><span class="meta">משחק מהספסל לא נספר. הסף הוא מה שהיה אם השחקן היה בהרכב</span></div>
    <div class="tsc"><table class="tb"><thead>${head(true)}</thead><tbody>${me.bench.map(x => brow(x, "BN")).join("")}${me.ir.map(x => brow(x, "IR")).join("")}</tbody></table></div></section>`);
  // ---- the opponent's locks (06.11.2026): Sleeper's API shows his lock only once the player plays again, so a game he
  // locked is marked here by hand (toggleOppLock). Same S.locks as yours, but nothing goes to the phone ----
  if (op) {
    const oc = (x, d) => {
      const g = x.g.find(y => y.date === d), td = d === today ? "td" : "";
      if (!g) return `<td class="${td}"></td>`;
      const opp = `${g.home ? "" : "@"}${g.opp}`;
      if (g.done && g.fp != null) {
        const cls = x.lockedOn === d ? "k" : x.pending && x.pending.date === d ? "pk" : countedOn(x) === d && !x.locked ? "av" : "";
        return `<td class="${td}"><button type="button" class="sc ${cls} pick" onclick="toggleOppLock('${x.id}','${d}')" title="${x.lockedOn === d ? `נעול על המשחק הזה (${esc(opp)}). לחיצה מבטלת` : `${esc(opp)} · לחיצה: הוא נעל על המשחק הזה`}">${f1(g.fp)}</button></td>`;
      }
      if (g.done) return `<td class="${td}"><span class="dim" style="font-size:12px">לא שיחק</span></td>`;
      if (g.live) return `<td class="${td}"><span class="up now lvs2" title="${esc(opp)} · משחק עכשיו">${tlI(g.opp)}<b class="n">${f1(g.fp || 0)}</b></span></td>`;
      return `<td class="${td}"><span class="up${d === today ? " now" : ""}">${tlI(g.opp)}${esc(opp)}</span></td>`;
    };
    // his game is on (28.12.2026, Nati: no live numbers for the opponent). Not locked: this game is what counts now
    const onG = x => x.g.find(g => g.live), cnt = x => { const g = onG(x); return g && !x.locked ? g.fp || 0 : x.pts; };
    const onTxt = x => { const g = onG(x), t = tipOf(x.team, g.date), c = t && t.state === "in" ? (/half/i.test(t.detail) ? "מחצית" : t.period > 4 ? "הארכה" : `רבע ${t.period}`) : ""; return `משחק עכשיו${c ? ` · ${c}` : ""}${x.liveNow && !x.locked ? ` · צפי ${f1(x.liveNow.exp)}` : ""}`; };
    const orow = (x, slot) => `<tr><td><div class="pl"><span class="sl">${slot}</span>${hsI(x.id, 40)}<div><b>${pName(x)}</b> ${x.inj ? `<span class="q">${esc(injTxt(x.inj))}</span>` : ""}<small>${esc(x.team)}</small></div></div></td>
      ${dates.map(d => oc(x, d)).join("")}<td class="num b">${nn(cnt(x))}</td><td>${x.locked ? `<button class="act done" onclick="toggleOppLock('${x.id}','${x.lockedOn}')" title="לחיצה מבטלת את הסימון">${xi("lock", 12)}נעול</button>` : onG(x) ? `<span class="act olv">${onTxt(x)}</span>` : `<span class="act off">${x.left.length ? `נשארו ${x.left.length}` : "סיים"}</span>`}</td></tr>`;
    html.push(`<section class="blk s12 lboard wbd dk-only" data-pt="vs" data-dv="vs" aria-label="הנעילות של היריב">
      <div class="bh"><h2>הנעילות של ${esc(tName(D, op.uid))}</h2><span class="meta">${D.legs ? "הנעילות נמשכות ישר מ-Sleeper · כהה = נעול, ירוק = נספר אם השבוע נגמר עכשיו" : "Sleeper לא ענה על הנעילות. ראית שם שהוא נעל? לחיצה על הציון מסמנת"}</span></div>
      <div class="tsc"><table class="tb"><thead><tr><th style="width:250px">שחקן</th>${dates.map(d => `<th class="${d === today ? "td" : ""}">${d === today ? `היום · ${dLbl(d)}` : dLbl(d)}</th>`).join("")}<th>נספר</th><th style="width:150px">מצב</th></tr></thead>
      <tbody>${op.st.map((x, i) => x ? orow(x, SLOTS[i]) : "").join("")}</tbody></table></div></section>`);
    // the phone: a row for each of his starters, the games he played as buttons ("he locked this one")
    const oph = (x, slot) => `<div class="pbr ol"><span class="sl">${slot}</span>${hsI(x.id, 40)}<div class="tx"><b>${pName(x)}</b><small>${x.locked ? `נעול על ${dLbl(x.lockedOn)}${onG(x) ? " · משחק עכשיו" : ""}` : onG(x) ? onTxt(x).replace("משחק עכשיו · ", "") : x.left.length ? `נשארו ${x.left.length}` : x.g.length ? "סיים" : "אין משחקים"}${x.inj ? ` · ${esc(injTxt(x.inj))}` : ""}</small></div>
      <div class="val"><span class="n">${nn(cnt(x))}</span><small>${x.locked ? `${xi("lock", 11)}נעול` : onG(x) ? "עכשיו" : "נספר"}</small></div>
      ${x.played.length || onG(x) ? `<span class="olb">${x.played.map(g => `<button type="button" class="${x.lockedOn === g.date ? "k" : countedOn(x) === g.date ? "av" : ""}" onclick="toggleOppLock('${x.id}','${g.date}')" aria-label="${x.lockedOn === g.date ? "לבטל את הנעילה" : `נעל על המשחק מ-${dLbl(g.date)}`}"><small>${dLbl(g.date)}</small><span class="n">${f1(g.fp)}</span></button>`).join("")}${onG(x) ? `<span class="olv"><small>עכשיו</small><span class="n">${f1(onG(x).fp || 0)}</span></span>` : ""}</span>` : ""}</div>`;
    html.push(`<section class="blk ph-only" data-pt="vs" aria-label="הנעילות של היריב בטלפון"><div class="bh"><h2>הנעילות של ${esc(tName(D, op.uid))}</h2></div>
      <div class="prows">${op.st.map((x, i) => x ? oph(x, SLOTS[i]) : "").join("")}</div>
      <p class="note">${D.legs ? "הנעילות נמשכות ישר מ-Sleeper. כהה = המשחק שעליו הוא נעל, ירוק = מה שנספר אם השבוע נגמר עכשיו." : "Sleeper לא ענה על הנעילות. ראית שם שהוא נעל? נוגעים בציון של המשחק שעליו נעל. נגיעה נוספת מבטלת."}</p></section>`);
  }
  // the phone's board: one day at a time, the next game day first, a row for each player (design/week-phone.html, "הלוח")
  const gDays = dates.filter(d => all.some(x => x.g.some(g => g.date === d)));
  const nextD = T ? T.day : gDays.find(d => d >= today);
  const pd = SEA.wkDay && gDays.includes(SEA.wkDay) ? SEA.wkDay : nextD && gDays.includes(nextD) ? nextD : gDays[gDays.length - 1];
  const PF2 = F === "bn" ? "bn" : "st";
  const prowB = (x, slot) => {
    const g = x.g.find(y => y.date === pd), [cls, txt] = ACT(x), bench = !stIds.has(x.id);
    const lv = !x.locked && x.g.find(y => y.live);          // on the court now: what he has now, no bar and no deadline
    const bar = lv ? null : !x.locked && x.lastFp != null && x.thr != null ? x.thr : !x.locked ? x.thrNext : null;
    const tp = g && !g.done ? tipOf(x.team, pd) : null, vs = g ? `${g.home ? "מול " : "ב-"}${esc(g.opp)}` : "";
    const when = !g ? "לא משחק ביום הזה" : g.done ? (g.fp != null ? `${vs} · <span class="n">${f1(g.fp)}</span>` : `${vs} · לא שיחק`) : g.live ? `${vs} · <span class="n">${f1(g.fp || 0)}</span> עכשיו` : `${tp ? `<span class="n">${ilTime(tp.t, false)}</span> ` : ""}${vs}`;
    const right = cls === "lock" || cls === "done" ? `<button type="button" class="chip${cls === "lock" ? " now" : ""}" onclick="toggleLock('${x.id}')">${txt}</button>` : bar != null ? `<small>רף <span class="n">${f1(bar)}</span></small>` : `<small>${txt}</small>`;
    return `<div class="pbr${cls === "lock" ? " lockme" : ""}"><span class="sl${bench ? " BN" : ""}">${slot}</span>${hsI(x.id, 40)}<div class="tx"><b>${pName(x)}</b><small>${when}${x.left.length ? ` · נשארו ${x.left.length}` : " · סיים"}</small></div><div class="val"><span class="n${bench ? " hyp" : ""}">${nn(lv ? lv.fp || 0 : bench ? x.lastFp : x.pts)}</span>${right}${!bench && !lv && ["lock","wait"].includes(x.act) && x.left[0] ? "<small>עד "+esc(dueOf(x.team,x.left[0].date).txt)+"</small>" : ""}</div></div>`; };
  const chips = gDays.map(d => { const n = me.st.filter(x => x && x.g.some(g => g.date === d)).length;
    const [w, dd] = dLbl(d).split(" ");
    return `<button type="button" class="${d === pd ? "on" : ""}${d === nextD ? " nw" : ""}${d < today ? " past" : ""}" aria-label="${dLbl(d)}, ${n} משחקים" onclick="SEA.wkDay='${d}';renderWatch()"><b>${w}</b><small>${dd || ""}</small><i class="n">${n}</i></button>`; }).join("");
  html.push(`<section class="blk pboard ph-only" data-pt="board" aria-label="הלוח של השבוע בטלפון"><div class="pdays">${chips}</div>
    <div class="pbar"><div class="seg">${[["st", `מתחילים <span class="n">${me.st.filter(Boolean).length}</span>`], ["bn", `ספסל ו-IR <span class="n">${me.bench.length + me.ir.length}</span>`]].map(([k, t]) => `<button type="button" class="${PF2 === k ? "on" : ""}" onclick="S.wkF='${k}';save();renderWatch()">${t}</button>`).join("")}</div><small>${PF2 === "bn" ? "אחרון והרף<br>אם יהיה בהרכב" : "נספר עכשיו<br>והרף לנעילה"}</small></div>
    <div class="prows">${PF2 === "st" ? me.st.map((x, i) => x ? prowB(x, SLOTS[i]) : "").join("") : [...me.bench.map(x => prowB(x, "BN")), ...me.ir.map(x => prowB(x, "IR"))].join("")}</div>
    <p class="note">הרף הוא כמה צריך כדי לנעול אחרי המשחק, לפי כמה משחקים נשארו. הספרה בכל יום: כמה מהפותחים שלך משחקים.</p></section>`);
  return html;
}

// ---------- "שוק חופשי" ----------
function faSearch(el){ SEA.fa.q = el.value; SEA.fa.focus = el.selectionStart; renderFA(); }
function faNext(n){ SEA.fa.swI = ((SEA.fa.swI || 0) + 1) % n; renderFA(); }
// one NBA team's free players, or everyone who can play on the next game day, best pick-up first (Nati, 24.11.2026):
// for a night that needs a player, or a position, from a team that plays. The narrowing filters go so the whole team shows.
function faTeam(v){ Object.assign(SEA.fa, {team: v, sort: "gain", dir: -1, role: false, watch: false, q: "", more: false}); renderFA(); }
function renderFA(){
  const out = $("xFa");
  startSeasonTimer();
  if (xGate(out)) return;
  const X = seasonState(), F = SEA.fa;
  if (!X || !X.myR) { out.innerHTML = `<section class="blk s12"><p class="mut">לא מצאתי את הקבוצה שלך בליגה הזאת.</p></section>`; return; }
  const {fa} = X, watch = new Set(S.faWatch || []), html = [ptabsHtml("fa", {free: fa.list.length}), ""];
  // the numbers under a player's name on a phone: each with its label (28.12.2026: the phone had fewer columns than the computer)
  const pnum = (...c) => `<div class="pnum">${c.map(([l, v]) => `<span><small>${l}</small>${v}</span>`).join("")}</div>`;
  const avgTxt = id => { const s = seasonSum(id); return s ? `${f1(s.avg)} <em>(${s.gp})</em>` : `<span class="dim">·</span>`; };
  const avgPlain = id => { const s = seasonSum(id); return s ? `${f1(s.avg)} (${s.gp})` : "עוד לא שיחק"; };
  const minTxt = x => x.wkMin ? `${Math.round(x.wkMin)}${Math.abs(x.dMin) >= 1 ? ` <em class="${x.dMin < 0 ? "dn" : "upn"}">(${x.dMin > 0 ? "+" : "−"}${Math.round(Math.abs(x.dMin))})</em>` : ""}` : `<span class="dim">·</span>`;
  const playedMinTxt = x => { const m = x.actualMin; if (!m || m.average == null) return `<span class="dim">·</span>`;
    const tip = `ממוצע דקות בפועל ב-${m.games} המשחקים האחרונים${m.baseline != null ? `; תחזית קדם העונה ${f1(m.baseline)}` : ""}. משחקי היום אינם נכללים.${m.partial ? " חסרים משחקים משבועות קודמים." : ""} חץ: עלייה של 5 דקות ומעלה אחרי 3 משחקים; לא שינוי בדירוג`;
    const diff = m.delta != null && Math.abs(m.delta) >= 1 ? ` <em class="${m.delta < 0 ? "dn" : "upn"}">(${m.delta > 0 ? "+" : "−"}${Math.round(Math.abs(m.delta))})</em>` : "";
    return `<span title="${esc(tip)}" dir="ltr">${Math.round(m.average)}${m.partial ? "*" : ""}${diff}${m.rising ? ` <em class="upn">↑</em>` : ""}</span>`; };
  const gapTxt = v => `${v >= 0 ? "+" : "−"}${f1(Math.abs(v))}`;
  const sw = bestSwaps(X, 4);
  const main = [];

  // ---- "סטרים הלילה" (05.12.2026): who to add for one big game tonight, against the bar of the slot he takes ----
  const ST = streamTonight(X);
  if (ST) {
    const pc = v => `${Math.round(v * 100)}%`, day = ST.slate === X.Wm.today ? "הלילה" : `ב-${dLbl(ST.slate)}`;
    const slotCell = s => {
      const nm = s.x ? esc(surname(s.x.p.n)) : "ריקה";
      const st = s.open ? `<span class="n">${f1(s.bar)}</span><small>${s.x && s.x.tonight ? "רף · משחק הלילה" : "רף"}</small>` : `<span class="n">${f1(s.val)}</span><small>${s.why === "locked" ? "נעול" : s.why === "playing" ? "משחק עכשיו" : "ממתין לאישור"}</small>`;
      return `<div class="${s.open ? "op" : "cl"}">${s.x ? hsI(s.x.id, 34) : `<span class="hs0"></span>`}<b>${esc(s.slot)}</b><em>${nm}</em>${st}</div>`; };
    const strip = `<div class="sstrip" aria-label="הרף של כל משבצת">${ST.slots.map(slotCell).join("")}</div>`;
    const worth = ST.list.length && ST.list[0].gain > 0.05, top = ST.list.slice(0, F.stMore ? 25 : worth ? 6 : 4);
    const tipTxt = r => r.tip ? ilTime(r.tip, false) : "";
    const who = r => `<div class="pl">${hsI(r.c.p.id, 40)}<div><b>${nameLink(r.c.p)}</b>${r.c.inj ? ` <span class="chip amb" style="line-height:18px">${esc(injTxt(r.c.inj))}</span>` : ""}${faWhy(r.c).slice(0, 2).map(t => ` <span class="chip" style="line-height:18px">${esc(t)}</span>`).join("")}<small>${esc(r.c.team)} מול ${esc(r.opp)}${tipTxt(r) ? ` · ${tipTxt(r)}` : ""} · ${(r.c.p.pos || []).join("/")}</small></div></div>`;
    const into = r => `<b>${esc(r.slot.slot)}</b><small>${r.slot.x ? `במקום ${esc(surname(r.slot.x.p.n))}` : "משבצת ריקה"}${r.slot.bench ? ` · חלופה בספסל ${esc(surname(r.slot.bench.p.n))}` : ""}</small>`;
    const gainTxt = g => g >= 0.05 ? `<span class="gpv">+${f1(g)}</span>` : `<span class="gpv lo">${g < -0.05 ? "−" + f1(-g) : "0"}</span>`;
    const minOf = r => r.c.actualMin && r.c.actualMin.average != null ? Math.round(r.c.actualMin.average) : "·";
    const rowS = r => `<tr><td style="text-align:right">${who(r)}</td><td class="sin">${into(r)}</td><td class="num">${f1(r.slot.bar)}</td><td class="num b">${pc(r.pBeat)}</td><td class="num">${pc(r.p20)}</td><td class="num">${pc(r.p25)}</td><td class="num pj">${f1(r.mu)}</td><td class="num">${minOf(r)}</td><td class="num">${gainTxt(r.gain)}</td></tr>`;
    const prowS = r => `<div class="pfr pfx"><span class="pa">${hsI(r.c.p.id, 40)}${tlI(r.c.team)}</span><div class="tx"><b>${nameLink(r.c.p)}</b><small>${(r.c.p.pos || []).join("/")} · מול ${esc(r.opp)}${tipTxt(r) ? ` · ${tipTxt(r)}` : ""}${r.c.inj ? ` <span class="tag warn">${esc(injTxt(r.c.inj))}</span>` : ""}</small><small>ל-${esc(r.slot.slot)} ${r.slot.x ? `במקום ${esc(surname(r.slot.x.p.n))}` : "הריקה"}${r.slot.bench ? ` · חלופה ${esc(surname(r.slot.bench.p.n))}` : ""}</small></div><div class="val"><span class="n">${gapTxt(r.gain)}</span><small class="lo">רווח צפוי</small></div>
      ${pnum(["רף", f1(r.slot.bar)], ["לעבור", `<b>${pc(r.pBeat)}</b>`], ["20+", pc(r.p20)], ["25+", pc(r.p25)], ["תחזית", f1(r.mu)], ["דקות", minOf(r)])}</div>`;
    const dropTxt = !ST.drop ? ST.needsDrop ? "הסגל מלא ואין כרגע שחקן ספסל מתאים לשחרור." : "יש מקום פנוי בסגל." : `כדי להרים צריך לפנות מקום: <b>${esc(ST.drop.x.p.n)}</b> (ספסל · ערך ${f1(ST.drop.v)}${ST.drop.done ? " · נגמרו לו המשחקים השבוע" : ""})${ST.dropChoices[1] ? ` · חלופה ${esc(ST.dropChoices[1].x.p.n)} (${f1(ST.dropChoices[1].v)})` : ""}`;
    // the stream is one night, the drop is for good: say so when the one going out is worth more over the season
    const costly = ST.drop && top.length && ST.drop.v > top[0].c.val + 2;
    const warn = costly ? `<div class="ltmi"><span>${xi("alert", 15)} <b>${esc(ST.drop.x.p.n)}</b> שווה לאורך העונה <span class="n">${f1(ST.drop.v)}</span>, הסטרים הכי טוב <span class="n">${f1(top[0].c.val)}</span>. לשחרר אותו בשביל לילה אחד עולה יותר ממה שזה מוסיף, אלא אם הרווח הצפוי גדול.</span></div>` : "";
    const body = !ST.open.length ? `<p class="mut">כל המשבצות נעולות או כבר משחקות. סטרים ${esc(day)} לא יוסיף נקודות השבוע.</p>`
      : !top.length ? `<p class="mut">אין שחקן פנוי שמשחק ${esc(day)} ויכול להיכנס למשבצת פתוחה.</p>`
      : `<div class="tsc dk-only"><table class="tb lfa lst"><thead><tr><th style="text-align:right">שחקן</th><th>למשבצת</th><th title="הסטרים נספר רק אם הוא עובר את הרף: מה שהמשבצת תהיה שווה בלעדיו, כולל המשחק שהשחקן שיושב שם מפסיד הלילה">רף</th><th title="הסיכוי שהמשחק שלו הלילה עובר את הרף, כולל הסיכוי שלא ישחק">לעבור</th><th>20+</th><th>25+</th><th title="תחזית לניקוד במשחק הלילה">תחזית</th><th title="ממוצע הדקות בשלושת המשחקים האחרונים">דקות</th><th title="כמה נקודות ההרמה מוסיפה בממוצע לניקוד השבועי">רווח צפוי</th></tr></thead><tbody>${top.map(rowS).join("")}</tbody></table></div>
        <div class="plist ph-only">${top.map(prowS).join("")}</div>
        ${ST.list.length > top.length ? `<div style="text-align:center;margin-top:10px"><button class="btn" onclick="SEA.fa.stMore=true;renderFA()">עוד ${ST.list.length - top.length} שחקנים</button></div>` : ""}`;
    // folds to its header and one line (Nati, 05.12.2026); the choice is saved
    const fold = !!S.stFold, best = ST.list[0];
    const sum = fold ? `${ST.open.length} משבצות פתוחות${best && best.gain>0 ? ` · הכי טוב: ${esc(best.c.p.n)} ${gapTxt(best.gain)}` : " · אין סטרים עדיף"}` : `${ST.first ? `המשחק הראשון ב-${ilTime(ST.first, false)} · ` : ""}${best && best.gain<=0 ? "חלופת הסגל טובה יותר" : !ST.open.length ? "אין משבצת פתוחה" : "להרים לפני שהמשחק שלו מתחיל"}`;
    const verdict = ST.open.length && best ? `<p class="sver${worth ? " yes" : ""}">${xi(worth ? "check" : "x", 16)}<span>${worth ? `<b>${esc(best.c.p.n)}</b> מוסיף <span class="n">${gapTxt(best.gain)}</span> אם מרימים אותו ${best.slot.x ? `במקום ${esc(surname(best.slot.x.p.n))}` : "למשבצת הריקה"}.` : `<b>אין סטרים ששווה ${esc(day)}.</b> הכי קרוב: ${esc(best.c.p.n)}, <span class="n">${gapTxt(best.gain)}</span>. עדיף להשאיר את ההרכב.`}</span></p>` : "";
    main.push(`<section class="blk sfold${fold ? " folded" : ""}" data-pt="stream" data-dv="stream" aria-label="סטרים ${esc(day)}"><div class="bh"><h2>סטרים ${esc(day)}</h2><span class="meta">${sum}</span><span class="sp"></span><button type="button" class="ltog" onclick="S.stFold=!S.stFold;save();renderFA()" aria-expanded="${!fold}">${fold ? "לפתוח" : "לקפל"} ${xi("chev", 14)}</button></div>
      ${fold ? "" : `${verdict}${strip}${warn}${body}
      <p class="note"${ST.open.length ? "" : " hidden"}>${dropTxt} רווח צפוי כולל את חלופת הספסל הטובה ביותר והמשחק שהפותח מפסיד. הסיכויים כוללים את הסיכוי שלא ישחק. נועלים את הסטרים אם עבר את הרף.</p>`}</section>`);
  }

  // no game left tonight that a pick-up could still play: say so. Until 28.12.2026 the missing answer broke the whole screen
  else main.push(`<section class="blk" data-pt="stream" data-dv="stream" aria-label="סטרים"><div class="bh"><h2>סטרים הלילה</h2></div><p class="mut">אין הלילה עוד משחק שאפשר להרים אליו שחקן. ההחלפות והשחקנים הפנויים מתעדכנים כרגיל.</p></section>`);

  // ---- the best swap: one hero, the other swaps behind its numbers ----
  if (sw.length) {
    const i = (F.swI || 0) % sw.length, s = sw[i], c = s.c, d = s.d;
    main.push(`<section class="blk dk-only" data-dv="swap" aria-label="ההחלפה הכי טובה"><div class="bh"><h2>ההחלפה הכי טובה</h2><span class="meta">השבוע והשבוע הבא</span></div>
      <div class="lswap"><div class="lcut"><img src="${PF(c.p.id)}" alt="" onerror="this.style.visibility='hidden'">${tlI(c.team)}</div>
        <div class="linfo"><div class="lname"><b>${esc(c.p.n)}</b><span class="chip">${esc(c.team)} · ${(c.p.pos || []).join("/")}${c.p.age ? ` · גיל ${c.p.age}` : ""}</span></div>
          <div class="lstrip" style="margin-top:0"><div><small>ערך נעילה ל־3 משחקים</small><span class="n mdl">${f1(c.val)}</span></div><div><small>שלושה אחרונים</small><span class="n mdl">${f1(c.form.l3)}</span></div><div><small>בפועל</small><span class="n">${avgTxt(c.p.id)}</span></div><div><small>דקות העונה</small><span class="n">${f1(c.form.minAll)}</span></div><div><small>השבוע</small><span class="n">${c.left}<em style="font-size:14px;color:var(--tx3)">/${c.games}</em></span></div><div><small>שבוע הבא</small><span class="n">${c.next || "·"}</span></div></div>
          <div class="lout">${hsI(d.id, 52)}<div class="tx"><small>יוצא</small><b>${esc(d.p.n)}</b><small>${esc(d.team)} · ערך ${f1(adjL(d.p))} · בפועל ${avgPlain(d.id)}</small></div><div class="lgain"><span class="n">+${f1(s.g)}</span><small>בשבועיים · פער בערך <span class="n" style="display:inline;font-size:13px;color:var(--tx2);font-weight:700">${gapTxt(c.val - adjL(d.p))}</span><br>השבוע ${gapTxt(s.thisWeek)} · הבא ${gapTxt(s.nextWeek)}</small></div></div>
          <div class="lacts"><button class="btn w" onclick="openCard('${c.p.id}')">כרטיס שחקן</button></div></div></div></section>`);
    // every swap that pays, one line each: a press shows it above (v2)
    main.push(`<section class="blk" data-pt="swap" data-dv="swap" aria-label="כל ההחלפות ששוות"><div class="bh"><h2>כל ההחלפות ששוות</h2><span class="meta">לחיצה מציגה את הפרטים למעלה</span></div>
      <div class="swl"><div class="swr head"><span>נכנס</span><span></span><span>יוצא</span><span>השבוע</span><span>הבא</span><span>בשבועיים</span></div>${sw.map((q, k) => `<button type="button" class="swr${k === i ? " on" : ""}" aria-pressed="${k === i}" onclick="SEA.fa.swI=${k};renderFA()"><span class="wnm">${hsI(q.c.p.id, 32)}<b>${esc(q.c.p.n)}</b></span>${xi("chev", 15)}<span class="wnm out">${hsI(q.d.id, 32)}<b>${esc(q.d.p.n)}</b></span><span class="n" data-l="השבוע">${gapTxt(q.thisWeek)}</span><span class="n" data-l="הבא">${gapTxt(q.nextWeek)}</span><span class="n t" data-l="בשבועיים">${gapTxt(q.g)}</span></button>`).join("")}</div>
      <div class="note">רק החלפות שמוסיפות לפחות נקודה להרכב בשבועיים, אחרי עלות השחרור. מה שלא ברשימה לא שווה את המהלך כרגע.</div></section>`);
    // the phone: a framed photo, the gain, six numbers in two rows, who goes out, and the two buttons (design/fa-phone.html)
    main.push(`<section class="blk pswap ph-only" data-pt="swap" aria-label="ההחלפה הכי טובה בטלפון"><div class="bh"><h2>ההחלפה הכי טובה</h2><span class="meta">השבוע והשבוע הבא</span></div>
      <div class="pswt"><span class="pf"><img src="${PF(c.p.id)}" alt="" onerror="this.style.visibility='hidden'">${tlI(c.team)}</span>
        <div class="pswn"><b>${nameLink(c.p)}</b><small>${esc(c.team)} · ${(c.p.pos || []).join("/")}${c.p.age ? ` · גיל ${c.p.age}` : ""}</small></div>
        <div class="pgain"><span class="n">+${f1(s.g)}</span><small>בשבועיים<br>פער בערך <span class="n">${gapTxt(c.val - adjL(d.p))}</span><br>השבוע ${gapTxt(s.thisWeek)} · הבא ${gapTxt(s.nextWeek)}</small></div></div>
      <div class="pg6"><div><small>ערך נעילה ל־3 משחקים</small><span class="n mdl">${f1(c.val)}</span></div><div><small>שלושה אחרונים</small><span class="n">${f1(c.form.l3)}</span></div><div><small>בפועל</small><span class="n">${avgTxt(c.p.id)}</span></div><div><small>דקות העונה</small><span class="n">${f1(c.form.minAll)}</span></div><div><small>השבוע</small><span class="n">${c.left}/${c.games}</span></div><div><small>שבוע הבא</small><span class="n">${c.next || "·"}</span></div></div>
      <div class="pout"><span class="k">יוצא</span>${hsI(d.id, 34)}<div class="tx"><b>${esc(d.p.n)}</b><small>${esc(d.team)} · ערך ${f1(adjL(d.p))} · בפועל ${avgPlain(d.id)}</small></div></div>
      <div class="pacts"><button type="button" class="btn pri" onclick="openCard('${c.p.id}')">כרטיס שחקן</button></div></section>`);
  } else main.push(`<section class="blk" data-pt="swap" data-dv="swap"><div class="bh"><h2>אין הרמה ששווה עכשיו</h2></div><p class="mut">${X.D.txOk === false ? "נתוני הווייבר חסרים. ההחלפות יחושבו אחרי רענון מוצלח." : "אין החלפה שמוסיפה לפחות נקודה צפויה להרכב על פני השבוע הנוכחי והבא."}</p></section>`);

  // ---- the table: the headers sort it ----
  const q = (F.q || "").trim().toLowerCase();
  const posOk = x => F.pos === "ALL" || (x.p.pos || []).some(p => (ELIG[F.pos] || [F.pos]).includes(p));
  // ---- the team filter: the teams of the next game day first, by tip-off; "@night" = whoever can play that day if picked up now ----
  const Wm = X.Wm;
  const gday = Wm.dates.find(d => d >= Wm.today && Object.values(Wm.byTeam).some(a => a.some(g => g.date === d && !g.done)));
  const gdayTxt = !gday ? "" : gday === Wm.today ? "הלילה" : `ב-${dLbl(gday)}`;
  const gOf = t => gday ? (Wm.byTeam[t] || []).find(g => g.date === gday && !g.done) : null;
  const tipT = t => { const tp = gday && tipOf(t, gday); return tp && tp.t ? tp.t : 0; };
  // RLM (‏) after each Latin name or time keeps "מול HOU · 03:30 · 12 פנויים" in reading order inside the native select
  const RLM = "‏";
  const gameTxt = t => { const g = gOf(t); return g ? `מול ${g.opp}${RLM}${g.live ? " · משחקת עכשיו" : tipT(t) ? ` · ${ilTime(tipT(t), false)}${RLM}` : ""}` : ""; };
  // nFree: every free player of the team (keeps it in the list); nOk: the ones "בלי פצועים" lets through, the count in its option
  const nFree = {}, nOk = {};
  fa.list.forEach(x => { if (!x.team || x.team === "FA") return; nFree[x.team] = (nFree[x.team] || 0) + 1; if (!F.healthy || !isOut(x.inj)) nOk[x.team] = (nOk[x.team] || 0) + 1; });
  const teams = Object.keys(nFree).sort();
  const playing = teams.filter(gOf).sort((a, b) => (tipT(a) - tipT(b)) || a.localeCompare(b)), resting = teams.filter(t => !gOf(t));
  if (F.team && (F.team === "@night" ? !playing.length : !nFree[F.team])) F.team = "";
  const tmOk = x => !F.team || (F.team === "@night" ? x.dates.includes(gday) : x.team === F.team);
  const list = fa.list.filter(x => tmOk(x) && posOk(x) && (!F.role || x.role) && (!F.healthy || !isOut(x.inj)) && (!F.watch || watch.has(x.p.id)) && (!q || x.p.n.toLowerCase().includes(q)));
  const actual = x => { const s = seasonSum(x.p.id); return s ? s.avg : -1; };
  // the average of the last n games, -1 for one who hasn't played: sorts him last
  const lastN = (id, n) => { const s = seasonSum(id); return s && s.last.length ? mean(s.last.slice(-n)) : -1; };
  const SORTS = [["val", "ערך", x => x.val], ["gain", fa.worst ? `פער מ-${surname(fa.worst.p.n)}` : "פער", x => x.gain], ["avg", "בפועל", actual], ["fpg", "תחזית", x => x.fc], ["left", "השבוע", x => x.left * 100 + x.val], ["min", "דקות תחזית", x => x.dMin], ["actualMin", "דקות בפועל", x => x.actualMin.partial ? -999 : (x.actualMin.delta ?? -999)], ["trend", "מוסיפים", x => x.trend], ["l1", "אחרון", x => lastN(x.p.id, 1)], ["l2", "שני האחרונים", x => lastN(x.p.id, 2)]];
  const so = SORTS.find(s => s[0] === F.sort) || SORTS[1];
  // value and gap rank only players with games behind them (form.ok): one who hasn't played has no number of his own yet
  list.sort((a, b) => ((so[0] === "val" || so[0] === "gain") && b.form.ok - a.form.ok) || (F.dir || -1) * (so[2](a) - so[2](b)));
  // one team: all of its free players at once
  const total = list.length, shown = list.slice(0, F.more || (F.team && F.team !== "@night") ? 999 : 12);
  const opt = (v, t) => `<option value="${esc(v)}"${(F.team || "") === v ? " selected" : ""}>${esc(t)}</option>`;
  const teamSel = `<label class="ltm${F.team ? " on" : ""}"><select onchange="faTeam(this.value)" aria-label="סינון לפי קבוצה">${opt("", "כל הקבוצות")}`
    + (playing.length ? `${opt("@night", `כל מי שמשחק ${gdayTxt} (${playing.length} קבוצות)`)}<optgroup label="משחקות ${esc(gdayTxt)}">${playing.map(t => opt(t, `${t}${RLM} · ${gameTxt(t)} · ${nOk[t] || 0} פנויים`)).join("")}</optgroup>` : "")
    + `<optgroup label="${playing.length ? `לא משחקות ${esc(gdayTxt)}` : "קבוצות"}">${resting.map(t => opt(t, `${t}${RLM} · ${nOk[t] || 0} פנויים`)).join("")}</optgroup></select></label>`;
  const sortTxt = so[0] === "gain" || so[0] === "val" ? "מהעדיף להרמה" : `ממוין לפי ${so[1]}`;
  const tmInfo = !F.team ? "" : F.team === "@night"
    ? `<b>כל מי שמשחק ${esc(gdayTxt)}</b> ויכול לשחק אם מרימים אותו עכשיו · <span class="n">${total}</span> שחקנים · ${esc(sortTxt)}`
    : (() => { const t = F.team, nx = (Wm.byTeam[t] || []).find(g => !g.done);
        const when = gOf(t) ? `${gdayTxt} ${gameTxt(t)}` : nx ? `המשחק הבא ${dLbl(nx.date)} מול ${nx.opp}${RLM}` :"אין לה עוד משחקים השבוע";
        return `${tlI(t)}<b>${esc(t)}</b> · ${esc(when)} · <span class="n">${total}</span> פנויים · ${esc(sortTxt)}`; })();
  const lastTwo = id => { const s = seasonSum(id); return s && s.last.length > 1 ? `<span class="lg2" title="ממוצע ${f1(mean(s.last.slice(-2)))}">${s.last.slice(-2).map(v => `<span>${f1(v)}</span>`).join("")}</span>` : `<span class="dim">·</span>`; };
  const lastOne = id => { const s = seasonSum(id); return s && s.last.length ? `<b>${f1(s.last[s.last.length - 1])}</b>` : `<span class="dim" style="font-size:12px">עוד לא שיחק</span>`; };
  const retChip = x => { const e = x.inj && espnInjOf(x.p.id); return e && e.ret ? ` <span class="chip" style="line-height:18px">${xi("clock", 12)} ${esc(retTxt(e.ret).replace("חזרה משוערת ", "חוזר "))}</span>` : ""; };
  const star = x => `<button class="star${watch.has(x.p.id) ? " on" : ""}" onclick="toggleWatch('${x.p.id}')" aria-label="מעקב" title="${watch.has(x.p.id) ? "להוריד ממעקב" : "למעקב"}">${xi("star", 15)}</button>`;
  const pcell = x => `<div class="pl">${hsI(x.p.id, 40)}<div><b>${nameLink(x.p)}</b>${x.inj ? ` <span class="chip ${isOut(x.inj) ? "red" : "amb"}" style="line-height:18px">${esc(injTxt(x.inj))}</span>${retChip(x)}` : ""}${x.waiverUntil ? ` <span class="chip" style="line-height:18px">waivers</span>` : ""}${faWhy(x).slice(0, 2).map(t => ` <span class="chip" style="line-height:18px">${esc(t)}</span>`).join("")}<small>${esc(x.team)} · ${(x.p.pos || []).join("/")}${x.p.age ? ` · גיל ${x.p.age}` : ""}${x.trend ? ` · ${x.trend.toLocaleString("en-US")} מוסיפים` : ""}</small></div></div>`;
  const gapCell = x => x.gain > 0 ? `<span class="gpv">+${f1(x.gain)}</span>` : `<span class="gpv lo">${gapTxt(x.gain)}</span>`;
  const row = x => `<tr class="${watch.has(x.p.id) ? "hl" : ""}"><td>${star(x)}</td><td style="text-align:right">${pcell(x)}</td>
    <td class="num b">${f1(x.val)}</td><td class="num">${gapCell(x)}</td><td class="num">${avgTxt(x.p.id)}</td><td class="num">${lastOne(x.p.id)}</td><td>${lastTwo(x.p.id)}</td><td class="num pj">${f1(x.fc)}</td>
    <td class="num">${x.left}<span class="dim">/${x.games}</span></td><td class="num">${x.next || "·"}</td><td class="num">${minTxt(x)}</td><td class="num">${playedMinTxt(x)}</td></tr>`;
  const th = (k, t, title) => `<th class="srt"${so[0] === k ? ` data-dir="${(F.dir || -1) < 0 ? "desc" : "asc"}"` : ""} onclick="sortFA('${k}')"${title ? ` title="${esc(title)}"` : ""}>${esc(t)}</th>`;
  const V = F.view || "t";
  // the phone's list: a row for each player, the value and the gap at its end; the other columns are in the player's card
  const prowF = x => { const ss = seasonSum(x.p.id), tag = x.inj ? `<span class="tag ${isOut(x.inj) ? "out" : "warn"}">${esc(injTxt(x.inj))}${(() => { const e = espnInjOf(x.p.id); return e && e.ret ? ` · ${esc(retTxt(e.ret).replace("חזרה משוערת ", "חוזר "))}` : ""; })()}</span>` : x.waiverUntil ? `<span class="tag">waivers</span>` : faWhy(x).slice(0, 1).map(t => `<span class="tag up">${esc(t)}</span>`).join("");
    const why = x.inj || x.waiverUntil ? faWhy(x).slice(0, 1) : faWhy(x).slice(1, 2), l2 = ss && ss.last.length ? ss.last.slice(-2).map(f1).join(" · ") : "·";
    return `<div class="pfr pfx${watch.has(x.p.id) ? " hl" : ""}">${star(x)}<span class="pa">${hsI(x.p.id, 40)}${tlI(x.team)}</span><div class="tx"><b>${nameLink(x.p)}</b><small>${esc(x.team)} · ${(x.p.pos || []).join("/")}${x.p.age ? ` · גיל ${x.p.age}` : ""}${x.trend ? ` · ${x.trend.toLocaleString("en-US")} מוסיפים` : ""}</small>${tag || why.length ? `<small class="tgs">${tag}${why.map(t => `<span class="tag up">${esc(t)}</span>`).join("")}</small>` : ""}</div><div class="val"><span class="n">${f1(x.val)}</span><small>פער <span class="n ${x.gain > 0 ? "" : "lo"}">${gapTxt(x.gain)}</span></small></div>
      ${pnum(["בפועל", ss ? f1(ss.avg) : "·"], ["2 אחרונים", `<bdi>${l2}</bdi>`], ["תחזית", f1(x.fc)], ["שבוע · הבא", `<bdi>${x.left}/${x.games} · ${x.next || 0}</bdi>`], ["דק׳ תחזית", minTxt(x)], ["דק׳ בפועל", playedMinTxt(x)])}</div>`; };
  const cardV = x => `<article class="lcard"><div class="hdr">${pcell(x)}${star(x)}</div><div class="r2"><span class="n">${f1(x.val)}</span><small>ערך · ${gapCell(x)} מול ${esc(fa.worst ? surname(fa.worst.p.n) : "החלש")}</small></div><div class="r3"><span>תחזית<b>${f1(x.fc)}</b></span><span>בפועל<b>${seasonSum(x.p.id) ? f1(seasonSum(x.p.id).avg) : "·"}</b></span><span>השבוע<b>${x.left}/${x.games}</b></span><span>דקות<b>${x.wkMin ? Math.round(x.wkMin) : "·"}</b></span></div></article>`;
  main.push(`<section class="blk" data-pt="free" data-dv="free" aria-label="שחקנים פנויים" style="padding-bottom:10px"><div class="bh"><h2>שחקנים פנויים</h2><span class="meta"><span class="n">${total}</span>${V === "t" ? `<span class="dk-only"> · לחיצה על כותרת ממיינת</span>` : ""}</span><span class="sp"></span><div class="seg dk-only"><button class="${V === "t" ? "on" : ""}" onclick="SEA.fa.view='t';renderFA()">טבלה</button><button class="${V === "c" ? "on" : ""}" onclick="SEA.fa.view='c';renderFA()">כרטיסים</button></div></div>
    <div class="ltools"><label class="lsrch">${xi("search", 15)}<input id="faQ" value="${esc(F.q || "")}" placeholder="חיפוש שחקן" oninput="faSearch(this)" aria-label="חיפוש שחקן"></label>
      ${teamSel}
      <label class="ltm ph-only"><select onchange="SEA.fa.sort=this.value;SEA.fa.dir=-1;renderFA()" aria-label="מיון">${SORTS.map(([k, t]) => `<option value="${k}"${so[0] === k ? " selected" : ""}>מיון: ${esc(t)}</option>`).join("")}</select></label>
      <div class="seg psn">${["ALL", "G", "F", "SF", "PF", "C"].map(k => `<button class="${F.pos === k ? "on" : ""}" onclick="SEA.fa.pos='${k}';renderFA()">${k === "ALL" ? "הכל" : k}</button>`).join("")}</div>
      <button class="ltog${F.role ? " on" : ""}" onclick="SEA.fa.role=!SEA.fa.role;renderFA()">שינוי תפקיד</button>
      <button class="ltog${F.healthy ? " on" : ""}" onclick="SEA.fa.healthy=!SEA.fa.healthy;renderFA()">בלי פצועים</button>
      <button class="ltog${F.watch ? " on" : ""}" onclick="SEA.fa.watch=!SEA.fa.watch;renderFA()">${xi("star", 14)}רק במעקב (${watch.size})</button>
      <button class="ltog dk-only${so[0] === "trend" ? " on" : ""}" onclick="sortFA('trend')">הכי מוסיפים</button>
      <button class="ltog dk-only${so[0] === "l2" ? " on" : ""}" onclick="SEA.fa.sort='l2';SEA.fa.dir=-1;renderFA()" title="ממוצע שני המשחקים האחרונים">חמים עכשיו</button></div>
    ${tmInfo ? `<div class="ltmi"><span>${tmInfo}</span><button type="button" class="ltog" onclick="faTeam('')">${xi("x", 13)}כל הקבוצות</button></div>` : ""}
    <div class="plist ph-only">${shown.map(prowF).join("") || `<p class="mut">אין שחקנים שמתאימים לסינון</p>`}</div>
    ${V === "t" ? `<div class="tsc dk-only"><table class="tb lfa"><thead><tr><th style="width:26px"></th><th style="text-align:right">שחקן</th>${th("val", "ערך")}${th("gain", "פער", SORTS[1][1])}${th("avg", "בפועל")}${th("l1", "אחרון", "הניקוד במשחק האחרון")}${th("l2", "שני האחרונים", "ממיין לפי הממוצע של שני המשחקים האחרונים")}${th("fpg", "תחזית")}${th("left", "השבוע")}<th>הבא</th>${th("min", "דקות תחזית", "תחזית שבועית מול תחזית קדם העונה")}${th("actualMin", "דקות בפועל", "ממוצע עד שלושת המשחקים האחרונים. חץ מסמן עלייה של 5 דקות אחרי 3 משחקים")}</tr></thead>
      <tbody>${shown.map(row).join("") || `<tr><td colspan="12" class="dim" style="height:44px;text-align:center">אין שחקנים שמתאימים לסינון</td></tr>`}</tbody></table></div>`
      : `<div class="lcards dk-only">${shown.map(cardV).join("") || `<p class="mut">אין שחקנים שמתאימים לסינון</p>`}</div>`}
    ${total > shown.length ? `<div style="text-align:center;margin-top:10px"><button class="btn" onclick="SEA.fa.more=true;renderFA()">עוד ${total - shown.length} שחקנים</button></div>` : ""}
    <p class="note">ערך מחושב לשלוש הזדמנויות נעילה לפי תחזית הניקוד והסיכוי לשחק. בהמלצת החלפה נבדקים המשחקים הזמינים, העמדות, הספסל ועלות שחרור שחקן. פער = מול השחקן בעל הערך הנמוך אצלך. דקות בפועל: ממוצע עד שלושת המשחקים האחרונים. ↑ = עלייה של 5 דקות ומעלה אחרי 3 משחקים. * = נתוני עבר חסרים.</p></section>`);
  html.push(`<div class="lstack" data-pt="stream swap free">${main.join("")}</div>`);

  // ---- my roster, weakest first, and what Sleeper adds: stay beside the table while it scrolls ----
  // the injury blocks (back from injury, openings) moved to "שחקנים ופציעות" (25.11.2026)
  const weak = fa.mineAll.filter(x => !x.p.stub).sort((a,b)=>adjL(a.p)-adjL(b.p)).slice(0,6);
  const streamIds=new Set(streamDropChoices(X.me).map(r=>r.x.id));
  const bestFree = fa.list.filter(x => !isOut(x.inj) && x.form.ok).reduce((a, x) => (!a || x.val > a.val ? x : a), null);
  const vals = [...weak.map(x => adjL(x.p)), bestFree ? bestFree.val : 0], lo = Math.min(...vals) * 0.8, hi = Math.max(...vals) * 1.05, pos = v => (v - lo) / (hi - lo || 1) * 100;
  const tr = (X.D.trend || []).filter(t => !fa.rostered.has(t.player_id)).slice(0, 5), mxt = Math.max(1, ...tr.map(t => t.count));
  DV1.fa = !(ST && ST.open.length) && sw.length ? "swap" : null;
  html[1] = dvHtml("fa", {swap: sw.length || ""}, [], `<span>הכי חלש אצלך <b>${fa.worst ? esc(surname(fa.worst.p.n)) : "·"}</b></span><span>הכי טוב שפנוי <b>${bestFree ? esc(surname(bestFree.p.n)) : "·"}</b></span>`);
  html.push(`<div class="pinf ph-only" data-pt="swap free"><span>הכי חלש אצלך <b>${fa.worst ? `${esc(surname(fa.worst.p.n))} ${f1(adjL(fa.worst.p))}` : "·"}</b></span><span>הכי טוב שפנוי <b>${bestFree ? `${esc(surname(bestFree.p.n))} ${f1(bestFree.val)}` : "·"}</b></span></div>`);
  html.push(`<aside class="lside s3" data-dv="stream swap"><div class="lsst"><section class="blk" data-pt="mine" data-dv="stream" aria-label="הסגל שלי"><div class="bh"><h2>הסגל שלי</h2><span class="meta">מהחלש לחזק</span></div>
    <div class="lls">${weak.map(x => { const v = adjL(x.p); return `<div class="lli lwk">${hsI(x.id, 40)}<div><b title="${streamIds.has(x.id) ? "מועמד לשחרור אם מרימים סטרים" : ""}">${esc(surname(x.p.n))}${streamIds.has(x.id) ? ` <i class="cnd">לשחרור</i>` : ""}</b><span class="ltr"><i style="width:${pos(v).toFixed(1)}%;${bestFree && v >= bestFree.val ? "background:var(--tx3)" : ""}"></i>${bestFree ? `<u style="right:${pos(bestFree.val).toFixed(1)}%"></u>` : ""}</span></div><span class="n">${f1(v)}</span></div>`; }).join("")}</div>
    ${bestFree ? `<div class="note">הקו הסגול: <span class="n" style="font-weight:700">${f1(bestFree.val)}</span>, ${esc(bestFree.p.n)}, הכי טוב שפנוי. מי שהפס שלו לא מגיע לקו שווה בדיקה.</div>` : ""}</section>
    <section class="blk ltrend" data-pt="swap" data-dv="swap" aria-label="מה מוסיפים ב-Sleeper"><div class="bh"><h2>מה מוסיפים ב-Sleeper</h2><span class="meta">24 שעות · רק פנויים</span></div>
      <div class="lls">${tr.map(t => { const p = pOf(t.player_id); return `<div class="lli" style="min-height:56px">${hsI(t.player_id, 40)}<div><b>${p.stub ? esc(p.n) : nameLink(p)}</b><small>${esc(teamOf(t.player_id))}</small><span class="ltrb"><i style="width:${(t.count / mxt * 100).toFixed(0)}%"></i></span></div><span class="n">${t.count.toLocaleString("en-US")}</span></div>`; }).join("") || `<p class="mut">אין נתונים מ-Sleeper כרגע.</p>`}</div></section></div></aside>`);
  out.innerHTML = html.join("");
  applyPT(out, "fa");
  if (F.focus != null) { const el = $("faQ"); if (el) { el.focus(); el.setSelectionRange(F.focus, F.focus); } F.focus = null; }
}

// ---------- "הליגה שלנו" ----------
function lgPick(rid){ S.lgSel = rid; save(); renderLive(); }
// on a phone a team's roster is a sheet from the bottom: a row in the table opens it, the ✕ or the dimmed page closes it
function lgSheet(rid){ if (rid) { S.lgSel = rid; save(); } LIVE.sheet = !!rid; renderLive(); }
// a matchup card opens that matchup slot by slot under the cards (Nati, 24.10.2026); a second click closes it
function muPick(mid){ LIVE.muSel = LIVE.muSel === mid ? null : mid; renderLive(); }
function renderLive(){
  const out = $("xLive");
  clearInterval(LIVE.timer);
  LIVE.timer = setInterval(() => { if (S.tab === "live" && !document.hidden) fetchLive(); }, 60000);
  if (!LIVE.data) {
    out.innerHTML = LIVE.err ? `<section class="blk s12"><div class="bh"><h2>לא הצלחתי למשוך את הליגה מ-Sleeper</h2></div><p class="mut">${esc(LIVE.err)}</p><button class="btn" onclick="fetchLive()">רענון</button></section>`
      : `<section class="blk s12"><p class="mut">טוען את הליגה מ-Sleeper</p></section>`;
    fetchLive(); return;
  }
  if (!SEA.d) maybeFetchSeason();
  const L = LIVE.data, lg = L.lg, Mo = liveModel(L), html = [ptabsHtml("live"), dvHtml("live")];
  const X = SEA.d && SEA.sch ? seasonState() : null, TW = {};
  if (X && X.D.week === L.week) X.D.rosters.forEach(r => { TW[r.roster_id] = teamWeek(X.D, X.Wm, r); });
  const D = {users: L.users, rosters: L.rosters};
  const col = uid => mgrCol(D, uid), av = (uid, s) => uAvI(D, uid, s), nm = uid => esc(tName(D, uid));
  const userOf = uid => (L.users.find(u => u.user_id === uid) || {}).display_name || "";
  const reg = L.reg, tdl = lg.settings.trade_deadline, pws = lg.settings.playoff_week_start, ptm = lg.settings.playoff_teams, wk = Math.max(1, L.week);
  const odds = playoffOdds(L, Mo, TW);
  const myRid = (Mo.teams.find(t => t.uid === MY_USER_ID) || {}).rid;
  const rankOfRid = rid => (Mo.teams.find(t => t.rid === rid) || {}).rank || "";

  // ---- the season on one line ----
  const pct = w => Math.min(100, Math.max(0, w / reg * 100));
  html.push(`<div class="lssn" data-pt="mu" data-dv="mv" aria-label="העונה"><span><b>שבוע ${Math.min(wk, reg)}</b> מתוך ${reg} בעונה הסדירה</span><span class="ax"><i style="width:${pct(Mo.regDone + 0.5).toFixed(1)}%"></i><u style="right:${pct(tdl).toFixed(1)}%"></u></span>
    <span>דדליין טריידים: <b>שבוע ${tdl}</b>${wk <= tdl ? `, עוד ${tdl - wk + 1} שבועות` : ", עבר"}</span><span>פלייאוף: <b>שבוע ${pws}</b>${wk < pws ? `, עוד ${pws - wk} שבועות` : ", עכשיו"} · ${ptm} מתוך ${L.rosters.length} עולות</span></div>`);

  // ---- this week's three matchups: before the games the chance is the big number, after them the score ----
  const ms = L.matchups[wk - 1] || [], pairs = {};
  ms.forEach(m => (pairs[m.matchup_id] = pairs[m.matchup_id] || []).push(m));
  const ordered = Object.values(pairs).filter(p => p.length === 2).sort((a, b) => b.some(m => m.roster_id === myRid) - a.some(m => m.roster_id === myRid));
  const muCards = ordered.map(([a, b]) => {
    const ta = TW[a.roster_id], tb = TW[b.roster_id], ua = Mo.byRid[a.roster_id].uid, ub = Mo.byRid[b.roster_id].uid;
    // yours on top, so the bar reads from your side
    const swap = b.roster_id === myRid;
    const A = swap ? b : a, B = swap ? a : b, TA = swap ? tb : ta, TB = swap ? ta : tb, UA = swap ? ub : ua, UB = swap ? ua : ub;
    const pa = TA && TB ? winP(TA, TB) : null, mine = A.roster_id === myRid;
    const live = TA && TB && [...TA.st, ...TB.st].some(x => x && x.g.some(g => g.live));
    const on2 = (A.points || 0) + (B.points || 0) > 0;
    // the score from the resolved locks (teamWeek's prov), the opponent's marks included; Sleeper's points without the week's model
    const sc = m => { const T = TW[m.roster_id]; return T ? T.cur : m.points || 0; };
    const row = (m, T, uid, p, oth) => { const big = on2 ? f1(sc(m)) : p != null ? `${Math.round(p * 100)}%` : "·", lose = on2 ? sc(m) < sc(oth) : p != null && p < 0.5;
      return `<div class="lms${lose ? " lo" : ""}">${av(uid, 52)}<div><b>${nm(uid)}</b><small>${recOfRid(m.roster_id)} · מקום ${rankOfRid(m.roster_id)}${on2 && p != null ? ` · ${Math.round(p * 100)}%` : ""}</small></div><span class="n pc">${big}</span></div>`; };
    const pair = fa => TA && TB ? `${fa(TA)} : ${fa(TB)}` : "·";
    const on = LIVE.muSel === a.matchup_id;
    return `<section class="blk lmc${mine ? " mine" : ""}${on ? " sel" : ""}" data-pt="mu" data-dv="mu" aria-label="${nm(UA)} מול ${nm(UB)}" role="button" tabindex="0" aria-expanded="${on}" title="${on ? "לסגור את המאץ'" : "לראות את המאץ' שחקן מול שחקן"}" onclick="muPick(${a.matchup_id})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();muPick(${a.matchup_id})}">
      <div class="bh"><h2>${mine ? "המאץ' שלך" : "מאץ'"}</h2><span class="sp"></span>${live ? `<span class="chip live"><i></i>חי</span>` : on2 ? "" : `<span class="chip">עוד לא התחיל</span>`}</div>
      ${row(A, TA, UA, pa, B)}${row(B, TB, UB, pa == null ? null : 1 - pa, A)}
      <div class="pb"><i style="width:${((pa == null ? 0.5 : pa) * 100).toFixed(1)}%"></i></div>
      <div class="lmf"><span>צפי <span class="n mdl">${TA && TB ? `${f1(TA.exp)} : ${f1(TB.exp)}` : "·"}</span></span><span>נשארו <span class="n">${pair(T => T.nLeft)}</span></span><span>היום <span class="n">${pair(T => T.nToday)}</span></span><span>נעולים <span class="n">${pair(T => T.nLocked)}</span></span><span class="go">${on ? "סגירה" : "פרטים"}</span></div></section>`;
  });
  html.push(muCards.join("") || `<section class="blk s12" data-pt="mu"><p class="mut">אין מאצ'אפים לשבוע ${wk} עדיין.</p></section>`);

  // ---- the open matchup, slot by slot: the right team's player, the slot, the left team's player ----
  const opened = ordered.find(([a]) => a.matchup_id === LIVE.muSel);
  // another team's player: there is no way to know what he locked (Sleeper shows the counted score, not the lock), so a
  // number is solid only for a player who is locked or done; otherwise it is what counts now, muted (Nati, 25.10.2026)
  const solid = x => x.locked || (!x.left.length && !x.g.some(g => g.live));
  const nCls = x => solid(x) ? "" : " pv";
  const pend = x => x.pending ? `<span class="left pk" title="Sleeper מראה את המשחק מ-${dLbl(x.pending.date)}. אין אישור שזו נעילה, ולכן נספר המשחק האחרון">Sleeper: ${f1(x.pending.fp)}?</span>` : "";
  if (opened) {
    const [a, b] = opened, ta = TW[a.roster_id], tb = TW[b.roster_id], ua = Mo.byRid[a.roster_id].uid, ub = Mo.byRid[b.roster_id].uid;
    // another team's player (06.11.2026): each game he played is a button, "he locked this one" (toggleOppLock)
    const myIds = new Set([...(TW[myRid] || {st: []}).st, ...((TW[myRid] || {}).bench || [])].filter(Boolean).map(x => x.id));
    const lockBtns = x => (X && X.D.legs) || myIds.has(x.id) || !x.played.length || !x.left.length ? "" : `<span class="olk" style="display:inline-flex;gap:4px;margin-inline-start:8px;vertical-align:middle">${x.played.map(g => `<button type="button" class="sc pick${x.lockedOn === g.date ? " k" : ""}" onclick="event.stopPropagation();toggleOppLock('${x.id}','${g.date}')" title="${x.lockedOn === g.date ? "לחיצה מבטלת את הנעילה" : `נעל על המשחק מ-${dLbl(g.date)}`}">${f1(g.fp)}</button>`).join("")}</span>`;
    const state = x => x.locked ? `<span class="act done"${myIds.has(x.id) ? "" : ` role="button" style="cursor:pointer" title="לחיצה מבטלת" onclick="toggleOppLock('${x.id}','${x.lockedOn}')"`}>${xi("lock", 12)}נעול</span>`
      : x.g.some(g => g.live) ? `<span class="chip live"><i></i>משחק עכשיו</span>`
      : `<span class="left">${x.left.length ? (x.left.length === 1 ? "משחק אחד נשאר" : `${x.left.length} משחקים נשארו`) : x.g.length ? "סיים" : "אין משחקים"}</span>${pend(x)}${lockBtns(x)}`;
    const who = x => `<div class="pl">${hsI(x.id, 40)}<div><b>${pName(x)}</b><small>${esc(x.team)}${x.inj ? ` · ${esc(injTxt(x.inj))}` : ""}</small></div></div>`;
    const empty = `<td colspan="3" class="dim" style="text-align:center">משבצת ריקה</td>`;
    const rowsH = ta && tb ? SLOTS.map((sl, i) => { const x = ta.st[i], y = tb.st[i];
      return `<tr>${x ? `<td style="text-align:right">${who(x)}</td><td class="num b${nCls(x)}">${nn(x.pts)}</td><td>${state(x)}</td>` : empty}
        <td class="slc"><span class="sl">${sl}</span></td>
        ${y ? `<td>${state(y)}</td><td class="num b${nCls(y)}">${nn(y.pts)}</td><td class="lf">${who(y)}</td>` : empty}</tr>`; }).join("")
      + `<tr class="sec"><td colspan="3">ספסל · ${ta.bench.map(x => esc(lastName(x.p.n))).join(", ") || "ריק"}</td><td></td><td colspan="3" style="text-align:left">ספסל · ${tb.bench.map(x => esc(lastName(x.p.n))).join(", ") || "ריק"}</td></tr>` : "";
    const head = (m, T, uid) => `<div class="mh" style="--c:${col(uid)}">${av(uid, 36)}<div><b>${nm(uid)}</b><small>מקום ${rankOfRid(m.roster_id)}${T ? ` · אם נגמר עכשיו ${f1(T.prov)} · צפי ${f1(T.exp)}` : ""}</small></div><span class="n">${f1(T ? T.cur : m.points || 0)}</span></div>`;
    html.push(`<section class="blk s12 mud" data-pt="mu" data-dv="mu" aria-label="${nm(ua)} מול ${nm(ub)}, שחקן מול שחקן"><div class="bh"><h2>${nm(ua)} מול ${nm(ub)}</h2><span class="meta">שבוע ${wk} · שחקן מול שחקן, ונספר = מה ש-Sleeper סופר עכשיו</span><span class="sp"></span><button class="btn" onclick="muPick(${a.matchup_id})">סגירה</button></div>
      <div class="mhs">${head(a, ta, ua)}<span class="vs">מול</span>${head(b, tb, ub)}</div>
      ${rowsH ? `<div class="tsc"><table class="tb h2h"><tbody>${rowsH}</tbody></table></div><div class="note">מספר מעומעם = מה שנספר עכשיו, והוא יכול להשתנות במשחק הבא. ${X && X.D.legs ? "הנעילות של כולם נמשכות ישר מ-Sleeper." : "ראית ב-Sleeper שהיריב נעל? לחיצה על הציון של המשחק שהוא נעל עליו (מתחת ל\"משחקים נשארו\") מסמנת אותו כנעול."}</div>` : `<p class="mut">טוען את השבוע מ-Sleeper</p>`}</section>`);
  }

  // ---- the standings, with each roster's strength: the headers sort it, the playoff line only in the league's own order ----
  const closed = Mo.regDone > 0;
  const base = [...Mo.teams].sort((a, b) => closed ? a.rank - b.rank : ((TW[b.rid] || {}).cur || 0) - ((TW[a.rid] || {}).cur || 0));
  const place = new Map(base.map((t, i) => [t.rid, i + 1]));
  const SO = LIVE.stSort || {k: "rk", dir: 1};
  const key = {rk: t => place.get(t.rid), pf: t => t.pf, pa: t => t.pa, cur: t => (TW[t.rid] || {}).cur || 0, exp: t => (TW[t.rid] || {}).exp || 0, pw: t => t.strength, po: t => odds ? odds[t.rid].po : 0};
  const rows = [...base].sort((a, b) => SO.dir * (key[SO.k](a) - key[SO.k](b)));
  const pwMin = Math.min(...Mo.teams.map(t => t.strength)), pwMax = Math.max(...Mo.teams.map(t => t.strength)), pLo = Math.floor(pwMin / 10) * 10 - 5;
  const moves = rid => { const r = L.rosters.find(x => x.roster_id === rid); return (r && r.settings && (r.settings.total_moves || 0)) || 0; };
  const hd = (k, t) => `<th class="srt"${SO.k === k ? ` data-dir="${SO.dir < 0 ? "desc" : "asc"}"` : ""} onclick="stSort('${k}')">${t}</th>`;
  html.push(`<section class="blk s8" data-pt="tbl" data-dv="mu" aria-label="טבלת הליגה" style="padding-bottom:10px"><div class="bh"><h2>טבלת הליגה</h2><span class="meta">${closed ? `אחרי ${Mo.regDone} שבועות` : "עוד אין שבוע סגור, הסדר לפי הנעולים של השבוע"} · הקו = פלייאוף · לחיצה על קבוצה מציגה את הסגל שלה</span></div>
    <div class="tsc dk-only"><table class="tb lst"><thead><tr>${hd("rk", "#")}<th style="text-align:right">קבוצה</th><th>מאזן</th>${hd("pf", "בעד")}${hd("pa", "נגד")}${hd("cur", "נעול")}${hd("exp", "צפי")}${hd("pw", "כוח הסגל")}<th>רצף</th>${odds ? hd("po", "פלייאוף") : ""}</tr></thead>
    <tbody>${rows.map(t => { const T = TW[t.rid], me = t.uid === MY_USER_ID;
      return `<tr class="${me ? "me" : ""}${SO.k === "rk" && SO.dir === 1 && place.get(t.rid) === ptm ? " cut" : ""}" onclick="lgPick(${t.rid})"><td class="n dim">${place.get(t.rid)}</td>
        <td><div class="pl">${av(t.uid, 44)}<div><b>${esc(t.name)}</b>${me ? `<span class="yo">אתה</span>` : ""}<small>${esc(me ? "" : userOf(t.uid))}</small></div></div></td>
        <td class="num"><bdi>${t.wins}-${t.losses}</bdi></td><td class="num ${closed ? "" : "dim"}">${closed ? f1(t.pf) : "·"}</td><td class="num ${closed ? "" : "dim"}">${closed ? f1(t.pa) : "·"}</td>
        <td class="num b">${T ? f1(T.cur) : "·"}</td><td class="num pj">${T ? f1(T.exp) : "·"}</td><td class="num"><span class="lpw"><span class="n">${f1(t.strength)}</span><span class="bar2"><i style="width:${((t.strength - pLo) / (pwMax - pLo || 1) * 100).toFixed(0)}%"></i></span></span></td><td class="num ${t.streak ? "" : "dim"}">${t.streak || "·"}</td>${odds ? `<td class="num b">${poPct(odds[t.rid].po)}</td>` : ""}</tr>`; }).join("")}</tbody></table></div>
    <div class="plist ph-only">${rows.map(t => { const T = TW[t.rid], me = t.uid === MY_USER_ID, pl = place.get(t.rid);
      return `<div class="pst${me ? " me" : ""}${SO.k === "rk" && SO.dir === 1 && pl === ptm ? " cut" : ""}" role="button" tabindex="0" onclick="lgSheet(${t.rid})" onkeydown="if(event.key==='Enter')lgSheet(${t.rid})"><span class="rk n">${pl}</span>${av(t.uid, 38)}<div class="tx"><b>${esc(t.name)}</b><small>${me ? `<span class="yo">אתה</span> · ` : ""}<bdi>${t.wins}-${t.losses}</bdi>${t.streak ? ` · רצף ${esc(t.streak)}` : ""}</small></div>${xi("chev", 16)}<div class="pnum">${[["בעד", closed ? f1(t.pf) : "·"], ["נגד", closed ? f1(t.pa) : "·"], ["נעול", T ? f1(T.cur) : "·"], ["צפי", `<i class="mdl">${T ? f1(T.exp) : "·"}</i>`], ["כוח", f1(t.strength)], ...(odds ? [["פלייאוף", `<b><bdi dir="ltr">${poPct(odds[t.rid].po)}</bdi></b>`]] : [])].map(([l, v]) => `<span><small>${l}</small>${v}</span>`).join("")}</div></div>`; }).join("")}
      <p class="note">בעד ונגד: ממוצע לשבוע. נעול וצפי: השבוע הזה. הקו המקווקו: ${ptm} הראשונים לפלייאוף. לחיצה על קבוצה פותחת את הסגל שלה.</p></div></section>`);

  // ---- one roster at a time: stays beside the table ----
  const selRid = Mo.byRid[S.lgSel] ? S.lgSel : myRid, sel = Mo.byRid[selRid], ST = TW[selRid];
  const opPair = ms.find(m => m.roster_id === selRid), opM = opPair && ms.find(m => m.matchup_id === opPair.matchup_id && m.roster_id !== selRid);
  const opT = opM && TW[opM.roster_id], vs = opM ? `מול ${esc(Mo.byRid[opM.roster_id].name)}${ST && opT ? `, ${Math.round(winP(ST, opT) * 100)}%` : ""}` : "";
  const roRows = ST ? ST.st.map((x, i) => x ? `<tr><td style="text-align:right"><div class="pl"><span class="sl">${SLOTS[i]}</span>${hsI(x.id, 34)}<b>${pName(x)}</b></div></td>
      <td class="num b${nCls(x)}" style="width:50px">${nn(x.pts)}</td><td style="width:92px">${x.locked ? `<span class="act done">${xi("lock", 12)}נעול</span>` : `<span class="left">${x.left.length ? (x.left.length === 1 ? "משחק אחד" : `${x.left.length} נשארו`) : x.g.length ? "סיים" : "אין משחקים"}</span>${pend(x)}`}</td></tr>` : "").join("")
    + `<tr class="sec"><td colspan="3">ספסל · ${ST.bench.length} · ${ST.bench.map(x => esc(lastName(x.p.n))).join(", ")}</td></tr>`
    : sel.players.slice(0, 14).map(p => `<tr><td style="text-align:right"><div class="pl">${hsI(p.id, 34)}<b>${nameLink(p)}</b>${tlI(p.t)}</div></td><td class="num pj">${f1(adj(p))}</td><td></td></tr>`).join("");
  html.push(`<div class="pdim ph-only${LIVE.sheet ? " open" : ""}" data-pt="tbl" onclick="lgSheet(0)"></div><aside class="lside s4 psheet${LIVE.sheet ? " open" : ""}" data-pt="tbl" data-dv="mu"><section class="blk" aria-label="הסגלים"><div class="bh"><h2>הסגלים</h2><span class="meta">כוח הסגל <span class="n">${f1(sel.strength)}</span> · מהלכים ${moves(selRid)}</span><span class="sp ph-only"></span><button type="button" class="x ph-only" aria-label="סגירה" onclick="lgSheet(0)">${xi("x", 17)}</button></div>
    <div class="lavs">${Mo.teams.map(t => `<button class="${t.rid === selRid ? "on" : ""}" style="--c:${col(t.uid)}" title="${esc(t.name)}" onclick="lgPick(${t.rid})">${av(t.uid, 40)}</button>`).join("")}</div>
    <div class="lthd"><div><b>${esc(sel.name)}</b><small>${esc(userOf(sel.uid))}${sel.uid === MY_USER_ID ? " · אתה" : ""} · <bdi>${sel.wins}-${sel.losses}</bdi> · מקום ${rankOfRid(selRid)}${vs ? ` · ${vs}` : ""}</small></div><span class="n">${ST ? f1(ST.cur) : ""}</span></div>
    <div class="tsc"><table class="tb lro"><tbody>${roRows}</tbody></table></div></section></aside>`);

  // ---- recent moves ----
  const tx = [...L.tx].filter(t => t.status === "complete").sort((a, b) => b.created - a.created).slice(0, 8);
  const ownerOf = t => { const rid = (Object.values(t.adds || {})[0]) || (Object.values(t.drops || {})[0]) || (t.roster_ids || [])[0]; return Mo.byRid[rid]; };
  html.push(`<section class="blk s5" data-pt="mv" data-dv="mv" aria-label="מהלכים אחרונים"><div class="bh"><h2>מהלכים אחרונים</h2><span class="meta">כל הליגה, שבועיים</span></div>
    ${tx.map(t => { const o = ownerOf(t) || {}, d = new Date(t.created), adds = Object.keys(t.adds || {}), drops = Object.keys(t.drops || {});
      return `<div class="lmv">${av(o.uid, 38)}<div><b>${esc(o.name || "")}</b><div class="chs">${adds.map(id => `<button type="button" class="ch" onclick="openCard('${id}')">${hsI(id, 28)}<span class="add">+</span>${esc(pOf(id).n)}</button>`).join("")}${drops.map(id => `<button type="button" class="ch out" onclick="openCard('${id}')">${hsI(id, 28)}<span class="rem">−</span>${esc(pOf(id).n)}</button>`).join("")}</div></div><time>${d.getDate()}.${d.getMonth() + 1}</time></div>`; }).join("") || `<p class="mut">אין מהלכים בשבועיים האחרונים.</p>`}
    <div class="note">ב-Lock-in שוק פעיל הוא עוד הזדמנויות לנעילה.</div></section>`);

  // ---- the season, week by week ----
  let chart;
  if (Mo.regDone > 0) {
    const n = Mo.regDone, all = Mo.teams.flatMap(t => Mo.pts[t.rid].slice(0, n)), lo = Math.min(...all) * 0.95, hi = Math.max(...all) * 1.03;
    const x = i => n === 1 ? 300 : 570 - i * (540 / (n - 1)), y = v => 250 - (v - lo) / (hi - lo || 1) * 230;
    const ticks = Array.from({length: n}, (_, i) => i).filter(i => n <= 10 || i % 2 === 0 || i === n - 1);
    chart = `<svg viewBox="0 0 600 290" role="img" aria-label="נקודות בכל שבוע">${ticks.map(i => `<line x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="14" y2="258" style="stroke:var(--ln2)"/><text x="${x(i).toFixed(1)}" y="282" text-anchor="middle">${n <= 4 ? "שבוע " : ""}${i + 1}</text>`).join("")}${Mo.teams.slice().sort((a, b) => (a.uid === MY_USER_ID) - (b.uid === MY_USER_ID)).map(t => {
      const me = t.uid === MY_USER_ID, c = me ? "var(--me)" : "var(--ln3)", pts = Mo.pts[t.rid].slice(0, n).map((v, i) => `${x(i).toFixed(1)},${y(v || 0).toFixed(1)}`).join(" ");
      return `<polyline points="${pts}" fill="none" style="stroke:${c};stroke-width:${me ? 3.5 : 2}"/>${Mo.pts[t.rid].slice(0, n).map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v || 0).toFixed(1)}" r="${me ? 5 : 3.5}" style="fill:${c}"><title>${esc(t.name)} · שבוע ${i + 1} · ${f1(v || 0)}</title></circle>`).join("")}`; }).join("")}</svg>`;
  } else {
    const d1 = SEA.sch ? SEA.sch.games.filter(g => g.week === wk + 1).map(g => g.date).sort()[0] : null;
    chart = `<div class="ghost"><svg viewBox="0 0 600 178" preserveAspectRatio="none" aria-hidden="true">${Mo.teams.map((t, i) => `<polyline points="${Array.from({length: 9}, (_, k) => `${k * 75},${60 + ((i * 37 + k * 23) % 70)}`).join(" ")}" fill="none" style="stroke:${col(t.uid)};stroke-width:2.5;opacity:.22"/>`).join("")}</svg>
      <div class="msg"><div><b>מתמלא אחרי שבוע ${wk}${d1 ? `, ב-${dObj(d1).getUTCDate()}.${dObj(d1).getUTCMonth() + 1}` : ""}</b><span>קו לכל קבוצה. אתה בכתום.</span></div></div></div>`;
  }
  html.push(`<div class="lvc s7" data-pt="tbl" data-dv="mv"><section class="blk lchart" aria-label="לאורך העונה"><div class="bh"><h2>לאורך העונה</h2><span class="meta">נקודות בכל שבוע · אתה בכתום · ריחוף על נקודה מראה את הקבוצה והמספר</span></div>${chart}</section></div>`);
  out.innerHTML = html.join("");
  applyPT(out, "live");
  function recOfRid(rid){ const t = Mo.byRid[rid]; return t ? `${t.wins}-${t.losses}` : ""; }
}
function stSort(k){ const s = LIVE.stSort || {k: "rk", dir: 1}; LIVE.stSort = s.k === k ? {k, dir: -s.dir} : {k, dir: k === "rk" ? 1 : -1}; renderLive(); }

// ---------- "חדשות ועדכונים" ----------
function newsDay(d){ NEWS.day = d; if (!TIP[d]) loadDay(d, 10 * 60e3).then(() => { if (S.tab === "news") renderNews(); }); renderNews(); }
function renderNews(){
  const out = $("xNews");
  startSeasonTimer();
  if (xGate(out)) return;
  if (Date.now() - NEWS.newsAt > 10 * 60e3) loadNews();
  const X = seasonState();
  if (!X || !X.myR) { out.innerHTML = `<section class="blk s12"><p class="mut">לא מצאתי את הקבוצה שלך בליגה הזאת.</p></section>`; return; }
  const {D} = X, own = ownerMap(X), today = todayUS(), oppU = X.op ? X.op.uid : null, html = [ptabsHtml("news"), dvHtml("news")];
  const col = uid => uid ? mgrCol(D, uid) : "var(--tx3)";
  const who = id => { const u = own.get(id); return u === MY_USER_ID ? "me" : u && u === oppU ? "opp" : u ? "lg" : PMAP.has(id) ? "fa" : ""; };

  // ---- games by day (ESPN for the times, Sleeper for the count): your heads and how many are in your matchup ----
  const tD = TIP[today], nextUS = usDate(dObj(today).getTime() + DAY);
  const dflt = tD && tD.games.length && !tD.games.every(g => g.done) ? today : nextUS;
  const day = NEWS.day || dflt, dayT = TIP[day];
  const schDates = [...new Set(SEA.sch.games.map(g => g.date))].sort();
  const i0 = Math.max(0, schDates.indexOf(dflt)), tabs = schDates.slice(Math.max(0, i0 - 1), i0 + 3);
  const cntOn = d => SEA.sch.games.filter(g => g.date === d).length, wkOf = d => (SEA.sch.games.find(g => g.date === d) || {}).week;
  const byTeam = {};
  own.forEach((u, id) => { const t = teamOf(id); (byTeam[t] = byTeam[t] || []).push({id, u}); });
  const peopleOf = g => { const ps = [...(byTeam[g.away.team] || []), ...(byTeam[g.home.team] || [])]; return {ps, mine: ps.filter(p => p.u === MY_USER_ID), opp: ps.filter(p => p.u === oppU)}; };
  const games = dayT && dayT.games.length ? [...dayT.games].sort((a, b) => a.t - b.t) : [];
  const firstMine = games.find(g => !g.done && g.state !== "in" && peopleOf(g).mine.length);
  const liveTxt = d => { const m = /^([\d:.]+) - (\d)/.exec(d || ""), e = /^End of (\d)/.exec(d || ""); return m ? `Q${m[2]} ${m[1]}` : e ? `סוף Q${e[1]}` : /half/i.test(d || "") ? "מחצית" : d || "חי"; };
  const stateOf = g => g.state === "in" ? liveTxt(g.detail) : g.done ? "סיום" : ilTime(g.t, false);
  const countsTxt = (m, o, n) => [m ? `<b>${m} שלך</b>` : "", o ? `${o} יריב` : ""].filter(Boolean).join(" · ") || (n ? "שאר הליגה" : "אף שחקן מהליגה");
  // v2: one low tile a game. Yours and the opponent's players are in it, a game with neither is dimmed
  const tile = g => { const {ps, mine, opp} = peopleOf(g), isLive = g.state === "in", nxt = g === firstMine, pre = g.state === "pre";
    const side = x => `<span class="sd">${tlI(x.team, 26)}<b>${esc(x.team)}</b><span class="n">${pre ? "" : x.score ?? ""}</span></span>`;
    return `<article class="lgt${isLive ? " live" : nxt ? " nxt" : ""}${mine.length || opp.length ? "" : " other"}"><div class="tm"><b class="n">${esc(stateOf(g))}</b><small>${isLive ? "חי" : nxt ? "הראשון שלך" : pre && g.tv && g.tv.length ? esc(g.tv[0].replace("NBA League Pass", "League Pass")) : ""}</small></div>
      <div class="sds">${side(g.away)}${side(g.home)}</div><div class="lwho">${mine.length ? `<span class="hd">${mine.slice(0, 3).map(p => `<img class="hs" src="${img(p.id)}" alt="" title="${esc(pOf(p.id).n)}" loading="lazy">`).join("")}</span>` : ""}<small>${countsTxt(mine.length, opp.length, ps.length)}</small></div></article>`; };
  const GF = NEWS.gf || "a", GV = NEWS.gv || "c";
  // the phone: a row for each game, the time, the two teams, and your heads with how many are in your matchup
  const prowN = g => { const {ps, mine, opp} = peopleOf(g), isLive = g.state === "in", nxt = g === firstMine;
    return `<div class="pgm pgn${nxt || isLive ? " next" : ""}${mine.length ? "" : " other"}"><span class="t n">${esc(stateOf(g))}${nxt && !isLive ? "<small>הראשון שלך</small>" : ""}</span>
      <span class="pmu">${tlI(g.away.team, 22)}${esc(g.away.team)}${g.state === "pre" ? "" : ` <b class="n">${g.away.score ?? ""}</b>`}<span class="at">@</span>${g.state === "pre" ? "" : `<b class="n">${g.home.score ?? ""}</b> `}${esc(g.home.team)}${tlI(g.home.team, 22)}</span>
      <span class="pwn">${mine.length ? `<span class="stk">${mine.slice(0, 3).map(p => hsI(p.id, 26)).join("")}</span>` : ""}<small>${countsTxt(mine.length, opp.length, ps.length)}</small></span></div>`; };
  const gShown = games.filter(g => GF === "a" || peopleOf(g).mine.length);
  const gRow = g => { const {mine, opp} = peopleOf(g);
    return `<tr><td class="n" style="font-size:17px;font-weight:700;text-align:right">${esc(stateOf(g))}</td><td><div class="pl">${tlI(g.away.team, 30)}<b>${esc(g.away.team)}</b><span class="dim">@</span>${tlI(g.home.team, 30)}<b>${esc(g.home.team)}</b></div></td><td><div class="lwho" style="border:0;padding:0;margin:0;justify-content:center"><span class="hd">${mine.slice(0, 4).map(p => `<img class="hs" src="${img(p.id)}" alt="" title="${esc(pOf(p.id).n)}" loading="lazy">`).join("")}</span></div></td><td class="num">${mine.length || "·"}</td><td class="num">${opp.length || "·"}</td><td class="dim" style="font-size:12.5px">${g.tv && g.tv.length ? esc(g.tv[0]) : "·"}</td></tr>`; };
  html.push(`<section class="blk s12" data-pt="games" data-dv="games" aria-label="המשחקים"><div class="bh"><h2>${day === today ? "המשחקים הלילה" : `המשחקים · ${dLbl(day)}`}</h2><span class="meta">שעון ישראל · מי מהמאץ' שלך בכל משחק</span><span class="sp"></span><a href="#" onclick="refreshAll();return false">${ric("repeat")}רענון</a>
      <div class="seg"><button class="${GF === "a" ? "on" : ""}" onclick="NEWS.gf='a';renderNews()">הכל</button><button class="${GF === "m" ? "on" : ""}" onclick="NEWS.gf='m';renderNews()">עם השחקנים שלי</button></div>
      <div class="seg dk-only"><button class="${GV === "c" ? "on" : ""}" onclick="NEWS.gv='c';renderNews()">כרטיסים</button><button class="${GV === "t" ? "on" : ""}" onclick="NEWS.gv='t';renderNews()">טבלה</button></div></div>
    <div class="ldays">${tabs.map(d => `<button class="${d === day ? "on" : ""}" onclick="newsDay('${d}')"><span>${dLbl(d)}${d === today ? " · הלילה" : wkOf(d) !== D.week ? ` · שבוע ${wkOf(d)}` : ""}</span><b>${cntOn(d)}</b></button>`).join("")}</div>
    ${!(dayT && dayT.games.length) ? `<p class="mut">${dayT && dayT.err ? "לא הצלחתי למשוך את לוח המשחקים מ-ESPN." : dayT ? "אין משחקים ביום הזה." : "טוען את המשחקים מ-ESPN"}</p>`
      : `<div class="pgl ph-only">${gShown.map(prowN).join("") || `<p class="mut">אין לך שחקנים במשחקים של היום הזה.</p>`}</div>` + (GV === "c" ? `<div class="lgr dk-only">${gShown.map(tile).join("") || `<p class="mut">אין לך שחקנים במשחקים של היום הזה.</p>`}</div>`
      : `<div class="tsc dk-only"><table class="tb"><thead><tr><th style="width:90px">שעה</th><th style="text-align:right">משחק</th><th>השחקנים שלי</th><th>שלי</th><th>יריב</th><th>שידור</th></tr></thead><tbody>${gShown.map(gRow).join("")}</tbody></table></div>`)}
    <div class="note">הספרה בכל יום היא מספר המשחקים. משחק אחרי חצות שייך ליום של ארה"ב.</div></section>`);

  // ---- ESPN news, tagged with whose players they mention ----
  const arts = (NEWS.news || []).map(a => {
    const names = (a.categories || []).filter(c => c.type === "athlete").map(c => c.description || (c.athlete || {}).description).filter(Boolean);
    const ids = [...new Set(names.map(idByName).filter(Boolean))].filter(id => who(id));
    return {a, ids, ks: new Set(ids.map(who))};
  });
  const F = NEWS.f || "all", count = k => arts.filter(x => k === "all" || x.ks.has(k)).length;
  const shown = arts.filter(x => F === "all" || x.ks.has(F)).sort((p, q) => (q.ks.has("me") - p.ks.has("me")) || (new Date(q.a.published) - new Date(p.a.published)));
  const ORD = {me: 0, opp: 1, fa: 2, lg: 3};
  const tag = id => { const k = who(id), u = own.get(id); return `<span class="ltag ${k}">${esc(surname(pOf(id).n))}<small>${k === "me" ? "שלך" : k === "fa" ? "פנוי" : esc(tName(D, u))}</small></span>`; };
  const tags = ids => { const s = [...ids].sort((a, b) => ORD[who(a)] - ORD[who(b)]), n = s.length - 8; return `<div class="ltags">${s.slice(0, 8).map(tag).join("")}${n > 0 ? `<span class="ltag">+${n}</span>` : ""}</div>`; };
  const imgOf = a => ((a.images || []).find(i => i.url) || {}).url, href = a => ((a.links || {}).web || {}).href || "#";
  const list = shown.slice(0, NEWS.more ? 30 : 5);
  html.push(`<section class="blk s8" data-pt="arts" data-dv="arts" aria-label="חדשות"><div class="bh"><h2>חדשות</h2><span class="meta">ESPN · ${NEWS.newsAt ? `עודכן ${agoTxt(new Date(NEWS.newsAt).toISOString())}` : "טוען"}</span><span class="sp"></span><div class="seg">${[["all", "הכל"], ["me", "השחקנים שלך"], ["opp", "היריב"], ["fa", "פנויים"], ["lg", "הליגה"]].map(([k, t]) => `<button class="${F === k ? "on" : ""}" onclick="NEWS.f='${k}';renderNews()">${t} <span class="n" style="font-size:12px">${count(k)}</span></button>`).join("")}</div></div>
    ${!NEWS.news ? `<p class="mut">${NEWS.err ? `לא הצלחתי למשוך חדשות מ-ESPN (${esc(NEWS.err)}).` : "טוען חדשות מ-ESPN"}</p>`
      : !shown.length ? `<p class="mut">אין כרגע כתבות בסינון הזה. הפיד מתעדכן כל 10 דקות.</p>`
      : `<div class="lnwg">${list.map(({a, ids}) => `<div class="lnws">${imgOf(a) ? `<img src="${esc(imgOf(a))}" alt="" loading="lazy">` : `<span></span>`}<div><h3 dir="auto"><a href="${esc(href(a))}" target="_blank" rel="noopener">${esc(a.headline)}</a></h3><time>${agoTxt(a.published)}</time>${tags(ids)}</div></div>`).join("")}</div>
        ${shown.length > 5 ? `<div style="text-align:center;margin-top:12px"><button class="btn" onclick="NEWS.more=!NEWS.more;renderNews()">${NEWS.more ? "פחות כתבות" : `עוד ${Math.min(30, shown.length) - 5} כתבות`}</button></div>` : ""}`}</section>`);

  // the injury report moved to "שחקנים ופציעות" (25.11.2026); the news takes the whole row, in two columns

  // ---- moves in the NBA (ESPN). The league's own moves are in "הליגה שלנו" only (30.11.2026: they were in both) ----
  const nbaTx = (NEWS.tx || []).slice(0, 14);
  const nbaRows = nbaTx.map(t => { const tm = t.team || {}, ab = ESPN_TEAM[tm.abbreviation] || tm.abbreviation || "";
    return `<div>${tlI(ab)}<div style="min-width:0"><time>${agoTxt(t.date)}</time><p dir="auto">${esc(t.description)}</p></div></div>`; });
  const mvRows = nbaRows, mvShow = NEWS.txMore ? mvRows : mvRows.slice(0, 6);
  html.push(`<section class="blk s4 lmv4" data-pt="arts" data-dv="arts" aria-label="מהלכים"><div class="bh"><h2>מהלכים ב-NBA</h2><span class="meta">חתימות ושחרורים מ-ESPN</span></div>
    ${mvShow.length ? `<div class="lmvc">${mvShow.join("")}</div>` : `<p class="mut">${NEWS.tx ? "אין עסקאות אחרונות." : "טוען"}</p>`}
    ${mvRows.length > 6 ? `<div style="text-align:center;margin-top:12px"><button class="btn" onclick="NEWS.txMore=!NEWS.txMore;renderNews()">${NEWS.txMore ? "פחות" : `עוד ${mvRows.length - 6} מהלכים`}</button></div>` : ""}</section>`);

  // ---- next week: who plays four times ----
  const nw = D.week + 1, ng = SEA.sch.games.filter(g => g.week === nw);
  if (ng.length) {
    const cnt = {}; ng.forEach(g => [g.home.team, g.away.team].forEach(t => { cnt[t] = (cnt[t] || 0) + 1; }));
    const mine = [...X.me.st.filter(Boolean), ...X.me.bench].map(x => ({x, n: cnt[x.team] || 0})).sort((a, b) => b.n - a.n || b.x.m - a.x.m);
    const nd = []; for (let t = dObj([...ng.map(g => g.date)].sort()[0]).getTime(), i = 0; i < 7; i++) nd.push(new Date(t + i * DAY).toISOString().slice(0, 10));
    const gOn = (t, d) => ng.find(g => g.date === d && (g.home.team === t || g.away.team === t)), per = nd.map(d => mine.filter(m => gOn(m.x.team, d)).length);
    const four = Object.entries(cnt).filter(([, n]) => n >= 4).map(([t]) => t).sort();
    const faFour = X.fa.list.filter(f => four.includes(f.team) && !isOut(f.inj)).sort((a, b) => b.gain - a.gain).slice(0, 4);
    const dates = [...new Set(ng.map(g => g.date))].sort();
    html.push(`<section class="blk s12" data-pt="next" data-dv="next" aria-label="השבוע הבא"><div class="bh"><h2>השבוע הבא</h2><span class="meta">שבוע ${nw} · <bdi dir="ltr">${fmtShort(dObj(dates[0]))}–${fmtShort(dObj(dates[dates.length - 1]))}</bdi></span></div><div class="lnw lnw2">
      <div class="nwh"><table class="tb nht"><thead><tr><th>שחקן</th>${nd.map(d => { const [w, ...x] = dLbl(d).split(" "); return `<th>${w} <i>${x.join(" ")}</i></th>`; }).join("")}<th>סה"כ</th></tr></thead><tbody>
        ${mine.map(m => `<tr><td><div class="pl">${hsI(m.x.id, 28)}<b>${esc(surname(m.x.p.n))}</b><small>${esc(m.x.team)}</small>${m.x.inj && isOut(m.x.inj) ? `<span class="q">${esc(injTxt(m.x.inj))}</span>` : ""}</div></td>${nd.map(d => { const g = gOn(m.x.team, d), hm = g && g.home.team === m.x.team; return `<td>${g ? `<span class="on">${hm ? "" : "<i>@</i>"}${esc(hm ? g.away.team : g.home.team)}</span>` : ""}</td>`; }).join("")}<td class="num b${m.n >= 4 ? " four" : ""}">${m.n}</td></tr>`).join("")}
        <tr class="sum"><td>כמה שלך משחקים</td>${per.map(k => `<td><span class="hc" style="--v:${Math.min(1, k / Math.max(1, ...per)).toFixed(2)}">${k}</span></td>`).join("")}<td class="num b">${per.reduce((x, y) => x + y, 0)}</td></tr></tbody></table></div>
      <div class="nws">      <div><h3>${four.length} קבוצות עם 4 משחקים</h3>${four.length ? `<div class="llogos">${four.map(t => `<div>${tlI(t)}${esc(t)}</div>`).join("")}</div>` : `<p class="mut">אין קבוצה עם 4 משחקים.</p>`}</div>
      <div><h3>פנויים מהקבוצות עם 4</h3><div class="lls">${faFour.map(f => `<div class="lli">${hsI(f.p.id, 40)}<div><b>${nameLink(f.p)}</b><small>${esc(f.team)} · ערך ${f1(f.val)}</small></div><span class="n lval" style="font-size:18px">${f.gain >= 0 ? "+" : "−"}${f1(Math.abs(f.gain))}</span></div>`).join("") || `<p class="mut">אין שחקן פנוי שמשתלם מהקבוצות האלה.</p>`}</div></div></div></div></section>`);
  }
  out.innerHTML = html.join("");
  applyPT(out, "news");
}

// QA only (?diag=1): writes the overflow measurements into the page, read back with chrome --dump-dom. Removed after QA.
if (SQ.get("diag")) setTimeout(() => {
  const de = document.documentElement, W = de.clientWidth, out = [];
  document.querySelectorAll(".sx:not([hidden]) *").forEach(el => { const cw = el.clientWidth;
    if (cw > 0 && el.scrollWidth > cw + 4 && getComputedStyle(el).overflowX === "visible") out.push(`${el.tagName}.${typeof el.className === "string" ? el.className : ""} sw${el.scrollWidth} cw${cw}`); });
  const v = document.querySelector(".sx:not([hidden]) .cnt");
  const big = []; document.querySelectorAll(".sx:not([hidden]) .cnt *").forEach(el => { const r = el.getBoundingClientRect(), pr = el.parentElement.getBoundingClientRect(); if (r.width > pr.width + 6 && pr.width > 0) big.push(`${el.tagName}.${typeof el.className === "string" ? el.className : ""} w${Math.round(r.width)} parent ${el.parentElement.tagName}.${el.parentElement.className} w${Math.round(pr.width)}`); });
  const res = {big: big.slice(0, 12), sw: de.scrollWidth, cw: W, cols: v && getComputedStyle(v).gridTemplateColumns, blocks: v ? [...v.children].map(b => `${b.getAttribute("aria-label") || b.className} ${Math.round(b.getBoundingClientRect().width)}`) : [], wide: out.slice(0, 14)};
  document.body.insertAdjacentHTML("beforeend", `<pre id="diag">${esc(JSON.stringify(res))}</pre>`);
}, 12000);


// ---------- the player card in season (25.10.2026, design/sketches-card.html, tidied the same evening) ----------
// A dark band on top (photo, name, the weekly value as the hero, six numbers), a paper body below (games and points breakdown,
// like the lists on the other screens), and the actions at the bottom. No page scroll. On a phone three tabs (summary, games,
// forecast). The accent follows whose player it is: lime for a free agent, orange for yours, white for another team's.
// The draft keeps its old card: openCard in app.html calls this one only in season.
let CARDT = "sum";
// a player's photo (the 300x201 cut-out) in a rounded frame; the team's logo in its corner
const pfr = (id, w, h, team, cls = "") => `<span class="pf ${cls}" style="width:${w}px;height:${h}px"><img src="${PF(id)}" alt="" onerror="this.style.visibility='hidden'">${team ? tlI(team, Math.min(22, Math.max(14, Math.round(Math.min(w, h) / 5)))) : ""}</span>`;
function cardTab(k){
  CARDT = k; $("card").dataset.tab = k;
  document.querySelectorAll("#card .cd-tabs button").forEach(b => b.classList.toggle("on", b.dataset.k === k));
}
function openCardSeason(id){
  const p = PMAP.get(id); if (!p) return;
  const dlg = $("card"), X = seasonState(), D = X && X.D, team = teamOf(id) || p.t;
  const mine = X && X.me ? [...X.me.st, ...X.me.bench, ...X.me.ir].some(x => x && x.id === id) : false;
  const owner = D && !mine ? D.rosters.find(r => (r.players || []).includes(id) || (r.reserve || []).includes(id)) : null;
  const fa = X && X.fa && !mine && !owner ? X.fa.list.find(x => x.p.id === id) : null, worst = X && X.fa && X.fa.worst;
  dlg.classList.add("sx", "cd2"); dlg.dataset.tab = CARDT; dlg.dataset.who = mine ? "mine" : fa ? "fa" : "other";
  const inj = injOf(id), G = X && X.Wm.byTeam[team] ? X.Wm.byTeam[team] : [], val = adjL(p);
  const chips = [mine ? `<span class="chip me">בסגל שלך</span>` : owner ? `<span class="chip">אצל ${esc(tName(D, owner.owner_id))}</span>` : X ? `<span class="chip fa">שחקן פנוי</span>` : "",
    inj ? `<span class="chip ${isOut(inj) ? "red" : "amb"}">${esc(injTxt(inj))}${(() => { const e = espnInjOf(id); return e && e.ret ? ` · ${esc(retTxt(e.ret).replace("חזרה משוערת ", "חוזר "))}` : ""; })()}</span>` : "",
    D && G.length ? `<span class="chip">שבוע ${D.week}: ${G.length} משחקים</span>` : ""].join("");
  const diff = fa && worst ? val - adjL(worst.p) : null;
  const gap = diff != null ? `<div class="gap ${diff >= 0 ? "gup" : "gdn"}">פער ${sg(diff)} מול ${esc(worst.p.n)}</div>` : `<div class="gap"></div>`;
  const parts = p.pl ? CAT.map(([k, nm]) => [nm, (p.pl[k] || 0) * (SC[k] || 0)]) : [];
  const toPts = p.pl ? (p.pl.to || 0) * (SC.to || 0) : 0, pos = parts.reduce((a, x) => a + x[1], 0), other = Math.max(0, p.fpg - pos - toPts);
  if (other > 0.5) parts.push(["בונוסים", other]);
  const sum = parts.reduce((a, x) => a + x[1], 0) || 1, top = Math.max(...parts.map(x => x[1]), 1);
  const bd = parts.sort((a, b) => b[1] - a[1]).map(([nm, v]) => `<div class="cd-bd"><span>${nm}</span><span class="bar"><i style="width:${(v / top * 100).toFixed(1)}%"></i></span><span class="v">${Math.round(v / sum * 100)}%</span></div>`).join("")
    + (toPts ? `<div class="cd-bd neg"><span>איבודים</span><span class="bar"><i style="width:${Math.min(100, Math.abs(toPts) / top * 100).toFixed(1)}%"></i></span><span class="v">−${f1(Math.abs(toPts))}</span></div>` : "");
  const line = (lbl, l, dim) => l ? `<tr><td class="${dim ? "dim" : ""}">${lbl}</td>${["pts", "reb", "ast", "stl", "blk", "to", "tpm", "min"].map(k => `<td class="num ${dim ? "dim" : ""}">${f1(l[k] || 0)}</td>`).join("")}</tr>` : "";
  const sub = [`<span>${esc(team || "FA")}</span>`, (p.pos || []).length ? `<span class="pos">${esc(p.pos.join("/"))}</span>` : "",
    p.num != null ? `#${esc(p.num)}` : "", p.age ? `גיל ${p.age}` : "", p.ht ? `<span class="n">${esc(p.ht)}</span> מ'` : "", p.wt ? `<span class="n">${esc(p.wt)}</span> ק"ג` : ""].filter(Boolean).join(" · ");
  // this week's games of his team: played (his score against the forecast), live, or still to come
  const mst = (X && X.Wm.st[id]) || {};
  const wk = G.map(g => { const fp = mst[g.date];
    const body = g.done ? (fp != null ? `<b class="n ${fp >= p.fpg * 1.15 ? "hi" : fp <= p.fpg * 0.8 ? "lo" : ""}">${f1(fp)}</b>` : `<span class="dim">לא שיחק</span>`) : g.live ? `<b class="lv">${fp != null ? `<span class="n">${f1(fp)}</span> ` : ""}חי</b>` : `<span class="dim">עוד לא</span>`;
    return `<div class="${g.today ? "td" : ""}"><small>${dLbl(g.date)}</small><span dir="ltr">${g.home ? "" : "@"}${esc(g.opp)}</span>${body}</div>`; }).join("");
  const wkBox = wk ? `<h6>המשחקים השבוע <span>הציון מול התחזית</span></h6><div class="cd-wk">${wk}</div>` : "";
  // injury and the latest word on him: Sleeper's status, ESPN's report and return date, ESPN headlines with his name (Nati, 13.11.2026)
  const ei = espnInjOf(id), dTo = ei && ei.ret ? Math.round((dObj(ei.ret).getTime() - dObj(todayUS()).getTime()) / DAY) : null;
  const est = ei ? (ESPN_ST[ei.status] || [ei.status, "q"]) : null;
  const heads = (NEWS.news || []).filter(a => `${a.headline || ""} ${a.description || ""}`.includes(p.n)).slice(0, 2);
  const injBox = (inj || ei) ? `<h6>פציעה ועדכון אחרון <span>${ei && ei.date ? `ESPN · עודכן ${agoTxt(ei.date)}` : "Sleeper"}</span></h6>
    <div class="cd-inj ${(inj && isOut(inj)) || (est && est[1] === "out") ? "out" : "q"}">
      <div class="cd-inj-h"><span class="chip ${(inj && isOut(inj)) || (est && est[1] === "out") ? "red" : "amb"}">${esc(est ? est[0] : injTxt(inj))}</span>${(inj && inj.part) || (ei && ei.type) ? `<span>${esc((inj && inj.part) || ei.type)}</span>` : ""}<span class="sp"></span>
        ${ei && ei.ret ? `<b>${xi("clock", 13)} ${esc(retTxt(ei.ret))}</b><small>${dTo <= 0 ? "היום" : dTo === 1 ? "מחר" : `בעוד ${dTo} ימים`}</small>` : `<small>אין תאריך חזרה</small>`}</div>
      ${ei && (ei.long || ei.short) ? `<p dir="ltr">${esc(ei.short || ei.long)}</p>${ei.long && ei.short && ei.long !== ei.short ? `<details><summary>הדיווח המלא</summary><p dir="ltr">${esc(ei.long)}</p></details>` : ""}` : inj && inj.note ? `<p dir="auto">${esc(inj.note)}</p>` : ""}</div>`
    : `<h6>פציעה ועדכון אחרון</h6><div class="cd-inj ok"><span>${ESPN.inj ? "בריא · לא ברשימת הפצועים" : "טוען את דוח הפציעות"}</span></div>`;
  const newsBox = heads.length ? `<div class="cd-news">${heads.map(a => `<a href="${esc(((a.links || {}).web || {}).href || "#")}" target="_blank" rel="noopener" dir="ltr">${esc(a.headline)}<time>${agoTxt(a.published)}</time></a>`).join("")}</div>` : "";
  if (dlg.dataset.pid !== id) delete dlg.dataset.injDone;
  if (!ESPN.inj || !NEWS.news) Promise.all([loadEspnInjuries(), loadNews()]).then(() => { if (dlg.open && ESPN.inj && dlg.dataset.pid === id && !dlg.dataset.injDone) { dlg.dataset.injDone = "1"; openCardSeason(id); } });
  if (dlg.dataset.pid !== id || !dlg.open) CARDALL = false;
  dlg.dataset.pid = id;
  dlg.classList.toggle("all", CARDALL);
  const av = Math.round((p.av ?? 0.85) * 100), avc = av >= 85 ? "good" : av >= 70 ? "amb" : "bad";
  $("cardBody").innerHTML = `
    <div class="cd-top">
      <div class="cd-h">${pfr(id, 112, 112, team)}
        <div class="cd-identity"><div class="cd-nm">${esc(p.n)}<span class="cd-vmini n">${f1(val)}</span></div>
          <div class="cd-meta">${team && team !== "FA" ? tlI(team) : ""}${sub}</div><div class="cd-chips">${chips}<button class="cd-star${isStar(id) ? " on" : ""}" type="button" aria-pressed="${isStar(id)}" onclick="toggleStar('${id}')">${xi("star", 13)}${isStar(id) ? "במעקב" : "למעקב"}</button></div></div>
        <button class="cd-x" type="button" aria-label="סגירה" onclick="$('card').close()">${IC.x}</button></div>
      <div class="cd-hero">
        <div class="cd-hv"><small>ערך נעילה ל־3 משחקים</small><span class="n">${f1(val)}</span>${gap}</div>
        <div class="cd-strip">
          <div><small>נק׳ למשחק העונה</small><span class="n">${formOf(p).n?f1(formOf(p).fc):"—"}</span></div>
          <div><small>שיא העונה</small><span class="n">${formOf(p).n?f1(Math.max(...formOf(p).scores)):"—"}</span></div>
          <div><small>הופעות העונה</small><span class="n">${formOf(p).n}</span></div>
          <div><small>דקות למשחק העונה</small><span class="n">${formOf(p).n?f1(formOf(p).minAll):"—"}</span></div>
          <div><small>עונה שעברה</small><span class="n">${p.fpgL ? f1(p.fpgL) : "—"}</span><em>${p.gpL || 0} משחקים</em></div>
          <div><small>ADP · דירוג מודל</small><span class="n"><bdi dir="ltr">${p.adp ? f1(p.adp) : "—"} · ${p.rk ?? "—"}</bdi></span></div></div></div></div>
    <div class="cd-tabs" role="tablist">${[["sum", "סיכום"], ["games", "משחקים"], ["proj", "תחזית"]].map(([k, t]) => `<button role="tab" data-k="${k}" class="${k === CARDT ? "on" : ""}" onclick="cardTab('${k}')">${t}</button>`).join("")}</div>
    <div class="cd-sumwrap"><div class="cd-injw">${injBox}${newsBox}</div>${wkBox}<div id="cdSum"></div></div>
    <div class="cd-body paper">
      <section class="cd-c" data-p="games"><div id="cdHist"></div></section>
      <section class="cd-c" data-p="proj">
        <div class="cd-wkd"><div class="cd-injw">${injBox}${newsBox}</div>${wkBox}</div>
        ${parts.length ? `<h6>מאיפה הנקודות <span>תחזית למשחק</span></h6><div>${bd}</div>` : ""}
        <h6>שורה סטטיסטית למשחק</h6>
        <div class="cd-table-scroll"><table class="cd-t"><tr><th></th><th class="num">נק'</th><th class="num">ריב'</th><th class="num">אס'</th><th class="num">חט'</th><th class="num">חס'</th><th class="num">איב'</th><th class="num">3</th><th class="num">דק'</th></tr>${line("תחזית", p.pl)}${line("עונה שעברה", p.ll, true)}</table></div>
        ${calcHtml(p)}</section></div>`;
  if (!dlg.open) dlg.showModal();
  dlg.setAttribute("tabindex", "-1"); dlg.focus({preventScroll: true});     // the first button would take the focus ring
  cardLog(p);
}
// the game log, pulled from Sleeper when the card opens: this season or last
let cardLogRequest = 0;
// every game of the season in full (28.12.2026): the table takes the whole card, with the shooting columns
let CARDALL = false;
function cardAll(on){
  CARDALL = on; $("card").classList.toggle("all", on);
  cardLog(PMAP.get(CARDH.pid), CARDH.season).then(() => { const b = $("cdHist")?.querySelector(".cd-more"); if (b) b.focus({preventScroll: true}); });
}
async function cardLog(p, season){
  const request = ++cardLogRequest;
  const box = $("cdHist"), sumBox = $("cdSum");
  if (!box) return;
  const cur = String((SEA.d && SEA.d.season) || new Date().getFullYear()), prev = String(+cur - 1);
  CARDH.pid = p.id;
  box.innerHTML = `<div class="cd-skel"></div>`;
  const logs = await Promise.allSettled([playerLog(p.id, cur), playerLog(p.id, prev)]);
  if (request !== cardLogRequest || CARDH.pid !== p.id || !$("card").open) return;
  const [now, last] = logs.map(r => r.status === "fulfilled" ? r.value.filter(g => !ASOF || g.date < ASOF) : null);
  const sel = season || (now?.length || !last?.length ? cur : prev), games = sel === cur ? now : last;
  CARDH.season = sel;
  const head = `<h6>היסטוריית נקודות <span>בניקוד של הליגה</span><span class="sp"></span><span class="seg">${[[cur, `העונה (${now?.length ?? "?"})`], [prev, `עונה שעברה (${last?.length ?? "?"})`]].map(([s, t]) =>
    `<button class="${s === sel ? "on" : ""}" onclick="cardLog(PMAP.get('${p.id}'), '${s}')">${t}</button>`).join("")}</span></h6>`;
  if (!games) { box.innerHTML = head + '<p class="dim">נתוני העונה הזו לא התקבלו מ־Sleeper.</p>'; if (sumBox) sumBox.textContent = "נתוני העונה הזו לא התקבלו"; return; }
  if (!games.length) { box.innerHTML = `${head}<p class="dim" style="margin:10px 0 0">${sel === cur ? "עוד לא שיחק העונה." : "לא שיחק בעונה הזאת."}</p>`; if (sumBox) sumBox.innerHTML = ""; return; }
  const fps = games.map(g => g.fp), avg = mean(fps), isCur = sel === cur && p.fpg, ref = isCur ? p.fpg : avg;
  const tp = Math.max(...fps, ref) || 1, best = Math.max(...fps), above = fps.filter(v => v >= ref).length;
  const wd = s => `${WD[dObj(s).getUTCDay()]}' ${dObj(s).getUTCDate()}.${dObj(s).getUTCMonth() + 1}`;
  // orange: at or above the forecast (the best game darker), grey: below it
  const bars = games.map(g => `<i class="${g.fp === best ? "top" : g.fp >= ref ? "up" : ""}" style="height:${Math.max(3, g.fp / tp * 100).toFixed(1)}%" title="${wd(g.date)} · ${g.away ? "@" : "vs "}${esc(g.opp)} · ${f1(g.fp)}"></i>`).join("");
  const refTxt = isCur ? `תחזית קדם־העונה (${f1(ref)})` : `הממוצע (${f1(ref)})`;
  const chart = `<div class="cd-chart" style="--g:${games.length > 12 ? 4 : games.length > 6 ? 10 : 24}px"><div class="cd-bars">${bars}</div><span class="cd-ref" style="bottom:calc(22px + (100% - 28px) * ${(ref / tp).toFixed(3)})" title="${refTxt}"></span>
    <div class="cd-ax"><span>${wd(games[0].date)}</span><span>קו מקווקו = ${refTxt}</span><span>${wd(games[games.length - 1].date)}</span></div></div>`;
  const stripOf = () => `<div class="cd-sum"><div><small>ממוצע</small><span class="n">${f1(avg)}</span></div><div><small>הכי טוב</small><span class="n">${f1(best)}</span></div><div><small>משחקים</small><span class="n">${games.length}</span></div><div><small>${isCur ? "ברף קדם־העונה ומעלה" : "מעל הממוצע"}</small><span class="n ${above / games.length >= 0.5 ? "good" : "amb"}">${above}/${games.length}</span></div>${predictions.size ? `<div class="hide-sm" title="שחזור על ${predictions.size} משחקים עד אתמול: כמה התחזית טעתה בממוצע במשחק. קדם־עונה: ${f1(preErr)}"><small>טעות התחזית למשחק</small><span class="n">${f1(modErr)}</span></div>` : ""}</div>`;
  const predictions = new Map();
  let review = "", modErr = 0, preErr = 0;
  if (isCur) {
    const history = [];
    let modelError = 0, baselineError = 0;
    for (const g of games) {
      if (g.date >= todayUS()) continue;
      const {m} = blendM(p.fpg, p.sd || 4, p.pl, history);
      predictions.set(g, m);
      modelError += Math.abs(m - g.fp);
      baselineError += Math.abs(p.fpg - g.fp);
      history.push(gameOf(g.fp, g.s.sp, g.s, g.date));
    }
    modErr = modelError / (predictions.size || 1); preErr = baselineError / (predictions.size || 1);
    if (predictions.size) review = `<div class="cd-review"><b>דיוק בנקודות פנטזי</b><p>טעות ממוצעת במשחק · מודל לומד <strong>${f1(modelError / predictions.size)}</strong> · קדם־עונה <strong>${f1(baselineError / predictions.size)}</strong></p><small>שחזור על ${predictions.size} משחקים עד אתמול. לכל משחק חושבה תחזית לפי המשחקים שקדמו לו ובסיס התחזית שזמין היום.</small></div>`;
  }
  // the next games of his team, on top of the log (Nati, 14.11.2026): to pick him up for a given day.
  // The forecast is the learned one from all his games so far (blendM); the tip-off time in Israel when ESPN's day is loaded
  const team = teamOf(p.id), today = todayUS(), played = new Set(games.map(g => g.date));
  const nextG = sel === cur && team && team !== "FA" && SEA.sch ? SEA.sch.games.filter(g => (g.home.team === team || g.away.team === team) && g.date >= today && g.status !== "complete" && !played.has(g.date)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 1) : [];
  await Promise.all(nextG.map(g => loadDay(g.date, 30 * 60e3).catch(() => null)));
  if (request !== cardLogRequest || CARDH.pid !== p.id || !$("card").open) return;
  let nextFc = p.fpg || 0;
  if (isCur) { const h = []; games.forEach(g => { if (g.date < today) h.push(gameOf(g.fp, g.s.sp, g.s, g.date)); }); nextFc = blendM(p.fpg, p.sd || 4, p.pl, h).m; }
  const ilT = ms => new Date(ms).toLocaleTimeString("he-IL", {timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit"});
  const injN = injOf(p.id), outN = injN && isOut(injN);
  const nextRows = nextG.slice().reverse().map((g, k, a) => { const home = g.home.team === team, opp = home ? g.away.team : g.home.team, tp = tipOf(team, g.date), first = k === a.length - 1;
    return `<tr class="cdnx${first ? " cdnx1" : ""}"><td>${wd(g.date)}${first ? ` <span class="nxt">${g.date === today ? "היום" : "הבא"}</span>` : ""}</td><td dir="ltr">${home ? "" : "@"}${esc(opp)}</td><td colspan="4" class="dim">${tp && tp.t ? `${ilT(tp.t)} שעון ישראל` : ""}${outN ? `${tp && tp.t ? " · " : ""}<span class="bad">${esc(injTxt(injN))}</span>` : ""}</td><td class="hide-sm"></td><td class="hide-sm"></td><td class="hide-sm"></td>${isCur ? `<td class="num">${f1(nextFc)}</td>` : ""}<td class="num dim">עוד לא</td></tr>`; }).join("");
  // the rows that fit without a scroll: nine with the games still to come; the rest one press away
  const fit = Math.max(5, 9 - nextG.length), more = games.length > fit, sh = (a, b) => `<td class="num xt"><bdi dir="ltr">${a || 0}/${b || 0}</bdi></td>`;
  const strip = stripOf(), rows = (CARDALL ? "" : nextRows) + (CARDALL ? games.slice() : games.slice(-fit)).reverse().map(g => { const st = g.s, c = g.fp >= ref * 1.15 ? "hi" : g.fp <= ref * 0.8 ? "lo" : "", score = `<td class="num sc2 ${c}"><b>${f1(g.fp)}</b></td>`;
    return `<tr><td>${wd(g.date)}</td><td dir="ltr">${g.away ? "@" : ""}${esc(g.opp)}</td>${CARDALL ? score : ""}<td class="num">${Math.round(g.min)}</td>${["pts", "reb", "ast"].map(k => `<td class="num">${st[k] || 0}</td>`).join("")}<td class="num hide-sm">${st.stl || 0}</td><td class="num hide-sm">${st.blk || 0}</td><td class="num hide-sm">${st.to || 0}</td>${CARDALL ? `${sh(st.fgm, st.fga)}${sh(st.tpm, st.tpa)}${sh(st.ftm, st.fta)}<td class="num xt"><bdi dir="ltr">${st.plus_minus > 0 ? "+" : ""}${st.plus_minus ?? "—"}</bdi></td>` : ""}${isCur ? `<td class="num">${predictions.has(g) ? f1(predictions.get(g)) : "—"}</td>` : ""}${CARDALL ? "" : score}</tr>`; }).join("");
  box.innerHTML = `${head}${CARDALL ? "" : chart}${strip}${CARDALL ? "" : `<div class="cd-rv">${review}</div>`}
    <div class="cd-log"><table class="cd-t"><tr><th>תאריך</th><th>יריב</th>${CARDALL ? '<th class="num">פנטזי</th>' : ""}<th class="num">דק'</th><th class="num">נק'</th><th class="num">ריב'</th><th class="num">אס'</th><th class="num hide-sm">חט'</th><th class="num hide-sm">חס'</th><th class="num hide-sm">איב'</th>${CARDALL ? '<th class="num xt">שדה</th><th class="num xt">שלשות</th><th class="num xt">עונשין</th><th class="num xt">+/−</th>' : ""}${isCur ? '<th class="num">צפי משוחזר</th>' : ""}${CARDALL ? "" : '<th class="num">בפועל</th>'}</tr>${rows}</table></div>
    ${more || CARDALL ? `<button class="cd-more" type="button" aria-expanded="${CARDALL}" onclick="cardAll(${!CARDALL})">${CARDALL ? "חזרה לכרטיס" : `כל ${games.length} המשחקים בהרחבה`}</button>` : ""}`;
  // the phone's summary tab: the same numbers without the table
  if (sumBox) sumBox.innerHTML = `${strip.replace("cd-sum", "cd-sum cd-sum3")}${chart.replace("cd-chart", "cd-chart cd-mini")}`;
}

// takes "מחכה" or "פספסתי" back, here and on the phone
function unwaitLock(key){ takeBack(key); save(); refreshAlerts(); rerenderSeason(); }
// ---------- a decision and what it did (23.12.2026, Nati: "it isn't clear that it was pressed, the model doesn't react") ----------
// Every press on the locks screen goes through wAct: the week is measured before and after it, the line on top says what was
// saved and what it changed, with one undo, and the next task takes its place.
const WJ = {last: null, sel: null};
const pctW = v => v == null ? "·" : v > 0.99 ? "מעל 99%" : v < 0.01 ? "פחות מ-1%" : `${Math.round(v * 100)}%`;
function wSnap(){ const X = seasonState(); return X && X.me ? {exp: X.me.exp, cur: X.me.cur, win: X.op ? winP(X.me, X.op) : null} : null; }
function wAct(kind, id){
  const X = seasonState(); if (!X?.myR) return;
  const w = X.D.week, x = X.me.st.find(y => y && y.id === id), key = x ? `lock|${w}|${id}|${x.lastDate}` : id, nm = x ? x.p.n : "";
  const a = wSnap(), alert = ALR.list.find(y => y.id === id);
  let t = "", undo = null;
  if (kind === "lock") { if (!x || x.locked) return; const fp = x.lastFp; toggleLock(id, x.lastDate); t = `${nm} נעול על ${f1(fp)}`; undo = ["unlock", id]; }
  else if (kind === "unlock") { if (!x || !(x.locked || x.unconf)) return; if (x.locked) toggleLock(id); else dropPress(id); t = `הנעילה של ${nm} בוטלה`; }
  else if (kind === "wait" || kind === "miss") { if (!x?.lastDate) return; skipLock(key, kind === "wait" ? 1 : 0); t = kind === "wait" ? `${nm}: מחכים למשחק הבא` : `${nm}: ${f1(x.lastFp)} סומן כפספוס`; undo = ["unwait", id]; }
  else if (kind === "unwait") { if (!x) return; unwaitLock(key); t = `${nm}: הבחירה בוטלה`; }
  else if (kind === "drop") { dropPress(id); t = `${nm}: הסימון ירד, הוא שוב פתוח`; }
  else if (kind === "done" || kind === "no") {
    const P = X.plan;
    if (kind === "no") (S.swapNo = S.swapNo || {})[id] = Date.now(); else if (S.swapNo) delete S.swapNo[id];
    ackAlert(id); t = kind === "no" ? "ההרכב נשאר כמו שהוא" : id.startsWith("swap|") ? `ההרכב עודכן: ${P.ins.map(y => surname(y.p.n)).join(", ")} בפנים` : `סומן כבוצע: ${alert ? strip(alert.title) : ""}`; undo = ["back", id];
  }
  else if (kind === "back") { unackAlert(id); t = "המשימה חזרה לרשימה"; }
  WJ.last = {t, a, b: wSnap(), undo}; WJ.sel = null;
  renderWatch();
}
function wPick(id){ WJ.sel = id; renderWatch(); }
function wClose(){ WJ.last = null; renderWatch(); }
// ---------- "מה לשים לב" (rebuilt 25.11.2026, Nati: "לאפיין מחדש באופן נכון ומוסיף, ובלי הרווחים") ----------
// What needs you this week, in the order it comes due: the next decision on top with its reason, every open starter in
// one table by when his decision is due (an injury and its "if he misses" bar inside his row, not in a block of its own),
// what to fix in the lineup before the next slate, the pick-ups that pay this week, and free players whose minutes rise
// while a teammate is out. Rows of the 12-column grid always add up to 12, so no block stands beside empty space.
// The injuries themselves live in "שחקנים ופציעות".
const untilTxt = ms => {
  const m = Math.round((ms - Date.now()) / 60000);
  if (m <= 0) return "עכשיו";
  if (m < 60) return `בעוד ${m} דק׳`;
  const h = Math.floor(m / 60);
  if (h < 24) return `בעוד ${h} ש׳${h < 3 && m % 60 >= 5 ? ` ו-${m % 60} דק׳` : ""}`;
  const d = Math.round(h / 24);
  return d === 1 ? "מחר" : `בעוד ${d} ימים`;
};
function renderWatch(){
  const out = $("xWatch");
  startSeasonTimer();
  if (xGate(out)) return;
  const X = seasonState();
  if (!X?.myR) { out.innerHTML = `<section class="blk s12"><p class="mut">הקבוצה שלך לא נמצאה בליגה הזאת.</p></section>`; return; }
  const {me, plan, Wm} = X, html = [ptabsHtml("watch")];
  html.push("");       // the view bar: filled below, once the tasks are counted
  const sgn = v => `${v >= 0 ? "+" : "−"}${f1(Math.abs(v))}`;
  const st = me.st.filter(Boolean), stIds = new Set(st.map(x => x.id));
  const live = x => x.g.some(g => g.live);
  const nextTip = x => x.left.length ? tipAt(x.team, x.left[0].date) : Infinity;
  // every starter still open this week: playing now first, then by his next tip-off
  const open = st.filter(x => !x.locked && (x.left.length || live(x))).sort((a, b) => (live(b) - live(a)) || (nextTip(a) - nextTip(b)));
  const nLocked = st.filter(x => x.locked).length, nDone = st.filter(x => !x.locked && !x.left.length && !live(x)).length;
  const whenTxt = x => { if (live(x)) return "משחק עכשיו"; const g = x.left[0], t = tipOf(x.team, g.date); return t && t.t ? ilTime(t.t) : dLbl(g.date); };
  const vsTxt = x => { const g = x.left[0] || x.g.find(y => y.live); return g ? `מול <bdi dir="ltr">${esc(g.opp)}</bdi>` : ""; };
  // the bar of the decision: lock the latest score from thr up; one who hasn't played yet gets the bar after his next game
  const barOf = x => x.lastFp != null ? x.thr : x.thrNext;
  const dec = x => live(x) ? {k: "live", t: "משחק עכשיו"} : x.uncertain || x.pending ? {k: "chk", t: "לבדוק ב-Sleeper"}
    : x.act === "lock" ? {k: "lock", t: "לנעול"} : x.act === "wait" ? {k: "wait", t: "לחכות"}
    : x.act === "out" ? {k: "out", t: "להוציא מההרכב"} : x.act === "ahead" ? {k: "ahead", t: x.benchFp != null ? "שיחק מהספסל, לא נספר" : "עוד לא שיחק"} : {k: "", t: ""};
  // the buttons of a row (23.12.2026): only where there is something to decide. Under the bar waiting is the default and needs
  // no press, so only "נעלתי" is offered; over it "נעלתי" or "מחכה"; once his next game is on, only "פספסתי" (30.11.2026).
  const say = (k, id, t, cls = "", ic = "", tip = "") => `<button type="button" class="btn ${cls}" onclick="wAct('${k}','${id}')"${tip ? ` title="${esc(tip)}"` : ""}>${ic ? xi(ic, 13) : ""}${t}</button>`;
  const picked = (t, k, id, cls = "") => `<span class="wpk ${cls}">${xi("check", 13)}${t}</span>${k ? say(k, id, "ביטול", "un") : ""}`;
  const choice = x => {
    let h = "";
    if (x.locked) h = x.conf ? `<span class="wpk lk">${xi("lock", 13)}מאושר</span>` : picked("סימנת נעול", "unlock", x.id, "lk");
    else if (x.pass) h = picked(x.pass === "miss" ? "פספסתי" : "מחכה", "unwait", x.id, x.pass === "miss" ? "ms" : "");
    else if (x.lastFp == null || !x.lastDate) return "";
    else if (live(x)) h = x.act === "lock" ? say("miss", x.id, "פספסתי", "ms", "", "לא הספקתי לנעול לפני המשחק. נשמר לסיכום הנעילות") : "";
    else if (x.act === "lock") h = say("lock", x.id, "נעלתי", "lk", "lock") + say("wait", x.id, "מחכה", "wt");
    else h = say("lock", x.id, "נעלתי", "wt", "lock", "ההמלצה היא לחכות. אם נעלת ב-Sleeper, מסמנים כאן");
    return h ? `<div class="wlk">${h}</div>` : "";
  };
  const decChip = d => d.k ? `<span class="wrec ${d.k}"><i></i>${d.t}</span>` : "";
  // an injured starter who already scored: the bar if he plays all his games and the bar if he misses one (the old "פציעות בהרכב")
  const ifMiss = x => { if (!x.inj || x.lastFp == null || !x.left.length) return null; const miss = x.V[Math.max(0, x.left.length - 1)], fit = x.V[x.left.length]; return {miss, fit, flip: x.lastFp >= miss && x.lastFp < fit}; };
  // what to do after his next game: the part of the plan that a "wait" is waiting for
  const after = x => x.liveNow ? `צפי במשחק <span class="n">${f1(x.liveNow.exp)}</span>${x.locked || x.thrNext == null ? "" : ` · לנעול מ-<span class="n">${f1(x.thrNext)}</span>`}` : !x.left.length ? "" : x.left.length === 1 ? "המשחק האחרון שלו ייספר לבד" : x.thrNext != null ? `הבא: לנעול מ-<span class="n">${f1(x.thrNext)}</span>` : "";

  // ---- 1. what to do now: one task at a time, by its deadline; every press brings the next one ----
  const wk = ALR.list.filter(a => a.pri === 1 && /^(lock|conf|empty|out|nog|fin|swap)\|/.test(a.id));
  // cleared from the bell is not done: a lock is closed by a choice, the rest by their own button
  const closed = a => { const x = /^(lock|conf)\|/.test(a.id) && st.find(y => y.id === a.pid); return x ? !!x.pass : !!ackOf()[a.id] && !S.cleared?.[a.id]; };
  if (WJ.last?.undo?.[0] === "unlock" && !st.some(x => x.id === WJ.last.undo[1] && x.locked)) WJ.last = null;
  const tasks = wk.filter(a => !closed(a) && !(a.due && a.due.live)).sort((a, b) => (a.due ? a.due.t : 9e15) - (b.due ? b.due.t : 9e15));
  const marked = wk.filter(a => closed(a) && !/^(lock|conf)\|/.test(a.id));
  const cur = tasks.find(a => a.id === WJ.sel) || tasks[0] || null, h = cur && cur.pid ? st.find(x => x.id === cur.pid) : null;
  if (WJ.last) {
    const {t, a, b, undo} = WJ.last, dx = a && b ? b.exp - a.exp : 0, win = a && b && a.win != null && pctW(a.win) !== pctW(b.win);
    html.push(`<section class="wdone s12" data-pt="dec" role="status">${xi("check", 18)}<div><b>${esc(t)}</b><small>${a && b && (Math.abs(dx) >= 0.05 || win)
      ? `הצפי שלך: <span class="n">${f1(a.exp)}</span> ← <span class="n">${f1(b.exp)}</span>${win ? ` · הסיכוי לנצח: ${pctW(a.win)} ← ${pctW(b.win)}` : a.win != null ? ` · הסיכוי לנצח נשאר ${pctW(b.win)}` : ""}` : "הצפי לשבוע לא השתנה"}</small></div>
      ${undo ? `<button type="button" class="btn" onclick="wAct('${undo[0]}','${esc(undo[1])}')">ביטול</button>` : ""}<button type="button" class="btn g" onclick="wClose()">סגירה</button></section>`);
  }
  const face = x => `<div class="whp"><img src="${PF(x.id)}" alt="" onerror="this.style.visibility='hidden'">${tlI(x.team)}</div>`;
  const pl = x => `<span class="wpi">${hsI(x.id, 30)}<b>${esc(surname(x.p.n))}</b><span class="n">${f1(stIds.has(x.id) ? x.exp : plan.worth(x) ?? x.exp)}</span></span>`;
  if (cur) {
    const kind = cur.id.split("|")[0], due = cur.due ? `עד ${esc(cur.due.txt)} · ${untilTxt(cur.due.t)}` : "";
    const head = `<small class="wk">${tasks.length > 1 ? `${tasks.indexOf(cur) + 1} מתוך ${tasks.length} · ` : ""}${due || "לסדר השבוע"}</small>`;
    let body;
    if (kind === "lock" && h) {
      const o = lockOutcomes(h, me, X.op), im = ifMiss(h), n = h.left.length;
      const opt = (k, ic, t, v, l, rec) => `<button type="button" class="wopt ${k}${rec ? " rec" : ""}" onclick="wAct('${k}','${h.id}')"><span class="t">${ic ? xi(ic, 15) : ""}${t}${rec ? `<em>${rec}</em>` : ""}</span><span class="n">${f1(v.x)}</span><small>${l}</small>${v.win != null ? `<small>סיכוי לנצח <b>${pctW(v.win)}</b></small>` : ""}</button>`;
      body = `${face(h)}<div class="wht">${head}<b>לנעול את ${pName(h)}?</b><p>${f1(h.lastFp)} ביד, והסף הוא ${f1(h.thr)}. ${n === 1 ? "נשאר לו משחק אחד" : `נשארו לו ${n} משחקים`}, הקרוב ${vsTxt(h)}.${h.inj ? ` <span class="chip ${isOut(h.inj) ? "red" : "amb"}">${esc(injTxt(h.inj))}</span>` : ""}</p><small>נועלים ב-Sleeper ואז מסמנים כאן.${im && !im.flip && h.inj ? ` אם יחמיץ את הבא, הסף יורד ל-${f1(im.miss)}.` : ""}</small></div>
        <div class="wopts">${opt("lock", "lock", "נעלתי", o.lock, "בטוח עד סוף השבוע", o.lock.x - o.wait.x < 1 ? "כמעט שקול" : "מומלץ")}${opt("wait", "", "מחכה", o.wait, h.k ? `צפי. ${Math.round(o.beat * 100)}% לעבור ${f1(h.lastFp)}` : "לא צפוי לשחק שוב השבוע", false)}</div>`;
    } else if (kind === "conf" && h) {
      body = `${face(h)}<div class="wht">${head}<b>${pName(h)} עדיין פתוח ב-Sleeper</b><p>${cur.body}</p></div><div class="whd">${say("lock", h.id, "נעלתי עכשיו", "lk", "lock")}${say("drop", h.id, "לא נעלתי", "wt")}</div>`;
    } else if (kind === "swap") {
      body = `<div class="wht">${head}<b>${cur.title}</b><p>${plan.gain >= 0.05 ? `ההחלפה מוסיפה <span class="n">${sgn(plan.gain)}</span> לצפי השבוע${X.op ? `, והסיכוי לנצח ${(p => pctW(p[0]) === pctW(p[1]) ? `נשאר ${pctW(p[0])}` : `עולה מ-${pctW(p[0])} ל-${pctW(p[1])}`)([winP(me, X.op), winP({exp: me.exp + plan.gain, v: me.v}, X.op)])}` : ""}.` : "משחק מהספסל לא נספר ואי אפשר לנעול אותו."}</p><small>מחליפים ב-Sleeper ואז מסמנים כאן.</small></div>
        <div class="wln"><small>להכניס</small><div>${plan.ins.map(pl).join("")}</div><small>להוציא</small><div>${plan.outs.map(pl).join("") || `<span class="dim">משבצת ריקה</span>`}</div></div>
        <div class="whd">${say("done", esc(cur.id), "החלפתי", "lk", "check")}${say("no", esc(cur.id), "משאיר ככה", "wt")}</div>`;
    } else body = `${h ? face(h) : ""}<div class="wht">${head}<b>${cur.title}</b><p>${cur.body}</p></div><div class="whd">${say("done", esc(cur.id), "טיפלתי", "lk", "check")}</div>`;
    html.push(`<section class="blk s12 wnow ${kind}" data-pt="dec" data-dv="mine" aria-label="מה לעשות עכשיו"><div class="bh"><h2>מה לעשות עכשיו</h2></div><div class="wtask">${body}</div>
      ${tasks.length > 1 ? `<div class="wq"><small>כל המשימות</small>${tasks.map(a => `<button type="button" class="${a === cur ? "on" : ""}" aria-pressed="${a === cur}" onclick="wPick('${esc(a.id)}')">${xi(a.ic, 14)}${a.title}</button>`).join("")}</div>` : ""}</section>`);
  } else {
    const wait = open.filter(x => !live(x)), nx = wait[0];
    html.push(`<section class="blk s12 wnow calm" data-pt="dec" data-dv="mine" aria-label="מה לעשות עכשיו"><div class="wtask"><span class="wcalm">${xi("check", 24)}</span><div class="wht"><b>${open.length ? "אין מה לעשות עכשיו" : "כל הפותחים נעולים או סיימו"}</b>
      <p>${open.length ? `אין ציון ששווה לנעול${plan && plan.ins.length ? "" : ", וההרכב מסודר"}.${nx ? ` הבדיקה הבאה אחרי המשחק של ${esc(surname(nx.p.n))}, ${esc(whenTxt(nx))}. בטבלה רשום מאיזה ציון לנעול כל אחד.` : " מחכים לסוף המשחקים שרצים עכשיו."}` : `${nLocked} נעולים${nDone ? ` · ${nDone} סיימו את השבוע` : ""}.`}</p></div></div></section>`);
  }
  const sw = me.swapped, nmOf = ids => ids.map(id => esc(surname(pOf(id).n))).join(", ");
  if (sw) marked.push({id: sw.id, title: `${nmOf(sw.ins)} בהרכב${sw.outs.length ? ` במקום ${nmOf(sw.outs)}` : ""}`});
  if (marked.length) html.push(`<section class="wmark s12" data-pt="dec" aria-label="מה שסימנת">${marked.map(a => `<div>${xi("check", 14)}<span>${S.swapNo?.[a.id] ? "החלטת להשאיר" : "סימנת כבוצע"}: ${a.title}${S.swapNo?.[a.id] ? "" : ". ירד מכאן כש-Sleeper יתעדכן"}</span><button type="button" class="btn un" onclick="wAct('back','${esc(a.id)}')">ביטול</button></div>`).join("")}</section>`);

  // ---- 2. every open starter with the plan after his next game, then the locked ones ----
  const inj = x => x.inj ? ` <span class="chip ${isOut(x.inj) ? "red" : "amb"}">${esc(injTxt(x.inj))}</span>` : "";
  const missNote = x => { const im = ifMiss(x); return !im || live(x) || x.pass ? "" : im.flip ? `<small class="wmiss on">אם יחמיץ: לנעול (סף ${f1(im.miss)})</small>` : ""; };
  const slotOf = x => SLOTS[me.st.indexOf(x)] || "";
  const decOf = x => x.pass === "wait" ? {k: "wait", t: "לחכות, כמו שבחרת"} : x.pass === "miss" ? {k: "wait", t: "לחכות למשחק הבא"} : x.unconf ? {k: "chk", t: "לא נעול ב-Sleeper"} : dec(x);
  const locks = st.filter(x => x.locked).sort((a, b) => (b.pts || 0) - (a.pts || 0));
  // what locking now is worth against waiting: the score in hand less what the games to come are worth
  const diff = x => { if (x.lastFp == null || live(x) || x.pass) return null; const o = lockOutcomes(x, me, X.op); return {d: x.lastFp - o.wait.x, a: o.wait.win, b: o.lock.win}; };
  const prow = x => { const thr = barOf(x);
    return `<div class="pfr wpr${x === h ? " hl" : ""}"><span class="pa">${hsI(x.id, 40)}${tlI(x.team)}</span><div class="tx"><b>${pName(x)}</b><small>${esc(whenTxt(x))} · ${vsTxt(x)} · נשארו ${x.left.length}${x.inj ? ` · ${esc(injTxt(x.inj))}` : ""}</small><small class="waf">${after(x)}</small>${missNote(x)}${choice(x)}</div>
      <div class="wpv">${decChip(decOf(x))}<small>${live(x) ? `<span class="n">${f1((x.g.find(g => g.live) || {}).fp || 0)}</span> עכשיו` : x.lastFp != null ? `<span class="n">${f1(x.lastFp)}</span> ביד${thr != null ? ` · סף <span class="n mdl">${f1(thr)}</span>` : ""}` : "עוד בלי ניקוד"}</small></div></div>`; };
  const plrow = x => `<div class="pfr wpr"><span class="pa">${hsI(x.id, 40)}${tlI(x.team)}</span><div class="tx"><b>${pName(x)}</b><small>${x.lockedOn ? `המשחק של ${dLbl(x.lockedOn)}` : ""}</small>${choice(x)}</div><div class="wpv"><span class="wrec"><i></i>נעול</span><small><span class="n">${f1(x.pts || 0)}</span></small></div></div>`;
  html.push(`<section class="blk s12 wdec ph-only" data-pt="dec" aria-label="הפותחים שלך השבוע"><div class="bh"><h2>הפותחים שלך השבוע</h2><span class="meta">${open.length} פתוחים · ${nLocked} נעולים${nDone ? ` · ${nDone} סיימו` : ""}</span></div>
    ${open.length || locks.length ? `<div class="plist">${open.map(prow).join("")}${locks.map(plrow).join("")}</div>` : `<p class="wok">${xi("check", 16)}כל הפותחים סיימו את השבוע.</p>`}
    <div class="note">סף = הניקוד שמעליו נועלים, לפי המשחקים שנשארו לו. מתחת לסף לא צריך ללחוץ על כלום.</div></section>`);
  html[1] = dvHtml("watch", {mine: tasks.length || "", bn: me.bench.length + me.ir.length, vs: X.op ? `${X.op.nLocked}/${SLOTS.length}` : ""}, ["mine"],
    X.op ? `<span>צפי <b class="n mdl">${f1(me.exp)} : ${f1(X.op.exp)}</b></span><span>סיכוי לנצח <b class="n">${pctW(winP(me, X.op))}</b></span>` : "");

  html.push(...lockBoardHtml(X, {diff, dec: decOf, chip: decChip, after, miss: missNote, choice, when: whenTxt, cur: h, open, locks, done: st.filter(x => !x.locked && !open.includes(x)),
    sum: `${open.length} פתוחים · ${nLocked} נעולים${nDone ? ` · ${nDone} סיימו` : ""}`}));
  out.innerHTML = html.join("");
  applyPT(out, "watch");
}

// ---------- "שחקנים ופציעות" (Nati, 25.11.2026) ----------
// Every injury in one tab: yours (where he sits, what he misses this week, the IR), free key players coming back with when
// to pick them up (waivers take ~2 days), the openings an injury leaves for free teammates, and the injured on the other
// rosters, this week's opponent first. Moved here from the market (13.11) and the news (03.11). Red/amber = injury only.
const INJ = {more: false, u: ""};
const ijDays = r => Math.round((dObj(r).getTime() - dObj(todayUS()).getTime()) / DAY);
const ijWhen = d => d <= 0 ? "היום" : d === 1 ? "מחר" : `בעוד ${d} ימים`;
const ijDate = r => retTxt(r).replace("חזרה משוערת ", "");
function renderInj(){
  const out = $("xInj");
  startSeasonTimer();
  if (xGate(out)) return;
  const X = seasonState();
  if (!X || !X.myR) { out.innerHTML = `<section class="blk s12"><p class="mut">לא מצאתי את הקבוצה שלך בליגה הזאת.</p></section>`; return; }
  const {D, me, op, fa} = X, watch = new Set(S.faWatch || []), own = ownerMap(X), oppU = op ? op.uid : null;
  const stOf = e => ESPN_ST[e.status] || [e.status, "q"];
  const star = x => `<button type="button" class="star${watch.has(x.p.id) ? " on" : ""}" onclick="toggleWatch('${x.p.id}')" aria-label="מעקב" title="${watch.has(x.p.id) ? "להוריד ממעקב" : "למעקב"}">${xi("star", 15)}</button>`;

  // ---- 1. yours ----
  const irN = D.lg.settings.reserve_slots || 0, irFree = irN > me.ir.length;
  const mine = [...me.st, ...me.bench, ...me.ir].filter(Boolean).map(x => ({x, e: espnInjOf(x.id)}))
    .filter(o => o.x.inj || (o.e && o.e.status !== "Probable"))
    .map(o => { const e = o.e, out = isOut(o.x.inj) || (!!e && stOf(e)[1] === "out"); return Object.assign(o, {out, si: me.st.indexOf(o.x), ir: me.ir.includes(o.x), d: e && e.ret ? ijDays(e.ret) : null}); })
    .sort((a, b) => ((b.si >= 0) - (a.si >= 0)) || (b.out - a.out) || ((a.d ?? 99) - (b.d ?? 99)));
  const nOut = mine.filter(o => o.out).length;
  const dmS = d => { const t = String(d || "").slice(0, 10).split("-"); return t.length === 3 ? `${+t[2]}.${+t[1]}` : ""; };
  const mineCard = ({x, e, out, si, ir, d}) => {
    const lbl = x.inj ? injTxt(x.inj) : stOf(e)[0], ret = e && e.ret;
    const miss = out ? (e?.gameOnly && e.freshStatus ? Math.min(1,x.left.length) : ret ? x.left.filter(g => g.date < ret).length : null) : null;
    const ss = seasonSum(x.id), tp = x.left.length ? tipOf(x.team, x.left[0].date) : null;
    const act = si >= 0 && !x.locked && out && x.lastFp == null && x.left.length ? ["now", `להוציא מההרכב: כרגע הוא שווה 0 במשבצת ${SLOTS[si]}`]
      : out && !ir && irFree && (d == null || d > 6) ? ["", `יש מקום פנוי ב-IR (${me.ir.length} מתוך ${irN})`]
      : ir && d != null && d <= 3 ? ["", "חוזר בקרוב: לפנות לו מקום בסגל"]
      : si >= 0 && !x.locked && !out && x.left.length ? ["amb", `לבדוק את הסטטוס לפני ${tp && tp.t ? ilTime(tp.t) : dLbl(x.left[0].date)}`] : null;
    // one row a player: who and where | status and return | season average | this week | ESPN's word | what to do
    return `<article class="ijr ${out ? "out" : "q"}">
      <div class="ijh"><span class="pa">${hsI(x.id, 48)}${tlI(x.team)}</span><div class="tx"><b>${pName(x)}</b><small>${esc(x.team)} · ${(x.p.pos || []).join("/")} · ${si >= 0 ? `בהרכב (${SLOTS[si]})` : ir ? "ב-IR" : "בספסל"}${x.locked ? ` · נעול ${f1(x.pts || 0)}` : ""}</small></div></div>
      <div class="ijst"><span class="chip ${out ? "red" : "amb"}">${esc(lbl)}</span><small>${ret ? `חזרה משוערת <span class="n">${ijDate(ret)}</span> · ${ijWhen(d)}` : e?.reevaluation ? "ממתין לבדיקה חוזרת" : e?.gameOnly ? (e.freshStatus ? "דיווח לגבי המשחק הקרוב" : "הדיווח היה על משחק שעבר") : "אין תאריך חזרה עדכני"}</small>${e?.date ? `<small>דיווח ${dmS(e.date)}${e.rawReturn && !ret && !e.gameOnly ? ` · אומדן קודם ${esc(ijDate(e.rawReturn))}` : ""}</small>` : ""}</div>
      <div class="ijv"><small>ממוצע עונה</small><span class="n">${ss ? f1(ss.avg) : "·"}</span></div>
      <div class="ijv"><small>נשארו השבוע</small><span class="n">${x.left.length}<i>/${x.g.length}</i></span>${miss ? `<em>יחמיץ ${miss}</em>` : ""}</div>
      <p class="ijn" dir="ltr" lang="en">${e && e.short ? esc(e.short) : ""}</p>
      ${act ? `<div class="ija ${act[0]}">${xi(act[0] ? "alert" : "check", 14)}<span>${esc(act[1])}</span></div>` : `<div></div>`}</article>`;
  };
  const html = [ptabsHtml("inj", {mine: mine.length}), ""];
  const dm = d => { const t = String(d || "").slice(0, 10).split("-"); return t.length === 3 ? `${+t[2]}.${+t[1]}` : ""; };
  html.push(`<section class="blk s12" data-pt="mine" data-dv="mine" aria-label="הפצועים שלך"><div class="bh"><h2>הפצועים שלך</h2><span class="meta">${mine.length ? `${nOut} בחוץ · ${mine.length - nOut} בספק · ` : ""}IR ${me.ir.length} מתוך ${irN}</span></div>
    ${mine.length ? `<div class="ijcs">${mine.map(mineCard).join("")}</div>` : `<p class="wok">${xi("check", 16)}אין פצועים בסגל שלך כרגע.</p>`}
    <div class="note">סטטוס מ-Sleeper ומ-ESPN${ESPN.injSuccessAt ? ` · דוח ESPN התקבל ${agoTxt(new Date(ESPN.injSuccessAt).toISOString())}` : ""}${ESPN.injErr ? " · ניסיון הרענון האחרון נכשל" : ""}. <a href="https://www.nba.com/players/injury-report" target="_blank" rel="noopener">דוח NBA הרשמי למשחק הקרוב</a></div></section>`);

  // ---- 2. free key players coming back: when to pick them up ----
  const injuredFree = fa.list.map(x => ({x, e: espnInjOf(x.p.id), pm: PMAP.get(x.p.id) || {}}))
    .filter(o => o.x.inj && isOut(o.x.inj) && ((o.pm.fpg || 0) >= 17 || (o.pm.min || 0) >= 28));
  const backs = injuredFree.filter(o=>o.e?.ret).map(o=>({...o,d:ijDays(o.e.ret)})).sort((a,b)=>a.d-b.d);
  const uncertainBacks=injuredFree.filter(o=>!o.e?.ret).sort((a,b)=>b.x.val-a.x.val);
  const pickOn = d => { const t = new Date(dObj(todayUS()).getTime() + (d - 3) * DAY); return `${t.getUTCDate()}.${t.getUTCMonth() + 1}`; };
  const LANES = [["now", "להרים עכשיו", "חוזרים תוך 3 ימים", o => o.d <= 3], ["soon", "להרים בימים הקרובים", "חוזרים בעוד 4 עד 10 ימים", o => o.d > 3 && o.d <= 10], ["later", "לעקוב", "חוזרים בעוד יותר מ-10 ימים", o => o.d > 10]];
  const backRow = o => `<div class="ijb">${star(o.x)}<span class="pa">${hsI(o.x.p.id, 44)}${tlI(o.x.team)}</span><div class="tx"><b>${nameLink(o.x.p)}</b><small>${esc(o.x.team)} · ${(o.x.p.pos || []).join("/")} · <span class="n">${f1(o.pm.fpg || 0)}</span> למשחק</small>${o.e.short ? `<p dir="ltr" lang="en" title="${esc(o.e.short)}">${esc(o.e.short)}</p>` : ""}</div>
    <div class="ijd"><span class="n">${ijDate(o.e.ret)}</span><small>${ijWhen(o.d)}</small>${o.d > 3 && o.d <= 10 ? `<em>להרים ב-${pickOn(o.d)}</em>` : ""}</div></div>`;
  html.push(`<section class="blk s12" data-pt="back" data-dv="mine" aria-label="חוזרים מפציעה"><div class="bh"><h2>חוזרים מפציעה</h2><span class="meta">שחקני מפתח פנויים שבחוץ עכשיו · להרים 3 ימים לפני החזרה, כי waivers לוקח יומיים</span></div>
    <div class="ijl" style="--n:${Math.max(1, LANES.filter(L => backs.some(L[3])).length)}">${LANES.filter(L => backs.some(L[3])).map(([k, t, s, f]) => { const rows = backs.filter(f); return `<div class="ijlane ${k}"><div class="ijlh"><b>${t}</b><span class="n">${rows.length}</span><small>${s}</small></div>${rows.slice(0, 6).map(backRow).join("") || ""}${rows.length > 6 ? `<p class="ijnone">ועוד ${rows.length - 6}</p>` : ""}</div>`; }).join("")}</div>
    ${backs.length ? "" : `<p class="wok dim">אין כרגע שחקן מפתח פנוי שבחוץ עם תאריך חזרה.</p>`}${backs.length && !backs.some(LANES[0][3]) ? `<p class="ijnone">אין כרגע מי שחוזר בשלושת הימים הקרובים.</p>` : ""}
    ${uncertainBacks.length ? `<div class="iju"><b>מועד חזרה לא ידוע</b>${uncertainBacks.slice(0,12).map(o=>`<span class="ijuc${watch.has(o.x.p.id) ? " on" : ""}" title="${o.e?.reevaluation ? "ממתין לבדיקה חוזרת" : "אין תאריך עדכני"}${o.e?.date ? ` · דיווח ${dm(o.e.date)}` : ""}">${hsI(o.x.p.id,28)}<span>${nameLink(o.x.p)}<small>${o.e?.reevaluation ? "בדיקה חוזרת" : o.e?.date ? `דיווח ${dm(o.e.date)}` : "אין דיווח"}</small></span>${star(o.x)}</span>`).join("")}</div>` : ""}
    <div class="note">שחקן מפתח: 17 נקודות למשחק ומעלה או 28 דקות ומעלה בתחזית קדם העונה. אומדן ESPN ישן או בדיקה חוזרת מוצגים כצורך במעקב.</div></section>`);

  // ---- 3. openings: a 26+ minute player out, and the free teammates at his position ----
  const opps = [];
  Object.entries(SEA.pl || {}).forEach(([id, x]) => {
    if (!x.team || !isOut(injOf(id))) return;
    const p = PMAP.get(id); if (!p || (p.min || 0) < 26) return;
    const mates = fa.list.filter(f => f.team === x.team && !isOut(f.inj) && (f.p.pos || []).some(q => (p.pos || []).includes(q))).sort((a, b) => (b.dMin - a.dMin) || (b.val - a.val)).slice(0, 2);
    if (mates.length) opps.push({p, team: x.team, mates, e: espnInjOf(id), u: own.get(id)});
  });
  opps.sort((a, b) => b.p.min - a.p.min);
  const oppRow = o => `<div class="ijo"><div class="ijo1"><span class="pa">${hsI(o.p.id, 44)}${tlI(o.team)}</span><div class="tx"><b>${esc(o.p.n)}</b><small>${Math.round(o.p.min)} דק׳ למשחק · ${o.e && o.e.ret ? `חוזר ${ijDate(o.e.ret)}` : "בחוץ"}${o.u ? ` · ${o.u === MY_USER_ID ? "שלך" : esc(tName(D, o.u))}` : ""}</small></div></div>
    <span class="ijar">${xi("chev", 16)}</span>
    <div class="ijo2">${o.mates.map(m => `<button type="button" class="ijm" onclick="openCard('${m.p.id}')">${hsI(m.p.id, 34)}<span><b>${esc(surname(m.p.n))}</b><small>${m.dMin >= 2 ? `<span class="up">+${Math.round(m.dMin)} דק׳</span> · ` : ""}ערך <span class="n">${f1(m.val)}</span></small></span></button>`).join("")}</div></div>`;
  html.push(`<section class="blk s7" data-pt="opp" data-dv="lg" aria-label="הזדמנויות מפציעות"><div class="bh"><h2>הזדמנויות מפציעות</h2><span class="meta">שחקן של 26+ דקות בחוץ, והפנויים מהקבוצה ומהעמדה שלו</span></div>
    <div class="ijos">${opps.slice(0, 6).map(oppRow).join("") || `<p class="wok dim">אין כרגע שחקן רוטציה בחוץ עם מחליף פנוי.</p>`}</div>
    <div class="note">ליד כל פנוי: תוספת הדקות בתחזית השבוע מול קדם העונה, והערך שלו בשוק.</div></section>`);

  // ---- 4. the other rosters' injured: this week's opponent first ----
  const lg = [];
  Object.keys(ESPN.inj || {}).forEach(n => { const id=idByName(n), u=id && own.get(id), e=id && espnInjOf(id); if(e && u && u!==MY_USER_ID) lg.push({id,e,u}); });
  lg.sort((a, b) => ((b.u === oppU) - (a.u === oppU)) || ((stOf(b.e)[1] === "out") - (stOf(a.e)[1] === "out")) || (new Date(b.e.date) - new Date(a.e.date)));
  const nOpp = lg.filter(o => o.u === oppU).length;
  // a member's chip filters the list to his roster (Nati, 25.11.2026); the opponent's chip comes first
  const mgrs = [...new Set(lg.map(o => o.u))].sort((a, b) => ((b === oppU) - (a === oppU)) || tName(D, a).localeCompare(tName(D, b)));
  if (INJ.u && !mgrs.includes(INJ.u)) INJ.u = "";
  const lgF = INJ.u ? lg.filter(o => o.u === INJ.u) : lg;
  const mChip = (u, t, n) => `<button type="button" class="ijf${(INJ.u || "") === u ? " on" : ""}" onclick="INJ.u='${u}';INJ.more=false;renderInj()">${u ? `<i class="ijdot" style="--c:${mgrCol(D, u)}"></i>` : ""}${esc(t)} <span class="n">${n}</span></button>`;
  const lgRow = ({id, e, u}) => { const s = stOf(e); return `<div class="ijg${u === oppU ? " op" : ""}"><span class="pa">${hsI(id, 40)}${tlI(teamOf(id))}</span><div class="tx"><b>${nameLink(pOf(id))}</b><small><i class="ijdot" style="--c:${mgrCol(D, u)}"></i>${esc(tName(D, u))}${u === oppU ? " · היריב השבוע" : ""}</small></div><span class="ijd2">${e.ret ? `<span class="n">${ijDate(e.ret)}</span>` : ""}</span><span class="chip ${s[1] === "out" ? "red" : s[1] === "ok" ? "" : "amb"}">${esc(s[0])}</span></div>`; };
  html.push(`<section class="blk s5" data-pt="lg" data-dv="lg" aria-label="פציעות בליגה"><div class="bh"><h2>פציעות בליגה</h2><span class="meta"><span class="n">${lg.length}</span> בסגלים האחרים · ${nOpp} אצל היריב</span></div>
    ${mgrs.length > 1 ? `<div class="ijfs">${mChip("", "הכל", lg.length)}${mgrs.map(u => mChip(u, tName(D, u), lg.filter(o => o.u === u).length)).join("")}</div>` : ""}
    <div class="ijgs">${lgF.slice(0, INJ.more ? 60 : 8).map(lgRow).join("") || `<p class="wok dim">${ESPN.inj ? "אין פצועים בסגלים האחרים." : "טוען את דוח הפציעות"}</p>`}</div>
    ${lgF.length > 8 ? `<div style="text-align:center;margin-top:10px"><button class="btn" onclick="INJ.more=!INJ.more;renderInj()">${INJ.more ? "פחות" : `עוד ${lgF.length - 8}`}</button></div>` : ""}</section>`);
  html[1] = dvHtml("inj", {mine: mine.length || ""}, [], `<span>פצועים אצלך <b class="n">${mine.length}</b></span><span>אצל היריב <b class="n">${nOpp}</b></span><span>IR <b class="n">${me.ir.length}/${irN}</b></span>`);
  out.innerHTML = html.join("");
  applyPT(out, "inj");
}

const draftPicks2026 = [
 {
  "name": "Nikola Jokić",
  "owner": "אבי",
  "no": 1,
  "gp": 15,
  "rank": 3,
  "avg": 33.6,
  "id": "1658"
 },
 {
  "name": "Victor Wembanyama",
  "owner": "אליעד",
  "no": 2,
  "gp": 17,
  "rank": 1,
  "avg": 38.1,
  "id": "2577"
 },
 {
  "name": "Luka Dončić",
  "owner": "אריאל",
  "no": 3,
  "gp": 15,
  "rank": 2,
  "avg": 34.7,
  "id": "1970"
 },
 {
  "name": "Giannis Antetokounmpo",
  "owner": "נתי הוותיק",
  "no": 4,
  "gp": 15,
  "rank": 4,
  "avg": 31.4,
  "id": "1380"
 },
 {
  "name": "Cade Cunningham",
  "owner": "נתי הרוקי",
  "no": 5,
  "gp": 15,
  "rank": 7,
  "avg": 26.9,
  "id": "2267"
 },
 {
  "name": "Shai Gilgeous-Alexander",
  "owner": "דוד",
  "no": 6,
  "gp": 16,
  "rank": 8,
  "avg": 26.5,
  "id": "1957"
 },
 {
  "name": "Jalen Johnson",
  "owner": "דוד",
  "no": 7,
  "gp": 14,
  "rank": 15,
  "avg": 24.4,
  "id": "2284"
 },
 {
  "name": "Tyrese Maxey",
  "owner": "נתי הרוקי",
  "no": 8,
  "gp": 16,
  "rank": 17,
  "avg": 24.0,
  "id": "2126"
 },
 {
  "name": "Anthony Edwards",
  "owner": "נתי הוותיק",
  "no": 9,
  "gp": 4,
  "rank": null,
  "avg": 28.7,
  "id": "2133"
 },
 {
  "name": "Alperen Şengün",
  "owner": "אריאל",
  "no": 10,
  "gp": 15,
  "rank": 6,
  "avg": 27.5,
  "id": "2308"
 },
 {
  "name": "Jayson Tatum",
  "owner": "אליעד",
  "no": 11,
  "gp": 15,
  "rank": 11,
  "avg": 26.0,
  "id": "1822"
 },
 {
  "name": "Cooper Flagg",
  "owner": "אבי",
  "no": 12,
  "gp": 16,
  "rank": 9,
  "avg": 26.5,
  "id": "4760"
 },
 {
  "name": "Tyrese Haliburton",
  "owner": "אבי",
  "no": 13,
  "gp": 4,
  "rank": null,
  "avg": 26.8,
  "id": "2161"
 },
 {
  "name": "Scottie Barnes",
  "owner": "אליעד",
  "no": 14,
  "gp": 11,
  "rank": 14,
  "avg": 24.9,
  "id": "2289"
 },
 {
  "name": "Jaylen Brown",
  "owner": "אריאל",
  "no": 15,
  "gp": 14,
  "rank": 30,
  "avg": 21.9,
  "id": "1711"
 },
 {
  "name": "Josh Giddey",
  "owner": "נתי הוותיק",
  "no": 16,
  "gp": 16,
  "rank": 64,
  "avg": 18.9,
  "id": "2313"
 },
 {
  "name": "Karl-Anthony Towns",
  "owner": "נתי הרוקי",
  "no": 17,
  "gp": 16,
  "rank": 5,
  "avg": 27.8,
  "id": "1613"
 },
 {
  "name": "Donovan Mitchell",
  "owner": "דוד",
  "no": 18,
  "gp": 16,
  "rank": 22,
  "avg": 22.7,
  "id": "1845"
 },
 {
  "name": "Deni Avdija",
  "owner": "דוד",
  "no": 19,
  "gp": 14,
  "rank": 18,
  "avg": 23.6,
  "id": "2181"
 },
 {
  "name": "Devin Booker",
  "owner": "נתי הרוקי",
  "no": 20,
  "gp": 15,
  "rank": 38,
  "avg": 20.6,
  "id": "1648"
 },
 {
  "name": "Domantas Sabonis",
  "owner": "נתי הוותיק",
  "no": 21,
  "gp": 15,
  "rank": 31,
  "avg": 21.7,
  "id": "1739"
 },
 {
  "name": "Paolo Banchero",
  "owner": "אריאל",
  "no": 22,
  "gp": 2,
  "rank": null,
  "avg": 23.9,
  "id": "2458"
 },
 {
  "name": "Jamal Murray",
  "owner": "אליעד",
  "no": 23,
  "gp": 15,
  "rank": 10,
  "avg": 26.4,
  "id": "1747"
 },
 {
  "name": "Evan Mobley",
  "owner": "אבי",
  "no": 24,
  "gp": 12,
  "rank": 37,
  "avg": 20.7,
  "id": "2259"
 },
 {
  "name": "Austin Reaves",
  "owner": "אבי",
  "no": 25,
  "gp": 12,
  "rank": 43,
  "avg": 20.4,
  "id": "2316"
 },
 {
  "name": "Amen Thompson",
  "owner": "אליעד",
  "no": 26,
  "gp": 16,
  "rank": 67,
  "avg": 18.5,
  "id": "2574"
 },
 {
  "name": "LaMelo Ball",
  "owner": "אריאל",
  "no": 27,
  "gp": 17,
  "rank": 56,
  "avg": 19.4,
  "id": "2179"
 },
 {
  "name": "Lauri Markkanen",
  "owner": "נתי הוותיק",
  "no": 28,
  "gp": 8,
  "rank": 62,
  "avg": 19.0,
  "id": "1752"
 },
 {
  "name": "Trae Young",
  "owner": "נתי הרוקי",
  "no": 29,
  "gp": 18,
  "rank": 40,
  "avg": 20.6,
  "id": "1945"
 },
 {
  "name": "Anthony Davis",
  "owner": "דוד",
  "no": 30,
  "gp": 16,
  "rank": 13,
  "avg": 25.4,
  "id": "1272"
 },
 {
  "name": "Jalen Brunson",
  "owner": "דוד",
  "no": 31,
  "gp": 17,
  "rank": 20,
  "avg": 23.2,
  "id": "1967"
 },
 {
  "name": "Bam Adebayo",
  "owner": "נתי הרוקי",
  "no": 32,
  "gp": 16,
  "rank": 16,
  "avg": 24.2,
  "id": "1846"
 },
 {
  "name": "Kawhi Leonard",
  "owner": "נתי הוותיק",
  "no": 33,
  "gp": 2,
  "rank": null,
  "avg": 23.9,
  "id": "1308"
 },
 {
  "name": "Trey Murphy",
  "owner": "אריאל",
  "no": 34,
  "gp": 10,
  "rank": 83,
  "avg": 17.1,
  "id": "2285"
 },
 {
  "name": "Jalen Duren",
  "owner": "אליעד",
  "no": 35,
  "gp": 2,
  "rank": null,
  "avg": 17.1,
  "id": "2438"
 },
 {
  "name": "Kevin Durant",
  "owner": "אבי",
  "no": 36,
  "gp": 17,
  "rank": 65,
  "avg": 18.9,
  "id": "1433"
 },
 {
  "name": "Pascal Siakam",
  "owner": "אבי",
  "no": 37,
  "gp": 16,
  "rank": 35,
  "avg": 20.8,
  "id": "1716"
 },
 {
  "name": "Desmond Bane",
  "owner": "אליעד",
  "no": 38,
  "gp": 15,
  "rank": 68,
  "avg": 18.3,
  "id": "2143"
 },
 {
  "name": "Kevin Porter",
  "owner": "אריאל",
  "no": 39,
  "gp": 0,
  "rank": null,
  "avg": null,
  "id": "2009"
 },
 {
  "name": "Walker Kessler",
  "owner": "נתי הוותיק",
  "no": 40,
  "gp": 16,
  "rank": 24,
  "avg": 22.4,
  "id": "2441"
 },
 {
  "name": "Jalen Williams",
  "owner": "נתי הרוקי",
  "no": 41,
  "gp": 3,
  "rank": null,
  "avg": 15.5,
  "id": "2453"
 },
 {
  "name": "Michael Porter",
  "owner": "דוד",
  "no": 42,
  "gp": 14,
  "rank": 49,
  "avg": 19.9,
  "id": "1988"
 },
 {
  "name": "Brandon Miller",
  "owner": "דוד",
  "no": 43,
  "gp": 13,
  "rank": 70,
  "avg": 18.0,
  "id": "2568"
 },
 {
  "name": "James Harden",
  "owner": "נתי הרוקי",
  "no": 44,
  "gp": 16,
  "rank": 36,
  "avg": 20.7,
  "id": "1240"
 },
 {
  "name": "Cameron Boozer",
  "owner": "נתי הוותיק",
  "no": 45,
  "gp": 16,
  "rank": 29,
  "avg": 22.0,
  "id": "4873"
 },
 {
  "name": "Chet Holmgren",
  "owner": "אריאל",
  "no": 46,
  "gp": 3,
  "rank": null,
  "avg": 20.7,
  "id": "2455"
 },
 {
  "name": "OG Anunoby",
  "owner": "אליעד",
  "no": 47,
  "gp": 15,
  "rank": 86,
  "avg": 16.9,
  "id": "1831"
 },
 {
  "name": "Darius Garland",
  "owner": "אבי",
  "no": 48,
  "gp": 15,
  "rank": 75,
  "avg": 17.6,
  "id": "2007"
 },
 {
  "name": "LeBron James",
  "owner": "אבי",
  "no": 49,
  "gp": 13,
  "rank": 27,
  "avg": 22.0,
  "id": "1362"
 },
 {
  "name": "VJ Edgecombe",
  "owner": "אליעד",
  "no": 50,
  "gp": 16,
  "rank": 55,
  "avg": 19.4,
  "id": "4737"
 },
 {
  "name": "Alex Sarr",
  "owner": "אריאל",
  "no": 51,
  "gp": 17,
  "rank": 98,
  "avg": 16.1,
  "id": "2733"
 },
 {
  "name": "Stephon Castle",
  "owner": "נתי הוותיק",
  "no": 52,
  "gp": 17,
  "rank": 61,
  "avg": 19.0,
  "id": "2722"
 },
 {
  "name": "Zion Williamson",
  "owner": "נתי הרוקי",
  "no": 53,
  "gp": 16,
  "rank": 41,
  "avg": 20.4,
  "id": "2054"
 },
 {
  "name": "Naz Reid",
  "owner": "דוד",
  "no": 54,
  "gp": 15,
  "rank": 58,
  "avg": 19.3,
  "id": "2036"
 },
 {
  "name": "De'Aaron Fox",
  "owner": "דוד",
  "no": 55,
  "gp": 16,
  "rank": 104,
  "avg": 15.8,
  "id": "1872"
 },
 {
  "name": "Donovan Clingan",
  "owner": "נתי הרוקי",
  "no": 56,
  "gp": 16,
  "rank": 42,
  "avg": 20.4,
  "id": "2728"
 },
 {
  "name": "Derrick White",
  "owner": "נתי הוותיק",
  "no": 57,
  "gp": 16,
  "rank": 95,
  "avg": 16.2,
  "id": "1830"
 },
 {
  "name": "Keyonte George",
  "owner": "אריאל",
  "no": 58,
  "gp": 17,
  "rank": 44,
  "avg": 20.3,
  "id": "2580"
 },
 {
  "name": "Tyler Herro",
  "owner": "אליעד",
  "no": 59,
  "gp": 16,
  "rank": 47,
  "avg": 20.0,
  "id": "2086"
 },
 {
  "name": "Julius Randle",
  "owner": "אבי",
  "no": 60,
  "gp": 15,
  "rank": 51,
  "avg": 19.8,
  "id": "1535"
 },
 {
  "name": "Dejounte Murray",
  "owner": "אבי",
  "no": 61,
  "gp": 9,
  "rank": 89,
  "avg": 16.7,
  "id": "1713"
 },
 {
  "name": "Dyson Daniels",
  "owner": "אליעד",
  "no": 62,
  "gp": 17,
  "rank": 26,
  "avg": 22.1,
  "id": "2449"
 },
 {
  "name": "Kon Knueppel",
  "owner": "אריאל",
  "no": 63,
  "gp": 1,
  "rank": null,
  "avg": -0.5,
  "id": "4740"
 },
 {
  "name": "Matas Buzelis",
  "owner": "נתי הוותיק",
  "no": 64,
  "gp": 16,
  "rank": 113,
  "avg": 14.4,
  "id": "2835"
 },
 {
  "name": "Ja Morant",
  "owner": "נתי הרוקי",
  "no": 65,
  "gp": 4,
  "rank": null,
  "avg": 16.2,
  "id": "2040"
 },
 {
  "name": "Josh Hart",
  "owner": "דוד",
  "no": 66,
  "gp": 14,
  "rank": 108,
  "avg": 14.9,
  "id": "1803"
 },
 {
  "name": "Dylan Harper",
  "owner": "דוד",
  "no": 67,
  "gp": 15,
  "rank": 59,
  "avg": 19.1,
  "id": "4754"
 },
 {
  "name": "Miles Bridges",
  "owner": "נתי הרוקי",
  "no": 68,
  "gp": 15,
  "rank": 53,
  "avg": 19.6,
  "id": "1913"
 },
 {
  "name": "Onyeka Okongwu",
  "owner": "נתי הוותיק",
  "no": 69,
  "gp": 17,
  "rank": 60,
  "avg": 19.1,
  "id": "2136"
 },
 {
  "name": "AJ Dybantsa",
  "owner": "אריאל",
  "no": 70,
  "gp": 14,
  "rank": 74,
  "avg": 17.7,
  "id": "4866"
 },
 {
  "name": "Kyrie Irving",
  "owner": "אליעד",
  "no": 71,
  "gp": 14,
  "rank": 32,
  "avg": 21.7,
  "id": "1054"
 },
 {
  "name": "Franz Wagner",
  "owner": "אבי",
  "no": 72,
  "gp": 16,
  "rank": 12,
  "avg": 25.8,
  "id": "2304"
 },
 {
  "name": "Damian Lillard",
  "owner": "אבי",
  "no": 73,
  "gp": 16,
  "rank": 78,
  "avg": 17.6,
  "id": "1444"
 },
 {
  "name": "Jarrett Allen",
  "owner": "אליעד",
  "no": 74,
  "gp": 14,
  "rank": 80,
  "avg": 17.6,
  "id": "1787"
 },
 {
  "name": "Ace Bailey",
  "owner": "אריאל",
  "no": 75,
  "gp": 18,
  "rank": 99,
  "avg": 16.1,
  "id": "4758"
 },
 {
  "name": "Norman Powell",
  "owner": "נתי הוותיק",
  "no": 76,
  "gp": 13,
  "rank": 82,
  "avg": 17.2,
  "id": "1637"
 },
 {
  "name": "Joel Embiid",
  "owner": "נתי הרוקי",
  "no": 77,
  "gp": 14,
  "rank": 23,
  "avg": 22.5,
  "id": "1511"
 },
 {
  "name": "Jaren Jackson",
  "owner": "דוד",
  "no": 78,
  "gp": 4,
  "rank": null,
  "avg": 14.8,
  "id": "1924"
 },
 {
  "name": "Paul George",
  "owner": "דוד",
  "no": 79,
  "gp": 14,
  "rank": 25,
  "avg": 22.3,
  "id": "1074"
 },
 {
  "name": "Ausar Thompson",
  "owner": "נתי הרוקי",
  "no": 80,
  "gp": 15,
  "rank": 46,
  "avg": 20.1,
  "id": "2566"
 },
 {
  "name": "Ryan Rollins",
  "owner": "נתי הוותיק",
  "no": 81,
  "gp": 15,
  "rank": 124,
  "avg": 13.9,
  "id": "2463"
 },
 {
  "name": "RJ Barrett",
  "owner": "אריאל",
  "no": 82,
  "gp": 14,
  "rank": 45,
  "avg": 20.2,
  "id": "2001"
 },
 {
  "name": "Stephen Curry",
  "owner": "אליעד",
  "no": 83,
  "gp": 10,
  "rank": 19,
  "avg": 23.4,
  "id": "1085"
 },
 {
  "name": "Ty Jerome",
  "owner": "אבי",
  "no": 84,
  "gp": 12,
  "rank": 33,
  "avg": 21.0,
  "id": "2090"
 }
];

// ---------- the draft archive (v2): one board, a row a round and a column a manager, coloured by what the pick returned ----------
// value = the pick's number less his rank among the 84 picks by points per game: +10 = he plays like a pick ten places earlier.
const archiveFilter = {owner: ""};
function renderArchive(){
  const P = draftPicks2026, owners = P.slice(0, 6).map(p => p.owner);
  const byAvg = P.filter(p => p.avg != null).sort((a, b) => b.avg - a.avg), rk = new Map(byAvg.map((p, i) => [p.no, i + 1]));
  const val = p => rk.has(p.no) ? p.no - rk.get(p.no) : null, own = owners.includes(archiveFilter.owner) ? archiveFilter.owner : "";
  const sg = v => v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0";
  const sum = owners.map(o => { const ps = P.filter(p => p.owner === o), v = ps.map(val).filter(x => x != null), a = ps.filter(p => p.avg != null); return {o, v: v.reduce((x, y) => x + y, 0), avg: mean(a.map(p => p.avg)), best: ps.filter(p => val(p) != null).sort((x, y) => val(y) - val(x))[0]}; });
  const cell = p => { const v = val(p), k = v == null ? 0 : Math.min(1, Math.abs(v) / 40);
    return `<button type="button" class="ab-c ${v == null ? "na" : v >= 0 ? "vu" : "vd"}${own && own !== p.owner ? " off" : ""}" style="--k:${k.toFixed(2)}" onclick="openCard('${p.id}')" title="${esc(p.name)} · בחירה ${p.no} · ${p.avg == null ? "טרם שיחק" : `${f1(p.avg)} למשחק, מקום ${rk.get(p.no)} מבין הנבחרים · ${p.gp} הופעות`}">${hsI(p.id, 30)}<span><bdi>${esc(surname(p.name))}</bdi><small><span class="n">#${p.no}</span> · <span class="n">${p.avg == null ? "טרם שיחק" : f1(p.avg)}</span></small></span><b class="n">${v == null ? "·" : sg(v)}</b></button>`; };
  const rounds = Array.from({length: 14}, (_, i) => i + 1), at = (o, i) => P.find(p => p.owner === o && Math.ceil(p.no / 6) === i);
  const mob = own || (owners.includes("נתי הוותיק") ? "נתי הוותיק" : owners[0]), tops = P.filter(p => val(p) != null).sort((a, b) => val(b) - val(a));
  const mini = p => `<button type="button" class="ab-m" onclick="openCard('${p.id}')">${hsI(p.id, 28)}<bdi>${esc(surname(p.name))}</bdi><small>${esc(p.owner)} · #${p.no}</small><b class="n">${sg(val(p))}</b></button>`;
  $("xArchive").innerHTML = `<section class="blk s12 ab"><div class="bh"><h2>לוח הדראפט 2026</h2><span class="meta">84 בחירות · ממוצעי משחק עד 22.11.2026 · לחיצה על שם מדגישה את הבחירות שלו</span><span class="sp"></span><div class="lgd"><span><i class="k vu"></i>החזיר יותר מהמקום שלו</span><span><i class="k vd"></i>החזיר פחות</span></div></div>
    <div class="ab-t"><div class="ab-ms"><b>הכי משתלמות</b>${tops.slice(0, 3).map(mini).join("")}</div><div class="ab-ms"><b>הכי יקרות</b>${tops.slice(-3).reverse().map(mini).join("")}</div></div>
    <div class="ab-g dk-only"><span></span>${sum.map(x => `<button type="button" class="ab-h${own === x.o ? " on" : ""}" aria-pressed="${own === x.o}" onclick="archiveOwner('${esc(x.o)}')"><b>${esc(x.o)}</b><small>ממוצע <span class="n">${f1(x.avg)}</span> · <span class="n">${sg(x.v)}</span></small></button>`).join("")}
      ${rounds.map(i => `<span class="ab-r n">${i}</span>${owners.map(o => { const p = at(o, i); return p ? cell(p) : "<span></span>"; }).join("")}`).join("")}</div>
    <div class="ph-only"><div class="ab-os">${owners.map(o => `<button type="button" class="${o === mob ? "on" : ""}" onclick="archiveFilter.owner='${esc(o)}';renderArchive()">${esc(o)}</button>`).join("")}</div><div class="ab-l">${P.filter(p => p.owner === mob).map(p => cell(p).replace(" off", "")).join("")}</div></div>
    <div class="note">המספר בצד: מספר הבחירה פחות המקום שלו לפי ממוצע נקודות מבין 84 הנבחרים. +20 אומר שהוא משחק כמו בחירה מוקדמת ב-20 מקומות. פציעות לא נלקחות בחשבון, רק הממוצע במשחקים ששיחק.</div></section>`;
}
function archiveOwner(o){ archiveFilter.owner = archiveFilter.owner === o ? "" : o; renderArchive(); }
