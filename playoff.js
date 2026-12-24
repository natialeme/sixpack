// Six Pack v2 · the chance of every team to reach the playoffs (24.12.2026, local version).
// The rest of the regular season is played 4,000 times on the real schedule. A team's strength is its points per week pulled
// toward the league's average (K weeks of league average), and each run also draws how wrong that strength may be.
// Checked on two seasons (6 teams 9 weeks, 4 teams 19 weeks): the season average alone predicts the weekly winner better than a
// coin (log loss 0.58 against 0.69). K = 2.5 comes from the spread between teams against the spread between weeks.
// This week uses the app's own projection. Ties in the record go to the points total, as in the league's table.
const PO = {k: 2.5, sd: 23, runs: 4000, sched: {}, key: "", res: null, loading: false};
const PO_KEY = "sixpack-po-sched";
async function poSchedule(L){
  const id = L.lg.league_id, from = Math.max(1, L.week);
  if (PO.sched[id] || PO.loading) return;
  PO.loading = true;
  try {
    const old = JSON.parse(localStorage.getItem(PO_KEY) || "null");
    if (old && old.id === id && old.reg === L.reg && old.from <= from) PO.sched[id] = old.w;
    else {
      const w = {}, ws = []; for (let i = from; i <= L.reg; i++) ws.push(i);
      await Promise.all(ws.map(async i => { const ms = await getJSON(`${API}/league/${id}/matchups/${i}`), p = {}; ms.forEach(m => (p[m.matchup_id] = p[m.matchup_id] || []).push(m.roster_id)); w[i] = Object.values(p).filter(x => x.length === 2); }));
      if (ws.every(i => w[i] && w[i].length)) { PO.sched[id] = w; try { localStorage.setItem(PO_KEY, JSON.stringify({id, reg: L.reg, from, w})); } catch (e) {} }
    }
  } catch (e) {}
  PO.loading = false;
  if (PO.sched[id]) { if (S.tab === "week") renderWeek(); if (S.tab === "live") renderLive(); }
}
// {rid: {po, first, wins, seeds: [chance of place 1, 2, ...]}}, or null until the schedule is here
function playoffOdds(L, Mo, TW){
  const id = L.lg.league_id, W = PO.sched[id];
  if (!W) { poSchedule(L); return null; }
  if (Mo.regDone < 2 || Mo.regDone >= L.reg) return null;
  const ids = Mo.teams.map(t => t.rid), n = Mo.regDone, tm = L.lg.settings.playoff_teams;
  const cur = ids.map(r => TW && TW[r] ? `${TW[r].exp.toFixed(0)}/${TW[r].v.toFixed(0)}` : "").join();
  const key = [id, n, L.week, cur, Mo.teams.map(t => t.wins).join()].join("|");
  if (PO.key === key) return PO.res;
  const all = ids.flatMap(r => Mo.pts[r].slice(0, n).map(v => v || 0)), g = mean(all);
  const T = {}; Mo.teams.forEach(t => { const pts = Mo.pts[t.rid].slice(0, n).map(v => v || 0), s = pts.reduce((a, b) => a + b, 0);
    T[t.rid] = {mu: (s + PO.k * g) / (n + PO.k), w: t.wins + 0.5 * t.ties, pf: s, out: {po: 0, first: 0, wins: 0, seeds: ids.map(() => 0)}}; });
  const muSd = PO.sd / Math.sqrt(n + PO.k);
  let seed = 20261224;       // the same numbers give the same odds: no flicker between two refreshes
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gs = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const weeks = []; for (let w = n + 1; w <= L.reg; w++) if (W[w]) weeks.push(w);
  for (let k = 0; k < PO.runs; k++) {
    const R = {}; ids.forEach(r => { R[r] = {r, mu: T[r].mu + muSd * gs(), w: T[r].w, pf: T[r].pf}; });
    weeks.forEach(w => W[w].forEach(([a, b]) => {
      const now = w === L.week && TW && TW[a] && TW[b], sc = r => now ? TW[r].exp + Math.sqrt(TW[r].v) * gs() : R[r].mu + PO.sd * gs();
      const pa = sc(a), pb = sc(b); R[a].pf += pa; R[b].pf += pb; R[pa > pb ? a : b].w++; }));
    Object.values(R).sort((x, y) => (y.w - x.w) || (y.pf - x.pf)).forEach((x, i) => { const o = T[x.r].out; if (i < tm) o.po++; if (!i) o.first++; o.seeds[i]++; o.wins += x.w; });
  }
  const res = {}; ids.forEach(r => { const o = T[r].out; res[r] = {po: o.po / PO.runs, first: o.first / PO.runs, wins: o.wins / PO.runs, seeds: o.seeds.map(v => v / PO.runs)}; });
  PO.key = key; PO.res = res;
  return res;
}
const poPct = v => v >= 0.995 ? ">99%" : v < 0.005 ? "<1%" : `${Math.round(v * 100)}%`;
