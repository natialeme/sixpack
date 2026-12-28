// ---------- in season (from 20.10.2026): "השבוע שלי", "שוק חופשי" and the alerts ----------
// Pulled live from Sleeper in the browser (every endpoint used here sends CORS *); player values come from board.js.
// Tip-off times come from ESPN's public scoreboard (CORS *); Sleeper's schedule only has dates.
// Lock-in: each starter counts one game a week. A game counts only if the player started that day; you lock a game
// after it ends and before his next one, otherwise his latest game counts.
// "נעלתי" is shared live with the phone alerts through ntfy (24.10.2026, "locks shared with the phone" below).
// Replay a past week for testing: draft.html?tab=week&league=1286085947707912192&week=10&asof=2025-12-25

const SQ = new URLSearchParams(location.search);
const SAPI = "https://api.sleeper.com";
const ESPN_API = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba";
const ASOF = SQ.get("asof");                // NBA (US Eastern) date to replay, YYYY-MM-DD
const WEEK_Q = +SQ.get("week") || 0;
const SEEN_KEY = "sixpack-inj-seen";        // injury statuses you already saw: {id: "Out|Knee"}
const SEA = {d: null, err: null, at: null, loading: false, timer: null, pl: null, plAt: 0, sch: null, schAt: 0,
  fa: {pos: "ALL", healthy: true, watch: false, sort: "gain", dir: -1}};
const WD = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
const SEASON_TABS = ["week", "watch", "archive", "fa", "inj", "live", "news"];
const SLEEPER_URL = `https://sleeper.com/leagues/${LIVE_LEAGUE}`;
// a free agent alert needs this many points a week over my weakest player (as daily_alert.py). It was 3 until 22.10.2026,
// when the league's scoring was halved: 1.5 keeps the same meaning in the new scale
const SWAP_MIN = 3;   // points a game over the player he replaces, a move worth showing: a starting guess, to tune from the waiver journal

const inSeason = () => (B.draft && B.draft.status === "complete") || currentPick() > TOTAL;
const usDate = t => new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"}).format(t);
const todayUS = () => ASOF || usDate(Date.now());
const dObj = s => new Date(s + "T12:00:00Z");
const dLbl = s => `${WD[dObj(s).getUTCDay()]}' ${dObj(s).getUTCDate()}.${dObj(s).getUTCMonth() + 1}`;
const fpS = s => Object.entries(SC).reduce((a, [k, w]) => a + (s[k] || 0) * w, 0);
const strip = s => String(s || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');

// Israel time for a tip-off: "ה' 02:00"
const IL_FMT = new Intl.DateTimeFormat("en-US", {timeZone: "Asia/Jerusalem", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"});
const IL_WD = {Sun: "א", Mon: "ב", Tue: "ג", Wed: "ד", Thu: "ה", Fri: "ו", Sat: "ש"};
function ilTime(t, withDay = true){
  const p = Object.fromEntries(IL_FMT.formatToParts(t).map(x => [x.type, x.value]));
  return `${withDay ? IL_WD[p.weekday] + "' " : ""}${p.hour}:${p.minute}`;
}

// ---------- normal maths for the lock thresholds ----------
const phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
function Phi(z){ const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = phi(z) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - d : d; }
// V[k] = expected locked score with k games still to come, playing the best stopping rule: lock the latest game if it beats V[k]
// Calibrated 30.11.2026 (engine/lock_calibration.py): Sleeper scores an unlocked player by his TEAM's last game, 0 if he
// sits it out, so each game to come is played with probability q (his share of his team's games, shrunk to 0.9), and
// the spread is narrowed to LOCK_SD. +0.11 a player-week on 2025 and on 2026 weeks 1-6. Same as lock_v in week_report.py.
const LOCK_SD = 0.85;
const playRate = (played, teamGames) => Math.min(1, Math.max(0.5, (0.9 * 10 + played) / (10 + teamGames)));
// his share of his team's games in the weeks he played at least once (a stretch out injured is the injury status's job)
function playQ(id, team, Wm){
  const log = seasonLog(id), seen = new Set(log.map(g => (Wm.dWeek || {})[g[0]]).filter(Boolean)), T = (Wm.tWk || {})[team] || {};
  return playRate(log.length, [...seen].reduce((a, w) => a + (T[w] || 0), 0));
}
// q: one chance for every game, or a list lined up with means (one per game still to come, 11.12.2026)
function lockV(m, sd, n = 6, means = [], q = 1, sds = []){
  const qk = k => Array.isArray(q) ? (q.at(-k) ?? 1) : q;
  const V = [0, qk(1) * (means.at(-1) ?? m)];
  for (let k = 2; k <= n; k++) { const c = V[k - 1], mu = means.at(-k) ?? m, s = sds.at(-k) ?? sd, z = (mu - c) / s, p = qk(k); V.push((1 - p) * c + p * (mu * Phi(z) + s * phi(z) + c * (1 - Phi(z)))); }
  return V;
}
// per-game chance to play (11.12.2026): the second night of a back-to-back (regulars played 0.787 vs 0.836 in 2024), and
// the next game when he is questionable / day-to-day (as in streamTonight). Same as game_q() in week_report.py.
const B2B_Q = 0.94, GTD_Q = 0.6;
const isGtd = i => !!i && /^(questionable|gtd|day-to-day|dtd)$/i.test(i.s);
let TEAM_DAYS = null;
function dayBefore(team, date){
  if (!SEA.sch) return false;
  if (!TEAM_DAYS || TEAM_DAYS.src !== SEA.sch) {
    const s = new Set();
    SEA.sch.games.forEach(g => [g.home.team, g.away.team].forEach(t => s.add(t + "|" + g.date)));
    TEAM_DAYS = {src: SEA.sch, s};
  }
  const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1);
  return TEAM_DAYS.s.has(team + "|" + d.toISOString().slice(0, 10));
}
const gameQ = (q, team, left, inj) => left.map((g, i) => q * (dayBefore(team, g.date) ? B2B_Q : 1) * (i === 0 && !g.live ? (isOut(inj) ? 0 : isGtd(inj) ? GTD_Q : 1) : 1));
// m learns from this season (24.10.2026). Minutes and each stat per minute are blended on their own with every game he
// has played this season (this week's finished games too), then scored in the league's scoring:
//   minutes = (K_STAT.min * pre minutes + his minutes) / (K_STAT.min + games)
//   stat    = (K_STAT[s] * pre stat a game + his total) / (K_STAT[s] * pre minutes + his minutes), per minute
//   m       = minutes * sum(weight * stat per minute); "rest" (fpg minus the line's points: double-doubles, bonuses,
//             technicals) counts like a stat. Before his first game m = fpg; sd keeps its size relative to m.
// K = how many games of preseason minutes the projection counts for, fitted on 2025 (engine/blend_backtest.py): small
// where his own games take over fast, big for rare noisy stats. Without a projected line (pl with minutes), his points
// as a whole with K_BLEND. Same as blend() in engine/week_report.py, so the phone and the dashboard show the same bars.
const K_STAT = {min: 2, pts: 4, reb: 4, ast: 6, rest: 4, tpm: 8, blk: 16, to: 16, stl: 24};
const K_BLEND = 6;
const MIN_HL = 5;     // recency half-life for minutes, in games (games must come oldest first)
const BLEND_LINE = ["pts", "reb", "ast", "stl", "blk", "to", "tpm"];   // the stats in board.js's projected line (pl)
const lineFp = l => BLEND_LINE.reduce((a, k) => a + (l[k] || 0) * (SC[k] || 0), 0);
// one played game for blendM: points, minutes and the stats in BLEND_LINE (s = Sleeper's stats, or a line array)
const gameOf = (fp, sp, line, date) => Object.assign({fp, min: sp / 60, date}, ...BLEND_LINE.map((k, i) => ({[k]: Array.isArray(line) ? line[i] : line[k] || 0})));
// after a layoff of LAYOFF_DAYS or more, the minutes before it count LAYOFF_W of their weight (28.12.2026, as in week_report.py)
const LAYOFF_DAYS = 14, LAYOFF_W = 0.25;
function backFrom(games){
  for (let i = games.length - 1; i > 0; i--) if (games[i].date && games[i - 1].date && (Date.parse(games[i].date) - Date.parse(games[i - 1].date)) / 864e5 >= LAYOFF_DAYS) return i;
  return 0;
}
function blendM(fpg, sd, pl, games){
  let m, minutes = null;
  if (pl && pl.min) {
    const mins = games.reduce((a, g) => a + g.min, 0);
    // minutes weigh recent games more (half-life MIN_HL games, 11.12.2026): per-game MAE 5.330 -> 5.287 on 2025
    const back = backFrom(games), kMin = K_STAT.min * (back ? LAYOFF_W : 1);
    const w = games.map((g, i) => 0.5 ** ((games.length - 1 - i) / MIN_HL) * (i < back ? LAYOFF_W : 1)), ws = w.reduce((a, x) => a + x, 0);
    minutes = (kMin * pl.min + games.reduce((a, g, i) => a + w[i] * g.min, 0)) / (kMin + ws);
    m = 0;
    for (const c of [...BLEND_LINE, "rest"]) {
      const pre = c === "rest" ? fpg - lineFp(pl) : pl[c] || 0;
      const got = games.reduce((a, g) => a + (c === "rest" ? g.fp - lineFp(g) : g[c]), 0);
      m += (c === "rest" ? 1 : SC[c] || 0) * (K_STAT[c] * pre + got) / (K_STAT[c] * pl.min + mins);
    }
    m *= minutes;
  } else m = (K_BLEND * fpg + games.reduce((a, g) => a + g.fp, 0)) / (K_BLEND + games.length);
  m = Math.max(m, 0);
  return {m, sd: Math.max(1, sd * m / fpg), minutes};
}

// ---------- data ----------
// force (a refresh by hand): the injury sources skip their usual wait, Sleeper's player file and ESPN's report
async function fetchSeason(force){
  if (SEA.loading) { if (force) SEA.again = true; return; }   // a click during an automatic pull runs again right after it
  SEA.loading = true; SEA.tryAt = Date.now();
  renderHeader();
  try {
    const lid = LIVE_LEAGUE;
    // the big player file and ESPN's injuries start with the first requests, not after the others, and the screens draw
    // as soon as Sleeper's part is in: ESPN's tip-offs and the extra matchup reads follow (25.10.2026: 6.6 s to 1.5 s)
    const pPlayers = loadPlayers(force), pInj = loadEspnInjuries(force);
    const [state, lg, users, rosters] = await Promise.all([getJSON(`${API}/state/nba`), getJSON(`${API}/league/${lid}`),
      getJSON(`${API}/league/${lid}/users`), getJSON(`${API}/league/${lid}/rosters`)]);
    const season = lg.season;
    const week = WEEK_Q || (state.league_season === season ? (state.display_week || state.week || 1) : (lg.settings.last_scored_leg || 1));

    const [matchups, proj, stats, trend, tx0, tx1, nextProj, legs] = await Promise.all([
      getJSON(`${API}/league/${lid}/matchups/${week}`),
      getJSON(`${SAPI}/projections/nba/${season}/${week}?season_type=regular`),
      getJSON(`${SAPI}/stats/nba/${season}/${week}?season_type=regular`),
      getJSON(`${API}/players/nba/trending/add?lookback_hours=24&limit=50`).catch(() => []),
      getJSON(`${API}/league/${lid}/transactions/${week}`).catch(() => null),
      week > 1 ? getJSON(`${API}/league/${lid}/transactions/${week - 1}`).catch(() => null) : Promise.resolve([]),
      getJSON(`${SAPI}/projections/nba/${season}/${week + 1}?season_type=regular`).catch(() => []),
      ASOF ? Promise.resolve(null) : loadLegs(lid, week),
      loadSchedule(season), pPlayers,
    ]);
    if (!Array.isArray(matchups) || !Array.isArray(stats) || !Array.isArray(proj)) throw new Error("התקבלו נתוני שבוע לא תקינים");
    const reads = readMatchups(lid, week, matchups);     // the other reads of the matchups, while the rest loads
    SEA.d = {state, lg, users, rosters, week, season, matchups, proj, stats, trend, txOk: !!(tx0 && tx1), tx: [...(tx0 || []), ...(tx1 || [])], nextProj, legs};
    SEA.at = Date.now(); SEA.err = null; HIST.memo = null;
    // the past weeks before the alerts: every bar's m counts his games from them (blendM)
    await loadHistory(SEA.d);
    refreshAlerts(true); paintSeason();           // the first draw, without ESPN's tip-offs (and no notification yet)
    await Promise.all([loadTips(SEA.d), pInj]);
    // the extra reads take about 5 seconds on a page load (12, 0.35 s apart): the screens draw first, from the ledger as it
    // is (a new browser has none: nothing counts as locked until the reads are in), and draw again when they are (25.10.2026)
    const D = SEA.d;
    reads.then(r => { if (SEA.d === D && !SEA.err) { noteReads(D, r); refreshAlerts(); rerenderSeason(); } }).catch(() => {});
    refreshAlerts();
    flushLocks();
  } catch (e) { SEA.err = String(e.message || e); }
  SEA.loading = false;
  paintSeason();
  if (SEA.again) { SEA.again = false; fetchSeason(true); }
}
function paintSeason(){
  renderHeader();
  if (S.tab === "watch") renderWatch();
  if (S.tab === "week") renderWeek();
  if (S.tab === "fa") renderFA();
  if (S.tab === "inj" && typeof renderInj === "function") renderInj();
  if (S.tab === "live" && LIVE.data) renderLive();
  if (S.tab === "news") renderNews();
}
// a screen that finds no data asks for it, but never more than once in 30 seconds: a failed pull re-renders the screen,
// and without this the screen would ask again at once, in a loop
function maybeFetchSeason(){ if (!SEA.loading && (!SEA.tryAt || Date.now() - SEA.tryAt > 30e3)) fetchSeason(); }
// The real locks (07.11.2026). The public API has no lock flag and its counted scores flip between versions (24.10 and
// 06.11: Giannis read 31.0 while he was locked on 38.0). Sleeper's own app reads them from its GraphQL endpoint, and
// matchup_legs_raw answers without signing in (CORS *): starters_games = {player: Sleeper game_id} for every locked
// starter of every roster. Found in github.com/ultimatewizard1/fantasy-basketball-test (js/sleeper.js) and
// github.com/Filip-Kin/sleeper-graphql. null when it fails: then the old inference (ledger, "נעלתי") takes over.
async function loadLegs(lid, week){
  try {
    const q = `{ matchup_legs_raw(league_id: "${lid}", round: ${week}) { roster_id starters_games } }`;
    const r = await fetch(`https://sleeper.com/graphql?query=${encodeURIComponent(q)}`, {credentials: "omit"});
    const j = await r.json(), rows = j && j.data && j.data.matchup_legs_raw;
    if (!Array.isArray(rows) || !rows.length) return null;
    const o = {};
    rows.forEach(m => { o[m.roster_id] = m.starters_games || {}; });
    return o;
  } catch (e) { return null; }
}
// ESPN: no cookies, and the browser cache is fine (these change on the order of minutes).
// Two hosts serve the same API; if one turns a browser away (it rate-limits per host), the other is tried.
const ESPN_HOSTS = ["https://site.web.api.espn.com", "https://site.api.espn.com"];
async function getEspn(u){
  let err;
  for (const h of ESPN_HOSTS) {
    try { const r = await fetch(u.replace(ESPN_HOSTS[1], h), {credentials: "omit"}); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); }
    catch (e) { err = e; }
  }
  throw err;
}
async function loadSchedule(season){
  if (SEA.sch && SEA.sch.season === season && Date.now() - SEA.schAt < 10 * 60e3) return;
  SEA.sch = {season, games: await getJSON(`${SAPI}/schedule/nba/regular/${season}`)};
  SEA.schAt = Date.now();
}
// the full player file is big (~2.5 MB): once per hour at most, for injuries, teams and names outside the model
async function loadPlayers(force){
  if (SEA.pl && Date.now() - SEA.plAt < (force ? 60e3 : 60 * 60e3)) return;   // by hand: at most once a minute
  try { SEA.pl = await getJSON(`${API}/players/nba`); SEA.plAt = Date.now(); NAMEIDX = null; } catch (e) { if (!SEA.pl) SEA.pl = {}; }
}
// a refresh by hand (header, league and news buttons): everything now, injuries included
function refreshAll(){ fetchSeason(true); if (S.tab === "news") loadNews(true); }
// one loop for all season tabs: every 2 minutes while you look at a season tab, every 5 in the background (for the alerts)
function startSeasonTimer(){
  lockSyncStart();
  if (SEA.timer) return;
  SEA.timer = setInterval(() => {
    if (!inSeason()) return;
    // a game of my week is on (mine or the opponent's, 28.12.2026): every minute, otherwise every two
    const X = seasonState(), on = X && [X.me, X.op].some(t => t && [...t.st, ...t.bench].some(x => x && x.g.some(g => g.live)));
    const want = !document.hidden && SEASON_TABS.includes(S.tab) ? (on ? 60e3 : 120e3) : 300e3;
    if (!SEA.at || Date.now() - SEA.at >= want - 5e3) fetchSeason();
  }, 30e3);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && inSeason() && SEA.at && Date.now() - SEA.at > 90e3) fetchSeason(); });

// ---------- ESPN: tip-off times, live scores, injury report ----------
const ESPN_TEAM = {GS: "GSW", NY: "NYK", SA: "SAS", NO: "NOP", UTAH: "UTA", WSH: "WAS"};
const TIP = {};          // US date -> {at, games: [...]}
const ESPN = {inj: null, injAt: 0};
async function loadDay(date, maxAge){
  const c = TIP[date];
  if (c && Date.now() - c.at < maxAge) return c;
  try {
    const j = await getEspn(`${ESPN_API}/scoreboard?dates=${date.replace(/-/g, "")}`);
    const games = (j.events || []).map(e => {
      const c0 = e.competitions[0], st = c0.status || {}, tp = st.type || {};
      const side = h => { const x = c0.competitors.find(y => y.homeAway === h) || {}, t = x.team || {};
        return {team: ESPN_TEAM[t.abbreviation] || t.abbreviation, name: t.shortDisplayName || t.name || "", score: x.score != null && x.score !== "" ? +x.score : null, logo: t.logo || "", rec: ((x.records || [])[0] || {}).summary || ""}; };
      return {id: e.id, t: new Date(e.date).getTime(), state: tp.state, done: !!tp.completed, detail: tp.shortDetail || "", clock: st.displayClock, period: st.period,
        home: side("home"), away: side("away"), tv: (c0.broadcasts || []).flatMap(b => b.names || [])};
    }).sort((a, b) => a.t - b.t);
    TIP[date] = {at: Date.now(), games};
  } catch (e) { if (c) c.at = Date.now() - maxAge + 60e3; else TIP[date] = {at: Date.now() - maxAge + 60e3, games: [], err: true}; }  // retry in a minute
  return TIP[date];
}
function tipOf(team, date){ const d = TIP[date]; return (d && d.games.find(x => x.home.team === team || x.away.team === team)) || null; }
async function loadTips(D){
  const today = todayUS();
  const dates = [...new Set(SEA.sch.games.filter(g => g.week === D.week).map(g => g.date))].filter(d => d >= today).sort();
  await Promise.all(dates.map(d => loadDay(d, d === today ? 50e3 : 30 * 60e3)));
}
// ESPN's injury report carries an expected return date that Sleeper doesn't have
async function loadEspnInjuries(force){
  if (Date.now() - ESPN.injAt < (force ? 1 : ESPN.injErr ? 5 : 30) * 60e3) return;
  ESPN.injAt = Date.now();
  try {
    const j = await getEspn(`${ESPN_API}/injuries`);
    const m = {};
    (j.injuries || []).forEach(t => (t.injuries || []).forEach(x => {
      const n = normName((x.athlete || {}).displayName); if (!n) return;
      m[n] = {status: x.status, short: x.shortComment || "", long: x.longComment || "", date: x.date, ret: ((x.details || {}).returnDate) || null,
        type: ((x.details || {}).type) || "", team: ESPN_TEAM[x.athlete?.team?.abbreviation] || x.athlete?.team?.abbreviation || ""};
    }));
    ESPN.inj = m; ESPN.injErr = false; ESPN.injSuccessAt=Date.now();
  } catch (e) { ESPN.injErr = true; }
}
// names are the only key shared by ESPN and Sleeper
const normName = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\b(jr|sr|ii|iii|iv)\b\.?/g, "").replace(/[^a-z]/g, "");
let NAMEIDX = null;
function idByName(name){
  if (!NAMEIDX) {
    NAMEIDX = new Map();
    Object.entries(SEA.pl || {}).forEach(([id, x]) => { const n = normName(x.full_name || `${x.first_name || ""} ${x.last_name || ""}`); if (n && (!NAMEIDX.has(n) || x.team)) NAMEIDX.set(n, id); });
    B.players.forEach(p => NAMEIDX.set(normName(p.n), p.id));
  }
  return NAMEIDX.get(normName(name)) || null;
}
function espnInjOf(id){
  const p=pOf(id), entry=ESPN.inj && ESPN.inj[normName(p.n)];
  if(!entry || entry.team!==teamOf(id) || ASOF) return null;
  const age=Date.now()-Date.parse(entry.date), freshReport=ESPN.injSuccessAt && Date.now()-ESPN.injSuccessAt<=6*3600e3;
  const reevaluation=/re-?evaluat|reassess|re-?examin/i.test(`${entry.short} ${entry.long}`);
  const qualifier=entry.short.match(/(?:is|listed as|downgraded to|ruled)\s+(out|doubtful|questionable)\b/i)?.[1];
  const status=qualifier ? qualifier[0].toUpperCase()+qualifier.slice(1).toLowerCase() : entry.status;
  const gameOnly=/\b(?:out|doubtful|questionable|probable|available)\b[^.]*\b(?:game|contest|matchup)\b/i.test(entry.short) || /^(questionable|day-to-day|gtd|probable|doubtful)$/i.test(status);
  const rawReturn=entry.ret?.slice(0,10) || null;
  const usableReturn=freshReport && age>=0 && age<=7*DAY && rawReturn && rawReturn>=todayUS() && !reevaluation && !gameOnly;
  return {...entry,status,ret:usableReturn ? rawReturn : null,rawReturn,reevaluation,gameOnly,freshStatus:!!freshReport && age>=0 && age<=2*DAY};
}
const retTxt = r => { if (!r) return ""; const d = new Date(r + "T12:00:00Z"); return `חזרה משוערת ${d.getUTCDate()}.${d.getUTCMonth() + 1}`; };

// ---------- the league's scoring vs the model's ----------
// board.js is built with the league's scoring at the last refresh_data.bat. If the commissioner changes it, every number
// here stops matching Sleeper until the next refresh (20-22.10.2026: Sleeper halved every value, the model kept the old ones).
function scoringChanged(lg){
  const live = lg && lg.scoring_settings;
  if (!live) return false;
  return [...new Set([...Object.keys(live), ...Object.keys(SC)])].some(k => Math.abs((live[k] || 0) - (SC[k] || 0)) > 1e-9);
}

// ---------- points so far this season, in the league's scoring ----------
// Every player's games: past weeks are pulled once and kept in localStorage as [date, points, minutes, seconds,
// [the stats in BLEND_LINE]] per game (v 2, 24.10.2026: the last two feed blendM);
// the current week comes from the regular pull. The cache is keyed by season and scoring, so a scoring change rebuilds it.
// A week with a game not final yet (and under 2 days old) is used but not kept, so it's pulled again (as week_report.py).
const HIST_KEY = "sixpack-hist";
const HIST = {weeks: null, loading: false, memo: null, partial: {}};
const scSig = () => Object.entries(SC).filter(([, v]) => v).sort().map(([k, v]) => k + v).join(",");
function compactWeek(rows){
  const out = {}, today = todayUS();
  (rows || []).forEach(r => {      // today's games may still be on: they join tomorrow
    const s = r.stats || {};
    if (!s.sp || !r.date || r.date >= today) return;
    (out[r.player_id] = out[r.player_id] || []).push([r.date, Math.round(fpS(s) * 100) / 100, Math.round(s.sp / 60), s.sp, BLEND_LINE.map(k => s[k] || 0), s.fga || 0,r.team]);   // Sleeper scores in quarters
  });
  return out;
}
async function loadHistory(D){
  if (HIST.loading) return false;
  if (!HIST.weeks) {
    try { const h = JSON.parse(localStorage.getItem(HIST_KEY)); HIST.weeks = h && h.season === D.season && h.sc === scSig() && h.v === 4 ? h.weeks : {}; }
    catch (e) { HIST.weeks = {}; }
  }
  const missing = [];
  for (let w = 1; w < D.week; w++) if (!HIST.weeks[w] || HIST.partial[w]) missing.push(w);
  if (!missing.length) return false;
  HIST.loading = true;
  let added = 0;
  const old = usDate(dObj(todayUS()).getTime() - 2 * DAY);
  for (const w of missing) {          // one at a time: a week is ~1 MB
    try {
      HIST.weeks[w] = compactWeek(await getJSON(`${SAPI}/stats/nba/${D.season}/${w}?season_type=regular`)); added++;
      HIST.partial[w] = SEA.sch.games.some(g => g.week === w && g.status !== "complete" && g.date >= old);
    }
    catch (e) { break; }
  }
  const keep = Object.fromEntries(Object.entries(HIST.weeks).filter(([w]) => !HIST.partial[w]));
  try { localStorage.setItem(HIST_KEY, JSON.stringify({season: D.season, sc: scSig(), v: 4, weeks: keep})); } catch (e) {}
  HIST.loading = false; HIST.memo = null;
  return added > 0;
}
// his games in the weeks before `week`, for blendM (this week's come from the week model)
const pastGames = (pid, week) => Object.entries(HIST.weeks || {}).filter(([w]) => +w < week).flatMap(([, wk]) => [...(wk[pid] || [])].sort((x, y) => x[0].localeCompare(y[0])).map(g => gameOf(g[1], g[3], g[4], g[0])));
function seasonLog(pid){
  if (!HIST.memo) {
    const by = {};
    const add = wk => Object.entries(wk).forEach(([id, gs]) => gs.forEach(g => (by[id] = by[id] || []).push(g)));
    Object.values(HIST.weeks || {}).forEach(add);
    if (SEA.d) add(compactWeek(SEA.d.stats));
    Object.values(by).forEach(a => a.sort((x, y) => x[0].localeCompare(y[0])));
    HIST.memo = by;
  }
  return HIST.memo[pid] || [];
}
// gp, average, best and the last three games
function seasonSum(pid){
  const g = seasonLog(pid);
  if (!g.length) return null;
  const fps = g.map(x => x[1]);
  return {gp: g.length, avg: mean(fps), best: Math.max(...fps), last: fps.slice(-3), min: mean(g.map(x => x[2]))};
}
// "21.3 (4)" with the last games, coloured against what the model expects per game
function actualCell(pid, fpg){
  const s = seasonSum(pid);
  if (!s) return `<span class="muted" title="עוד לא שיחק העונה">—</span>`;
  const cls = v => !fpg ? "" : v >= fpg * 1.15 ? "hi" : v <= fpg * 0.8 ? "lo" : "";
  return `<span class="act-avg ${cls(s.avg)}" title="ממוצע בפועל העונה, בניקוד של הליגה · הכי טוב ${f1(s.best)} · ${Math.round(s.min)} דקות בממוצע">${f1(s.avg)}<small>(${s.gp})</small></span>`;
}
function lastCell(pid, fpg){
  const s = seasonSum(pid);
  if (!s) return "";
  const cls = v => !fpg ? "" : v >= fpg * 1.15 ? "hi" : v <= fpg * 0.8 ? "lo" : "";
  return `<span class="lastg" title="שלושת המשחקים האחרונים, מהישן לחדש">${s.last.map(v => `<i class="${cls(v)}">${f1(v)}</i>`).join("")}</span>`;
}

// ---------- one player's game log (player card): this season and last ----------
const PLOG = {};
async function playerLog(pid, season){
  const k = `${pid}|${season}`, cur = String(season) === String((SEA.d && SEA.d.season) || "");
  if (PLOG[k] && (!cur || Date.now() - PLOG[k].at < 10 * 60e3)) return PLOG[k].games;
  const j = await getJSON(`${SAPI}/stats/nba/player/${pid}?season_type=regular&season=${season}&grouping=week`);
  const games = Object.values(j || {}).flat().filter(g => g && g.date && g.stats && g.stats.sp)
    .map(g => ({date: g.date, opp: g.opponent || "", away: !!g.is_away_team, s: g.stats, fp: fpS(g.stats), min: g.stats.sp / 60}))
    .sort((a, b) => a.date.localeCompare(b.date));
  PLOG[k] = {at: Date.now(), games};
  return games;
}
const CARDH = {pid: null, season: null};
async function cardHistory(p, season){
  const box = $("cardHist");
  if (!box) return;
  const cur = String((SEA.d && SEA.d.season) || (B.draft && B.draft.season) || new Date().getFullYear());
  const prev = String(+cur - 1);
  CARDH.pid = p.id;
  box.innerHTML = `<h3>היסטוריית נקודות <span class="muted">בניקוד של הליגה</span></h3><div class="hs-skel"></div>`;
  let logs;
  try { logs = await Promise.all([playerLog(p.id, cur), playerLog(p.id, prev)]); }
  catch (e) { if (CARDH.pid === p.id) box.innerHTML = `<h3>היסטוריית נקודות</h3><p class="hint">לא הצלחתי למשוך את המשחקים מ-Sleeper (${esc(String(e.message || e))}).</p>`; return; }
  if (CARDH.pid !== p.id || !$("card").open) return;      // another card was opened meanwhile
  const [now, last] = logs;
  const sel = season || (now.length ? cur : prev), games = sel === cur ? now : last;
  CARDH.season = sel;
  const tabs = `<div class="seg hs-tabs" role="tablist">${[[cur, `העונה (${now.length})`], [prev, `עונה שעברה (${last.length})`]].map(([s, t]) =>
    `<button role="tab" aria-selected="${s === sel}" class="${s === sel ? "sel" : ""}" onclick="cardHistory(PMAP.get('${p.id}') || pOf('${p.id}'), '${s}')">${t}</button>`).join("")}</div>`;
  if (!games.length) { box.innerHTML = `<h3>היסטוריית נקודות <span class="muted">בניקוד של הליגה</span></h3>${tabs}<p class="hint">${sel === cur ? "עוד לא שיחק העונה." : "לא שיחק בעונה הזאת."}</p>`; return; }
  const fps = games.map(g => g.fp), avg = mean(fps), ref = sel === cur && p.fpg ? p.fpg : avg;
  const top = Math.max(...fps, ref) || 1;
  const above = fps.filter(v => v >= ref).length;
  const wd = s => `${WD[dObj(s).getUTCDay()]}' ${dObj(s).getUTCDate()}.${dObj(s).getUTCMonth() + 1}`;
  const bars = games.map(g => `<i class="${g.fp >= ref * 1.15 ? "hi" : g.fp <= ref * 0.8 ? "lo" : ""}" style="height:${Math.max(3, g.fp / top * 100).toFixed(1)}%" title="${wd(g.date)} · ${g.away ? "@" : "vs "}${esc(g.opp)} · ${f1(g.fp)}"></i>`).join("");
  const rows = games.slice(-8).reverse().map(g => { const s = g.s;
    return `<tr><td>${wd(g.date)}</td><td dir="ltr">${g.away ? "@" : ""}${esc(g.opp)}</td><td class="num hide-sm">${Math.round(g.min)}</td>${["pts", "reb", "ast", "stl", "blk"].map(k => `<td class="num">${s[k] || 0}</td>`).join("")}<td class="num hide-sm">${s.to || 0}</td><td class="num"><b class="${g.fp >= ref * 1.15 ? "hi" : g.fp <= ref * 0.8 ? "lo" : ""}">${f1(g.fp)}</b></td></tr>`; }).join("");
  box.innerHTML = `<h3>היסטוריית נקודות <span class="muted">בניקוד של הליגה</span></h3>${tabs}
    <div class="hs-sum"><div><span>ממוצע</span><b class="num">${f1(avg)}</b></div><div><span>הכי טוב</span><b class="num">${f1(Math.max(...fps))}</b></div>
      <div><span>משחקים</span><b class="num">${games.length}</b></div><div><span>${sel === cur && p.fpg ? "מעל התחזית" : "מעל הממוצע"}</span><b class="num">${above}/${games.length}</b></div></div>
    <div class="hs-chart"><div class="hs-bars">${bars}<span class="hs-ref" style="bottom:${(ref / top * 100).toFixed(1)}%" title="${sel === cur && p.fpg ? "התחזית למשחק" : "הממוצע"}: ${f1(ref)}"></span></div>
      <div class="hs-ax"><span>${wd(games[0].date)}</span><span class="muted">קו מקווקו = ${sel === cur && p.fpg ? `התחזית למשחק (${f1(ref)})` : `הממוצע (${f1(ref)})`}</span><span>${wd(games[games.length - 1].date)}</span></div></div>
    <table class="stat-t hs-t"><tr><th>תאריך</th><th>יריב</th><th class="hide-sm">דק'</th><th>נק'</th><th>ריב'</th><th>אס'</th><th>חט'</th><th>חס'</th><th class="hide-sm">איב'</th><th>ניקוד</th></tr>${rows}</table>
    ${games.length > 8 ? `<p class="hint">בטבלה 8 המשחקים האחרונים. בגרף כל ${games.length} המשחקים, הראשון מימין.</p>` : ""}`;
}

// ---------- what one read of Sleeper can't tell about locks (24.10.2026, as ledger() in engine/week_report.py) ----------
// On 24.10.2026 Sleeper's matchups served two versions by turns, even 1.5 seconds apart and on both API hosts: Kawhi
// (never locked) read 18.75 or 29.0, Kessler 37.0 or 22.75, Sabonis 36.25 or 28.5, the other value being their 21.10
// game. A counted score can only really change when he plays again, so every pull reads the matchups MATCHUP_READS
// times, and LOCKS_KEY keeps every counted score seen per player since his latest game, per week (the last two weeks).
// Two values since his latest game = "uncertain" (pState): not locked, his latest game counts, until his next game.
// One value is not proof either (24.10.2026 20:35, 24 reads: Kessler 22.75, his 21.10 game, in 20 and 37.0 in 4): a lock
// read off the API counts once CONFIRM_READS reads over CONFIRM_MS agree, or "נעלתי" was pressed for that game. Until
// then he is not locked, the safer advice: a new phone had shown Kawhi and Sabonis locked (98.0 instead of 40.5).
// The engine keeps its own copy (engine/data/locks.json): the browser can't read it, so each side learns on its own.
const MATCHUP_READS = 4;                    // reads of the matchups per pull, 1 second apart
const FIRST_READS = 12;                     // the first pull of a page load, 0.35 seconds apart: a new device learns fast
const CONFIRM_READS = 16, CONFIRM_MS = 30 * 60e3;   // the ledger keeps counting across visits, so a phone opened now and then gets there too
const LOCKS_KEY = "sixpack-locks-seen";     // {league: {week: {player: {date: his latest game, vals: [scores read], n: reads, since}}}}
function seenLedger(){
  if (!SEA.seen) { try { SEA.seen = (JSON.parse(localStorage.getItem(LOCKS_KEY)) || {})[LIVE_LEAGUE] || {}; } catch (e) { SEA.seen = {}; } }
  return SEA.seen;
}
// {player: [his counted score in every read]} over this pull's reads; the first read is the one the screens show
async function readMatchups(lid, week, first){
  const reads = {}, n = SEA.readOnce ? MATCHUP_READS : FIRST_READS, gap = SEA.readOnce ? 1000 : 350;
  SEA.readOnce = true;
  const add = d => (d || []).forEach(m => Object.entries(m.players_points || {}).forEach(([id, v]) => { if (v != null) (reads[id] = reads[id] || []).push(Math.round(v * 100) / 100); }));
  add(first);
  for (let i = 1; i < n && !ASOF; i++) {
    await new Promise(r => setTimeout(r, gap));
    try { add(await getJSON(`${API}/league/${lid}/matchups/${week}`)); } catch (e) {}
  }
  return reads;
}
function noteReads(D, reads){
  if (ASOF) return;
  const L = seenLedger(), LW = L[D.week] = L[D.week] || {}, Wm = weekModel(D), now = Date.now();
  Object.entries(reads).forEach(([id, vals]) => {
    const team = teamOf(id), ms = Wm.st[id] || {}, g = Wm.byTeam[team] || [];
    const played = g.filter(x => x.done && ms[x.date] != null);
    // live points move during his game: not a flip. Sleeper's schedule is read every 10 minutes, so a game of his today
    // also counts as on from ESPN's tip-off until it is in his stats
    const on = x => x.live || (x.date === Wm.today && ms[x.date] == null && (t => t && (t.state !== "pre" || t.t <= now))(tipOf(team, x.date)));
    if (!played.length || g.some(on)) return;
    const date = played[played.length - 1].date;
    // a record without n is from before 24.10 evening: on a new device it may be one read, so it starts counting again
    if (!LW[id] || LW[id].date !== date) LW[id] = {date, vals: [], n: 0, since: now};
    const r = LW[id];
    r.vals = [...new Set([...r.vals, ...vals])].sort((a, b) => a - b);
    r.n = (r.n || 0) + vals.length;
    if (!r.since || r.n === vals.length) r.since = now;
  });
  SEA.seen = Object.fromEntries(Object.keys(L).sort((a, b) => a - b).slice(-2).map(w => [w, L[w]]));
  let all = {};
  try { all = JSON.parse(localStorage.getItem(LOCKS_KEY)) || {}; } catch (e) {}
  all[LIVE_LEAGUE] = SEA.seen;
  try { localStorage.setItem(LOCKS_KEY, JSON.stringify(all)); } catch (e) {}
}

// ---------- model of the week ----------
const injOf = id => {
  if(ASOF) return null;
  const x=SEA.pl && SEA.pl[id], sleeper=x?.injury_status ? {s:x.injury_status,part:x.injury_body_part || "",note:x.injury_notes || "",at:x.news_updated || 0,source:"Sleeper"} : null;
  const e=espnInjOf(id);
  const extra=e?.freshStatus && /^(out|doubtful|suspension|questionable|day-to-day|gtd)$/i.test(e.status);
  // a report about one game says nothing once a game of his team that started after it is over, unless it also gives a
  // return after today or a re-evaluation: he is still out then (24.12.2026)
  if(extra && e.gameOnly && !e.reevaluation && !(e.rawReturn > todayUS()) && SEA.sch?.games.some(g => g.status==="complete" && [g.home.team,g.away.team].includes(e.team) && tipAt(e.team,g.date) > Date.parse(e.date))) return sleeper;
  if(extra && (!sleeper || !isOut(sleeper) && /^(out|doubtful|suspension)$/i.test(e.status))) return {s:e.status,part:e.type,note:e.short,at:Date.parse(e.date),source:"ESPN"};
  return sleeper;
};
const isOut = i => i && /^(out|ir|sus|suspension|pup|doubtful)$/i.test(i.s);
const injCls = i => !i ? "" : isOut(i) ? "out" : "q";
const injTxt = i => !i ? "" : ({Out: "בחוץ", IR: "IR", Sus: "מושעה", Suspension: "מושעה", Questionable: "בספק", Doubtful: "כנראה לא ישחק", "Day-To-Day": "יום-יום", DTD: "יום-יום", GTD: "החלטה לפני המשחק"}[i.s] || i.s);
function pOf(id){
  const p = PMAP.get(id);
  if (p) return p;
  const x = (SEA.pl && SEA.pl[id]) || {};
  return {id, n: x.full_name || `${x.first_name || ""} ${x.last_name || ""}`.trim() || "שחקן", t: x.team || "FA", pos: x.fantasy_positions || [], val: 0, fpg: 0, av: 0.85, stub: true};
}
const teamOf = id => (SEA.pl && SEA.pl[id] && SEA.pl[id].team) || pOf(id).t;

function weekModel(D){
  const today = todayUS();
  const games = SEA.sch.games.filter(g => g.week === D.week);
  const dates = [...new Set(games.map(g => g.date))].sort();
  const done = g => ASOF ? g.date < ASOF : (g.status === "complete" || g.date < today);
  const byTeam = {};
  games.forEach(g => [[g.home.team, g.away.team, true], [g.away.team, g.home.team, false]].forEach(([t, o, home]) =>
    (byTeam[t] = byTeam[t] || []).push({date: g.date, opp: o, home, done: done(g), live: !ASOF && !done(g) && (g.status === "in_game" || (tipOf(t, g.date) || {}).state === "in"), today: g.date === today})));     // ESPN's clock too (28.12.2026): Sleeper's schedule is read every 10 minutes
  Object.values(byTeam).forEach(a => a.sort((x, y) => x.date.localeCompare(y.date)));
  const st = {}, sl = {}, pj = {}, pjN = {};
  D.stats.forEach(r => { const s = r.stats || {}; if (!s.sp || (ASOF && r.date >= ASOF)) return; (st[r.player_id] = st[r.player_id] || {})[r.date] = fpS(s); (sl[r.player_id] = sl[r.player_id] || {})[r.date] = s; });
  D.proj.forEach(r => { const s = r.stats || {}; (pj[r.player_id] = pj[r.player_id] || []).push({date: r.date, fp: fpS(s), min: (s.sp || 0) / 60}); });
  D.nextProj.forEach(r => { (pjN[r.player_id] = pjN[r.player_id] || []).push(r.date); });
  const gid = {};          // Sleeper game_id -> date, to read the real locks (loadLegs)
  games.forEach(g => { if (g.game_id != null) gid[String(g.game_id)] = g.date; });
  // each team's finished games by week, for playQ (30.11.2026)
  const tWk = {}, dWeek = {};
  SEA.sch.games.forEach(g => { dWeek[g.date] = g.week; if (ASOF ? g.date < ASOF : (g.status === "complete" || g.date < today)) [g.home.team, g.away.team].forEach(t => { const o = tWk[t] = tWk[t] || {}; o[g.week] = (o[g.week] || 0) + 1; }); });
  return {today, dates, byTeam, st, sl, pj, pjN, gid, tWk, dWeek};
}

const PRESS_MS = 5 * 60e3;     // how long a press holds before Sleeper's real locks decide
// "out for Wednesday's game": the games after it count, unless the same report gives a later return or a re-evaluation
const gameOnlyLeft = (r, left) => r.reevaluation ? 0 : left.filter((g, i) => i > 0 && (!r.rawReturn || g.date >= r.rawReturn)).length;
// A game in progress (24.12.2026): his points so far plus his usual average times the share of the game still to play, with a
// spread that shrinks by the square root of that share. Tested on the games of 23.12.2026 (186 players of 18+ minutes, a
// reading every 3 minutes): the mean error of the final score fell from 5.5 to 4.3 / 3.6 / 1.9 in quarters 2 / 3 / 4, and
// from 5.8 to 5.4 in the first. LIVE_SD is the measured spread against the plain square root. One night only.
const LIVE_SD = 1.15;
function shareLeft(team, date){
  const t = tipOf(team, date);
  if (!t || t.state !== "in" || !(t.period >= 1)) return null;
  const p = String(t.clock || "0").split(":").map(Number), c = p.length > 1 ? p[0] * 60 + p[1] : p[0] || 0;
  return t.period > 4 ? 0.03 : Math.max(0, Math.min(1, ((4 - t.period) * 720 + c) / 2880));
}
function pState(id, Wm, mp, week){
  const p = pOf(id), team = teamOf(id), inj = injOf(id);
  const ms = Wm.st[id] || {};
  const g = (Wm.byTeam[team] || []).map(x => ({...x, fp: ms[x.date] ?? null}));
  const played = g.filter(x => x.done && x.fp != null);
  const left = g.filter(x => !x.done);
  const fpg = p.fpg || mean((Wm.pj[id] || []).map(x => x.fp)) || 1;
  const games = [...pastGames(id, week), ...played.map(x => gameOf(x.fp, Wm.sl[id][x.date].sp, Wm.sl[id][x.date], x.date))];
  const {m, sd, minutes} = blendM(fpg, p.sd || Math.max(4, 0.3 * fpg), p.pl, games);
  const means = left.map(g => {
    const projection = (Wm.pj[id] || []).find(row => row.date === g.date && row.min > 0);
    return projection && !ASOF ? (m + projection.fp) / 2 : m;
  });
  const qs = gameQ(playQ(id, team, Wm), team, left, inj);
  // only once he has been on the floor: without minutes he may not play at all, and then the forecast before the game stays
  const g0 = left[0], on = g0 && g0.live && g0.fp != null && ((Wm.sl[id] || {})[g0.date] || {}).sp > 0 ? shareLeft(team, g0.date) : null;
  const sds = left.map(() => sd * LOCK_SD), liveNow = on == null ? null : {fp: g0.fp, share: on, exp: g0.fp + means[0] * on, sd: Math.max(0.5, LIVE_SD * sd * Math.sqrt(on))};
  const V0 = lockV(m, sd * LOCK_SD, left.length, means, qs);      // the bar before tip-off: the decision he had is judged by it
  if (liveNow) { means[0] = liveNow.exp; sds[0] = liveNow.sd; qs[0] = 1; }
  const V = liveNow ? lockV(m, sd * LOCK_SD, left.length, means, qs, sds) : V0;
  const lastTeamGame = g.filter(x => x.done).at(-1);
  const lastFp = lastTeamGame?.fp ?? null;
  let pts = mp && mp.players_points && mp.players_points[id] != null ? mp.players_points[id] : null;
  if (ASOF || pts == null) pts = lastFp;
  if (!played.length && !g.some(x => x.live)) pts = null;     // Sleeper shows 0 before his first game
  const lastDate = lastFp != null ? lastTeamGame.date : null;
  // Sleeper gave two different counted scores since his latest game (noteReads): assume no earlier lock, the safer advice
  const seen = lastDate && !ASOF && !g.some(x => x.live) ? (seenLedger()[week] || {})[id] : null;
  // the real locks of his roster, when Sleeper's GraphQL answered (loadLegs): they replace every guess below
  const LG = !ASOF && mp && SEA.d && SEA.d.week === week && SEA.d.legs ? SEA.d.legs[mp.roster_id] || {} : null;
  const uncertain = !LG && seen && seen.date === lastDate && seen.vals.length > 1 ? seen.vals : null;
  if (uncertain) pts = lastFp;
  // a counted score that matches an earlier game (not the latest) is a lock, once the ledger agrees (CONFIRM_READS)
  // or "נעלתי" was pressed for that game. Read from the ledger even during his game: it holds the reads from before.
  let locked = false, lockedOn = null, pending = null;     // pending: {date, fp} = Sleeper counts that earlier game, not confirmed yet
  const mark0 = (S.locks && S.locks[week] && S.locks[week][id]) || null;
  if (pts != null && lastFp != null && played.length >= 2 && Math.abs(pts - lastFp) > 0.05) {
    const hit = played.slice(0, -1).find(x => Math.abs(x.fp - pts) < 0.05);
    const rec = lastDate && !ASOF ? (seenLedger()[week] || {})[id] : null;
    const ok = ASOF || (hit && mark0 === hit.date) || (rec && rec.date === lastDate && rec.vals.length === 1 && Math.abs(rec.vals[0] - pts) < 0.05
      && (rec.n || 0) >= CONFIRM_READS && Date.now() - rec.since >= CONFIRM_MS);
    if (hit && ok) { locked = true; lockedOn = hit.date; }
    else if (hit) { pending = {date: hit.date, fp: pts}; pts = lastFp; }
  }
  // The real locks of Sleeper's GraphQL come first. Nati's own press on a score (below) wins over them only until Sleeper
  // was read PRESS_MS after it (12.12.2026: a press on White on 09.12, never locked in Sleeper, showed him locked for days).
  if (LG) {
    const ld = LG[id] != null ? Wm.gid[String(LG[id])] : null, hit = ld ? played.find(x => x.date === ld) : null;
    if (hit) { locked = true; lockedOn = hit.date; pts = hit.fp; }
    else { locked = false; lockedOn = null; if (!g.some(x => x.live)) pts = played.length ? lastFp : null; }
    pending = null;
  }
  // An explicit date selects that completed game, overriding both conflicting API scores
  // and automatic lock inference. A date absent from played games cannot create a lock.
  const stale = LG && SEA.at - (S.lockEvents?.[week]?.[id]?.at || 0) >= PRESS_MS;
  const mark = stale ? null : S.locks?.[week]?.[id] ?? null;
  const markedGame = typeof mark === "string" ? played.find(x => x.date === mark) : null;
  const pressed = !!markedGame;
  if (pressed) { locked = true; lockedOn = markedGame.date; pts = markedGame.fp; }
  // Preserve legacy undated marks from before 24.10.2026.
  if (mark === true && !locked) { locked = true; const hit = pts != null && played.find(x => Math.abs(x.fp - pts) < 0.05); if (hit) lockedOn = hit.date; }
  if (mark === false) { locked = false; lockedOn = null; pts = lastFp; pending = null; }
  if (locked) pending = null;
  const out = isOut(inj);
  const matched = out && !ASOF ? espnInjOf(id) : null;
  const report = matched?.team===team ? matched : null;
  const returnDay = ["Out","Doubtful","Suspension"].includes(report?.status) ? report.ret?.slice(0,10) : null;
  const k = out ? report?.gameOnly && report.freshStatus ? gameOnlyLeft(report, left) : left.filter((game,i) => i > 0 && returnDay && game.date >= returnDay).length : left.length;
  // 23.12.2026 (Nati: "the model doesn't react to my decisions"): "מחכה" / "פספסתי" on his latest game give that score up,
  // and so does the tip-off of his next game. From then on he is worth the games still to come, not the score in hand.
  const lk = `lock|${week}|${id}|${lastDate}`;
  const pass = locked || !lastDate ? null : S.lockMiss?.[lk] ? "miss" : S.lockWait?.[lk] ? "wait" : null;
  const gone = !locked && left.length > 0 && (!!pass || g.some(x => x.live));
  const exp = locked ? (pts || 0) : gone ? V[k] || 0 : !k ? (pts || 0) : lastFp != null ? Math.max(lastFp, V[k]) : V[k];
  // conf: Sleeper itself shows the lock. unconf: "נעלתי" was pressed on his latest game, and Sleeper, read since, shows him open
  const conf = !!LG && LG[id] != null;
  const unconf = !!stale && !conf && !pass && !!lastDate && S.locks?.[week]?.[id] === lastDate && left.length > 0 && !g.some(x => x.live);
  const sdW = locked || !k ? 0 : liveNow && k === 1 ? liveNow.sd : sd * (lastFp != null ? 0.55 : 0.7);
  let act = null;                     // what to do with this player this week
  if (locked) act = "locked";
  else if (!g.length) act = "nogames";
  else if (out && lastFp == null) act = "out";
  else if (lastFp != null && left.length && (!k || lastFp >= V0[k])) act = "lock";
  else if (lastFp != null && left.length) act = "wait";
  else if (!left.length) act = "final";
  else act = "ahead";
  const wkMin = mean((Wm.pj[id] || []).map(x => x.min));
  // thr: lock the latest game if it beats this (decision now). thrNext: the bar after his next game
  const thr = lastFp != null && left.length ? V0[k] : null, thrNext = left.length >= 2 ? V[left.length - 1] : null;
  return {id, p, team, inj, g, played, left, k, m, sd, liveNow, fpg, gp: games.length, minutes, V, lastFp, lastDate, pts, locked, lockedOn, pass, conf, unconf, qs, means, mark, pressed, uncertain, pending, exp, sdW, act, thr, thrNext,
    today: g.find(x => x.today && !x.done) || null, wkMin, nextGames: (Wm.pjN[id] || []).length};
}

// Which of my players' games were played in the lineup (23.12.2026): a game from the bench never counts and can't be locked.
// pre = where he stood at the last look before that tip-off; post = at the first look after it, when nothing was seen before
// (a starter benched later keeps his score's game as a lineup game). Unknown = as if in the lineup.
function noteLineup(X){
  if (ASOF || !X?.me?.mp) return;
  const w = X.D.week, now = Date.now(), on = new Set((X.me.mp.starters || []).filter(id => id && id !== "0"));
  if (S.lineSeen?.w !== w) S.lineSeen = {w, pre: {}, post: {}};
  [...X.me.st.filter(Boolean), ...X.me.bench].forEach(x => {
    const g = x.left[0], d = x.played.at(-1)?.date;
    if (g && !g.live && tipAt(x.team, g.date) > now) S.lineSeen.pre[`${x.id}|${g.date}`] = +on.has(x.id);
    if (d) S.lineSeen.post[`${x.id}|${d}`] ??= +on.has(x.id);
  });
}
const benchGame = (w, id, d) => { const s = S.lineSeen, k = `${id}|${d}`; return !!s && s.w === w && (s.pre[k] ?? s.post[k]) === 0; };
// a starter whose latest game was from the bench has no score in hand
function noBenchScore(x, w){
  if (!x || x.locked || ASOF || !x.lastDate || !x.left.length || !benchGame(w, x.id, x.lastDate)) return x;
  const v = x.V[x.k] || 0;
  return {...x, benchFp: x.lastFp, lastFp: null, lastDate: null, pts: null, thr: null, pass: null, unconf: false, pending: null, uncertain: null,
    exp: v, sdW: x.k ? x.sd * 0.7 : 0, act: isOut(x.inj) ? "out" : "ahead"};
}
function rosterOfUser(D, uid){ return D.rosters.find(r => r.owner_id === uid); }
// "החלפתי" (23.12.2026): the lineup you marked counts at once, until Sleeper shows it or was read SWAP_MS after the press
// and still shows the old one. Then Sleeper decides again, and the task comes back (computeAlerts).
const SWAP_MS = 10 * 60e3;
function swapOn(week, starters){
  const m = S.swapMark;
  return !ASOF && m && m.w === week && SEA.at - m.at <= SWAP_MS && m.ins.some(id => !starters.includes(id)) ? m : null;
}
function teamWeek(D, Wm, r){
  const mp = D.matchups.find(m => m.roster_id === r.roster_id);
  let starters = ((mp && mp.starters) || r.starters || []).map(x => (x && x !== "0" ? x : null));
  const mark = r.owner_id === MY_USER_ID ? swapOn(D.week, starters) : null;
  if (mark && mark.line.every(id => !id || (r.players || []).includes(id))) starters = mark.line;
  const reserve = new Set(r.reserve || []);
  const mine = r.owner_id === MY_USER_ID;
  const st = starters.map(id => id ? (x => mine ? noBenchScore(x, D.week) : x)(pState(id, Wm, mp, D.week)) : null);
  const bench = (r.players || []).filter(id => !starters.includes(id) && !reserve.has(id)).map(id => pState(id, Wm, mp, D.week));
  const ir = [...reserve].map(id => pState(id, Wm, mp, D.week));
  // Lock-in: the score Sleeper shows counts locked games only. The API's points also add every unlocked starter's latest
  // game, which is what he would get if the week ended now (an unlocked starter gets his final game automatically).
  // Sleeper's API has no lock flag: a lock shows only once he plays again, or when you mark it here ("נעלתי").
  const cur = st.reduce((a, x) => a + (x && x.locked ? x.pts || 0 : 0), 0);
  // 06.11.2026: the sum of the resolved scores, not Sleeper's mp.points: those flip between versions (218.5/220/227 in a
  // minute) and can't show a lock of the opponent's that was marked here by hand
  const prov = st.reduce((a, x) => a + (x && x.pts || 0), 0);
  const exp = st.reduce((a, x) => a + (x ? x.exp : 0), 0);
  const v = st.reduce((a, x) => a + (x ? x.sdW * x.sdW : 0), 0);
  const nLocked = st.filter(x => x && x.locked).length;
  const nLeft = st.reduce((a, x) => a + (x && !x.locked ? x.left.length : 0), 0);
  const nToday = st.filter(x => x && !x.locked && x.today).length;
  return {r, mp, st, bench, ir, swapped: starters === mark?.line ? mark : null, cur, prov, exp, v, nLocked, nLeft, nToday, uid: r.owner_id};
}
// win chance of a against b from the two projections and their spread
const winP = (a, b) => Phi((a.exp - b.exp) / (Math.sqrt(a.v + b.v) || 1));
// what each answer to a lock does to the week: lock = the score in hand for sure, wait = what his games to come are worth.
// beat = the chance that at least one of them tops the score in hand (same m, sd and chance to play as the bar)
function lockOutcomes(x, me, op){
  const at = (e, sd) => ({x: e, exp: me.exp - x.exp + e, win: op ? winP({exp: me.exp - x.exp + e, v: me.v - x.sdW ** 2 + sd ** 2}, op) : null});
  const from = x.left.length - x.k, sd = Math.max(1, x.sd * LOCK_SD);
  const none = x.left.slice(from).reduce((a, _, i) => a * (1 - x.qs[from + i] * (1 - Phi((x.lastFp - (x.means[from + i] ?? x.m)) / sd))), 1);
  return {lock: at(x.lastFp, 0), wait: at(x.V[x.k] || 0, x.k ? x.sd * 0.55 : 0), beat: x.k ? 1 - none : 0};
}

// Tonight's lineup, the same plan as "הרכב להלילה" in engine/daily_alert.py build() (24.10.2026). Only a game played in
// the lineup counts or can be locked, so each open slot goes to whoever is worth most from tonight on: greedy by value
// with augmenting paths. Tonight = the next game day with a tip-off still ahead, once its first game is under 20 hours
// away. A starter keeps his slot unless a bench player beats him by KEEP_MARGIN; one who sits tonight but plays later
// counts SIT_FREE less, since he comes back for his next game; one done for the week keeps his score; a bench player is
// worth his bar V[k], since only the games to come count for him. Locked, about to be locked or already on stays put.
// Values are rounded to 0.1 as in week_state.json, so near ties fall the same way as on the phone.
const KEEP_MARGIN = 2.0, SIT_FREE = 2.0;
// his tip-off that day: ESPN, or 01:00 (this computer's time) the night after the US date, the earliest usual tip-off
function tipAt(team, date){
  const g = tipOf(team, date);
  if (g) return g.t;
  const d = dObj(date);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 1, 0).getTime();
}
function todayPlan(T){
  const now = ASOF ? dObj(ASOF).getTime() : Date.now(), r1 = v => Math.round(v * 10) / 10;
  const st = T.st, mine = [...st.filter(Boolean), ...T.bench], stIds = new Set(st.filter(Boolean).map(x => x.id));
  const next = x => x.left.length ? x.left[0].date : null;
  const fut = mine.filter(x => next(x) && tipAt(x.team, next(x)) > now);
  const slate = fut.map(next).sort()[0];
  const tonight = new Map(fut.filter(x => next(x) === slate).map(x => [x.id, tipAt(x.team, slate)]));
  if (!slate || Math.min(...tonight.values()) - now >= 20 * 3600e3) return {ins: [], outs: [], slate: null};
  const lockedIds = new Set(st.filter(x => x && (x.locked || (x.act === "lock" && !x.pass) || (x.lastDate && x.mark === x.lastDate))).map(x => x.id));
  const playing = new Set(st.filter(x => x && (x.g.some(g => g.live) || (next(x) && tipAt(x.team, next(x)) <= now))).map(x => x.id));   // tipped off, on any day
  const open = SLOTS.map((_, i) => i).filter(i => !st[i] || (!lockedIds.has(st[i].id) && !playing.has(st[i].id)));
  const worth = x => {
    if (tonight.has(x.id)) return stIds.has(x.id) ? r1(x.exp) + KEEP_MARGIN : x.act === "lock" || x.act === "wait" ? r1(x.thr) : r1(x.exp);
    if (stIds.has(x.id) && !isOut(x.inj)) {
      if (x.left.length) return r1(x.exp) - SIT_FREE;
      if (x.pts != null) return x.pts + KEEP_MARGIN;
    }
    return null;
  };
  const order = mine.filter(x => !lockedIds.has(x.id) && !playing.has(x.id) && !isOut(x.inj) && worth(x) != null && (stIds.has(x.id) || tonight.has(x.id)))
    .sort((a, b) => worth(b) - worth(a));
  const owner = {};          // slot index -> player
  const assign = (p, seen) => {
    for (const i of open) {
      if (seen.has(i) || !elig(p.p, SLOTS[i])) continue;
      seen.add(i);
      if (!owner[i] || assign(owner[i], seen)) { owner[i] = p; return true; }
    }
    return false;
  };
  order.forEach(p => assign(p, new Set()));
  const placed = new Set(Object.values(owner).map(p => p.id));
  const ins = order.filter(p => placed.has(p.id) && !stIds.has(p.id));
  const outs = open.filter(i => st[i] && !placed.has(st[i].id) && owner[i]).map(i => st[i]);
  // before anyone in the change tips off
  const at = ins.length ? Math.min(...[...ins, ...outs].filter(x => tonight.has(x.id)).map(x => tonight.get(x.id))) : null;
  // the lineup after the change, and what it adds to the week (worth without the margins above)
  const line = st.map((x, i) => !open.includes(i) ? x && x.id : owner[i] ? owner[i].id : x && !placed.has(x.id) ? x.id : null);
  const gain = ins.reduce((a, x) => a + (x.act === "lock" || x.act === "wait" ? x.thr : x.exp), 0) - outs.reduce((a, x) => a + x.exp, 0);
  return {ins, outs, slate, tonight, worth, at, line, gain};
}

// Minutes actually played in the latest three completed games. This is a visible signal only;
// it does not change the existing value, recommendation, injury or lock rules.
function actualMinutes(pid, p){
  const rows = seasonLog(pid).slice(-3), mins = rows.map(g => g[3] / 60).filter(Number.isFinite);
  if (!mins.length) return {average: null, baseline: null, delta: null, games: 0, rising: false};
  // Zero means the preseason forecast is missing, not a prediction of zero minutes.
  const average = mean(mins), baseline = p.pl?.min > 0 ? p.pl.min : p.min > 0 ? p.min : null;
  const week = SEA.d?.week || 1;
  const partial = week > 1 && (!HIST.weeks || Array.from({length: week - 1}, (_, i) => i + 1).some(w => !HIST.weeks[w] || HIST.partial[w]));
  const delta = baseline != null ? average - baseline : null;
  return {average, baseline, delta, games: mins.length, partial, rising: !partial && mins.length === 3 && delta != null && delta >= 5};
}
// Waiver evidence uses completed appearances from the current season.
let formMemo = {src: null, by: {}};
function formOf(p){
  const log = seasonLog(p.id);
  if (formMemo.src !== HIST.memo) formMemo = {src: HIST.memo, by: {}};
  if (formMemo.by[p.id]) return formMemo.by[p.id];
  const scores=log.map(g=>g[1]), n=scores.length;
  const fc=n?mean(scores):0;
  const last3=log.slice(-3), m3=n?mean(last3.map(g=>g[3]/60)):0, minAll=n?mean(log.map(g=>g[3]/60)):0;
  const shots = log.slice(-5).map(g => g[5]).filter(Number.isFinite);
  const today = dObj(todayUS()).getTime();
  return formMemo.by[p.id] = {n, scores, fc, m3, minAll, l3: n ? mean(last3.map(g => g[1])) : 0, fga: shots.length ? mean(shots) : null,
    ok: n >= 3 && today - dObj(log[n - 1][0]).getTime() <= 10 * DAY};
}
let marketWm = null;
function marketProjection(p, Wm=marketWm){
  const form=formOf(p);
  if(form.market && form.market.wm===Wm) return form.market;
  const log=seasonLog(p.id), fpg=p.fpg || (log.length ? mean(log.map(g=>g[1])) : 1) || 1;
  const model=blendM(fpg,p.sd || Math.max(4,0.3*fpg),p.pl,log.map(g=>gameOf(g[1],g[3],g[4],g[0])));
  const team=teamOf(p.id), q=Wm ? playQ(p.id,team,Wm) : 0.9;
  return form.market={...model,q,team,wm:Wm};
}
function marketValue(p,dates,Wm,injury,forecast=marketProjection(p,Wm)){
  if(!dates.length) return 0;
  const {m,sd,q,team}=forecast;
  const means=dates.map(date=>{
    const pj=(Wm.pj[p.id] || []).find(g=>g.date===date && g.min>0);
    return pj && !ASOF ? (m+pj.fp)/2 : m;
  });
  return lockV(m,Math.max(1,LOCK_SD*sd),dates.length,means,gameQ(q,team,dates.map(date=>({date})),injury)).at(-1);
}
const adjL=p=>{const f=marketProjection(p);return lockV(f.m,Math.max(1,LOCK_SD*f.sd),3,[],f.q).at(-1);};
// why his name is worth a look: shown beside it, not part of the value
function faWhy(x){
  const f = x.form, last = lastName(x.p.n), out = [];
  if (x.role) out.push("שינוי תפקיד: +" + Math.round(x.role.delta) + " דק׳" + (x.role.confirmed ? " · חיזוק בתחזית" : ""));
  if (x.hot) out.push(`ברצף: ${f1(f.l3)} ב-3 אחרונים`);
  if (x.actualMin && x.actualMin.rising) out.push("דקות עולות");
  if (f.fga != null && f.fga >= 15) out.push(`${Math.round(f.fga)} זריקות למשחק`);
  const news = typeof NEWS !== "undefined" && NEWS.news ? NEWS.news.filter(a => `${a.headline || ""} ${a.description || ""}`.includes(last)).length : 0;
  if (news) out.push(news === 1 ? "כתבה אחת" : `${news} כתבות`);
  return out;
}
function freeAgents(D, Wm, mineT){
  const rostered = new Set(D.rosters.flatMap(r => [...(r.players || []), ...(r.reserve || [])]));
  const trend = Object.fromEntries((D.trend || []).map(t => [t.player_id, t.count]));
  const now = ASOF ? dObj(ASOF).getTime() : Date.now(), clear = (D.lg.settings.waiver_clear_days ?? 2) * DAY;
  const waivers = {};
  D.tx.filter(t => t.status === "complete" && t.drops).forEach(t => Object.keys(t.drops).forEach(id => { const at = t.status_updated || t.created; if (now - at < clear) waivers[id] = Math.max(waivers[id] || 0, at + clear); }));
  const mineAll = mineT ? [...mineT.st.filter(Boolean), ...mineT.bench] : [];
  const worst = mineAll.filter(x => !x.p.stub).sort((a, b) => adjL(a.p) - adjL(b.p))[0] || null;
  const worstFc = worst ? formOf(worst.p).fc : 0;
  const nextWeek = SEA.sch.games.filter(g => g.week === D.week + 1);
  const list = B.players.filter(p => !rostered.has(p.id)).map(p => {
    const team = teamOf(p.id), sch = Wm.byTeam[team] || [];
    const available = Math.max(now, waivers[p.id] || 0);
    const playable = g => !g.live && tipAt(team, g.date) > available;
    const eligible = sch.filter(x => !x.done && playable(x));
    const left = eligible.length;
    const eligibleNext = nextWeek.filter(g => [g.home.team,g.away.team].includes(team) && playable(g)).map(g=>g.date).sort();
    const next = eligibleNext.length;
    const log = seasonLog(p.id), latest = log.at(-1);
    const nextDate = sch.find(g => !g.done && playable(g))?.date;
    const nextMinutes = (Wm.pj[p.id] || []).find(g => g.date === nextDate)?.min;
    const role = latest && dObj(Wm.today) - dObj(latest[0]) <= 7 * DAY ?
      SixDecisions.role(log.map(g => g[3]/60), p.pl?.min || p.min, nextMinutes) : null;
    const wkMin = mean((Wm.pj[p.id] || []).map(x => x.min)), form = formOf(p), forecast = marketProjection(p,Wm);
    return {p, team, dates:eligible.map(g=>g.date), datesNext:eligibleNext, inj: injOf(p.id), left, games: sch.length, next, role, wkMin, actualMin: actualMinutes(p.id, p), dMin: wkMin && p.min ? wkMin - p.min : 0,
      trend: trend[p.id] || 0, waiverUntil: waivers[p.id] || null, val: adjL(p), gain: worst ? adjL(p) - adjL(worst.p) : 0,
      form, forecast, fc: forecast.m, fcGain: worst ? forecast.m - worst.m : 0, hot: !!worst && form.ok && form.l3 >= form.fc + 3 && form.l3 >= worstFc + SWAP_MIN && form.m3 >= form.minAll - 2};
  });
  return {list, worst, mineAll, trend, rostered};
}

// add X, drop Y: the gain of the whole roster (best nine plus the bench), so positions count, not only value
let swapMemo = {key: "", list: []};
function bestSwaps(X, n = 3, weekly = false){
  const roster = [...X.me.st.filter(Boolean), ...X.me.bench];
  const historyReady=Array.from({length:X.D.week-1},(_,i)=>i+1).every(w=>HIST.weeks?.[w] && !HIST.partial[w]);
  const free = !historyReady || X.D.txOk === false ? [] : X.fa.list.filter(c => (c.form.ok || c.role && (c.role.confirmed || c.role.games>=2)) && !isOut(c.inj));
  const slots = X.D.lg.roster_positions.filter(s => !["BN","IR"].includes(s));
  const value=(p,dates,inj,forecast)=>marketValue(p,dates,X.Wm,inj,forecast);
  const nextGames = SEA.sch.games.filter(g => g.week === X.D.week + 1);
  const pool = roster.map(x => {
    const i = X.me.st.indexOf(x), live = x.g.some(g => g.live);
    const next = nextGames.filter(g => [g.home.team,g.away.team].includes(x.team)).map(g=>g.date).sort();
    const form=formOf(x.p);
    const remaining=x.V[x.k] || 0;
    const current=x.locked||live ? (x.pts??0) : x.pass ? remaining : Math.max(remaining,x.lastFp??remaining);
    return {id:x.id, long:adjL(x.p), pos:x.p.pos || [], keep:!!(x.locked || x.pending || x.uncertain || live), protect:!!(x.p.stub || form.n<3 || isOut(x.inj)),
      fixed:i >= 0 && (x.lastFp != null || live || x.locked) ? i : -1,
      remaining, score:[i >= 0 ? current : remaining, isOut(x.inj) ? 0 : value(x.p,next,null)]};
  });
  const candidates = free.map(c => ({id:c.p.id, long:c.val, pos:c.p.pos || [], fixed:-1,
    score:[value(c.p,c.dates,c.inj,c.forecast), value(c.p,c.datesNext,null,c.forecast)]}));
  const key = JSON.stringify([slots,pool,candidates]);
  if (swapMemo.key !== key) {
    swapMemo = {key, results:SixDecisions.swaps(pool,candidates,slots)};
  }
  const ranked=weekly ? swapMemo.results.filter(r=>r.gains[0]>0).slice().sort((a,b)=>b.gains[0]-a.gains[0]) : swapMemo.results;
  return ranked.slice(0,n).map(r=>{
    const c=free.find(c=>c.p.id===r.add), d=roster.find(x=>x.id===r.drop);
    let missGain=null;
    if(weekly && c.dates.length){
      const row=candidates.find(p=>p.id===r.add);
      const after=pool.filter(p=>p.id!==r.drop).concat({...row,score:[value(c.p,c.dates.slice(1),null,c.forecast),row.score[1]]});
      missGain=SixDecisions.starters(after,slots,0).total-SixDecisions.starters(pool,slots,0).total;
    }
    return {c,d,g:r.total,thisWeek:r.gains[0],nextWeek:r.gains[1],missGain,dropCost:r.dropCost,net:r.net};
  });
}

// ---------- "סטרים הלילה" (05.12.2026) ----------
// Nati's nightly play: add a free player whose team plays tonight, hoping for one big game to lock. In Lock-in a pickup
// is worth only what his one game adds over the slot he takes, so each open starting slot gets a bar:
//   bar  = what the slot ends at if the stream takes it tonight (the starter loses tonight's game if he plays, keeps the rest)
//   base = what the slot ends at with no stream (the starter's exp)
//   gain = q·E[max(S, bar)] + (1−q)·bar − base, S ~ Normal(mu, sd) his score tonight, q = chance he plays
// mu = the blended mean (blendM), averaged with Sleeper's projection for tonight when there is one (as in pState); sd =
// the model's spread pulled toward his own games' spread. The stream is locked when S beats the bar, so only that game
// counts: a later game he plays is ignored (a conservative value). Locked, pending or playing slots are closed.
const STREAM_SD_K = 4;        // how many games the model's spread counts for against his own games' spread
function streamDropChoices(me){
  return me.bench.filter(x=>!x.p.stub && !x.locked && !x.pending && !x.uncertain && !x.g.some(g=>g.live))
    .map(x=>({x,done:!x.left.length,v:adjL(x.p)}))
    .sort((a,b)=>(a.v-(a.done?0.5:0))-(b.v-(b.done?0.5:0))).slice(0,2);
}
function streamTonight(X){
  const {D, Wm, me, fa} = X, now = ASOF ? dObj(ASOF).getTime() : Date.now();
  const slate = Wm.dates.find(d => d >= Wm.today && Object.entries(Wm.byTeam).some(([t, a]) => a.some(g => g.date === d && !g.done && !g.live && tipAt(t, d) > now)));
  if (!slate) return null;
  const sdOf = (sd, scores) => { const n = scores.length; if (n < 3) return sd; const mu = mean(scores), v = mean(scores.map(s => (s - mu) ** 2)) * n / (n - 1);
    return Math.sqrt((STREAM_SD_K * sd * sd + n * v) / (STREAM_SD_K + n)); };
  const slots = me.st.map((x, i) => {
    const slot = SLOTS[i];
    if (!x) return {i, slot, x, open: true, bar: 0, base: 0};
    if (x.locked) return {i, slot, x, open: false, why: "locked", val: x.pts || 0};
    if (x.pending || x.uncertain) return {i, slot, x, open: false, why: "pending", val: x.pts || 0};
    if (x.g.some(g => g.live) || x.g.some(g => g.date === slate && (g.done || tipAt(x.team, slate) <= now))) return {i, slot, x, open: false, why: "playing", val: x.pts || 0};
    const tonight = x.left[0] && x.left[0].date === slate && !isOut(x.inj);
    let bar = x.exp;
    if (tonight) { const k = Math.max(0, x.k - 1), v = x.V[k] || 0; bar = x.lastFp != null && !x.pass ? Math.max(x.lastFp, v) : v; }
    return {i, slot, x, open: true, bar, base: x.exp, tonight};
  });
  const open = slots.filter(s => s.open);
  const streamModel=(id,team,inj,m,sd,scores)=>{
    const pj=(Wm.pj[id] || []).find(r=>r.date===slate);
    if(pj && !(pj.min>0) && !ASOF) return null;
    return {mu:pj && pj.min>0 && !ASOF ? (m+pj.fp)/2 : m,sd:Math.max(3,sdOf(sd,scores)),
      q:gameQ(playQ(id,team,Wm),team,[{date:slate}],inj)[0]};
  };
  const withGame=(f,bar)=>{
    const z=(f.mu-bar)/f.sd;
    return bar+f.q*((f.mu-bar)*Phi(z)+f.sd*phi(z));
  };
  // Before paying for a pickup, compare the same one-game opportunity already on the bench.
  for(const o of open){
    o.benchmark=o.base;
    for(const x of me.bench){
      if(x.locked || x.pending || x.uncertain || isOut(x.inj) || !elig(x.p,o.slot) || !x.left.some(g=>g.date===slate && !g.live && tipAt(x.team,slate)>now)) continue;
      const f=streamModel(x.id,x.team,x.inj,x.m,x.sd,formOf(x.p).scores);
      if(!f) continue;
      const v=withGame(f,o.bar);
      if(v>o.benchmark){o.benchmark=v;o.bench=x;}
    }
  }
  const list = [];
  fa.list.forEach(c => {
    if (c.dates[0] !== slate || isOut(c.inj) || c.p.stub) return;
    const s = pState(c.p.id, Wm, null, D.week);
    const f=streamModel(c.p.id,c.team,c.inj,s.m,s.sd,c.form.scores);
    if(!f) return;
    const {mu,sd,q}=f;
    const above = t => q * (1 - Phi((t - mu) / sd));
    let best = null;
    open.forEach(o => {
      if (!elig(c.p, o.slot)) return;
      const gain = withGame(f,o.bar) - o.benchmark;
      if (!best || gain > best.gain) best = {o, gain};
    });
    if (!best) return;
    const g = (Wm.byTeam[c.team] || []).find(x => x.date === slate), tp = tipOf(c.team, slate);
    list.push({c, mu, sd, q, p20: above(20), p25: above(25), pBeat: above(best.o.bar), slot: best.o, gain: best.gain, opp: g ? g.opp : "", home: g ? g.home : false, tip: tp && tp.t ? tp.t : 0});
  });
  list.sort((a, b) => b.gain - a.gain || b.p25 - a.p25);
  // a full roster needs a bench spot first: the bench player worth least over the season (adjL), never a starter (a
  // locked score stays with its slot only while he is on the roster). Done for the week breaks a near tie only: a star
  // out this week is still not the one to let go (05.12.2026: the first version offered Kawhi Leonard).
  const spots = D.lg.roster_positions.filter(p => p !== "IR").length, used = (X.myR.players || []).length - (X.myR.reserve || []).length;
  const dropChoices=streamDropChoices(me), drop=used<spots ? null : dropChoices[0] || null;
  const first = Math.min(...Object.keys(Wm.byTeam).filter(t => (Wm.byTeam[t] || []).some(g => g.date === slate && !g.done)).map(t => tipAt(t, slate)));
  return {slate, slots, open, list, drop, dropChoices, needsDrop:used>=spots, first: Number.isFinite(first) ? first : null};
}

// the closest move under the bar, for the "nothing worth it" message; call after bestSwaps


// everything a season screen needs, built from the last pull
function seasonState(){
  const D = SEA.d;
  if (!D || !SEA.sch) return null;
  const Wm = weekModel(D), myR = rosterOfUser(D, MY_USER_ID);
  marketWm = Wm;
  if (!myR) return {D, Wm, myR: null};
  const me = teamWeek(D, Wm, myR);
  const oppId = me.mp ? (D.matchups.find(m => m.matchup_id === me.mp.matchup_id && m.roster_id !== myR.roster_id) || {}).roster_id : null;
  const oppR = oppId ? D.rosters.find(r => r.roster_id === oppId) : null;
  const op = oppR ? teamWeek(D, Wm, oppR) : null;
  return {D, Wm, myR, me, oppR, op, plan: todayPlan(me), fa: freeAgents(D, Wm, me)};
}

// injury news that you haven't marked as seen
function injSeen(){ try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || null; } catch (e) { return null; } }
const injKey = id => { const i = injOf(id); return i ? `${i.s}|${i.part}` : ""; };
function injChanges(ids){
  let seen = injSeen();
  if (!seen) { seen = {}; ids.forEach(id => { seen[id] = injKey(id); }); try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {} }
  return ids.filter(id => (seen[id] ?? "") !== injKey(id) && (id in seen || injKey(id)));
}
function ackInjuries(ids){
  const seen = injSeen() || {};
  ids.forEach(id => { seen[id] = injKey(id); });
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {}
  refreshAlerts(); rerenderSeason();
}
// "נעלתי" here marks the lock on his latest game and tells the phone (sendLock), so the reminders stop there too.
// Pressed again it takes the mark back, here only. A lock Sleeper already shows (an earlier game) has nothing to mark,
// unless it is still unconfirmed (pending: Sleeper counts an earlier game, e.g. Edwards 40.5 from 21.10 while his latest
// is 21.5): the press confirms it on that game at once (25.10.2026, Nati locked him after game 1 and had no button).
function toggleLock(id, date){
  const X = seasonState(), w = X && X.myR && X.D.week; if (!w) return;
  const x = [...X.me.st.filter(Boolean), ...X.me.bench, ...X.me.ir].find(y => y.id === id);
  if (!x) return;
  S.locks = S.locks || {}; S.locks[w] = S.locks[w] || {};
  const selected = date || (x.locked ? x.lockedOn || x.lastDate : x.pending ? x.pending.date : x.lastDate);
  if (!selected || !x.played.some(g => g.date === selected)) return;
  // only what shows as locked can be cancelled: an old press Sleeper didn't confirm (pState) is pressed again as a new lock
  const cancel = x.locked && (!date || x.lockedOn === selected);
  if (!cancel) dropWait(`lock|${w}|${id}|${selected}`);
  sendLock(`${cancel ? "unlock" : "lock"}|${w}|${id}|${selected}`, x.p.n);
  save(); refreshAlerts(); rerenderSeason();
}
// "מחכה" (03.11.2026: more games left, he may still score more) and "פספסתי" close the lock alert of this game only.
// Both post missed|<lock key> as the phone's buttons do, so the phone's reminders and its missed-lock notice for this
// game stop too. After his next game the bar is checked again, and a new game over the bar is a new alert.
// Taking a wait or a miss back. unwait remembers when: ntfy replays the last 12 hours on every connect, and without it
// the old missed|<key> would bring the wait back on the next reload (gotLock).
function dropWait(key){
  if (!S.ack?.[key] && !S.lockMiss?.[key] && !S.lockWait?.[key]) return;
  delete S.ack?.[key]; delete S.lockMiss?.[key]; delete S.lockWait?.[key];
  (S.unwait = S.unwait || {})[key] = Date.now();
  S.lockOut = (S.lockOut || []).filter(k => k !== `missed|${key}`);
}
// "ביטול" of a wait or a miss (24.12.2026): when it already went out, an unlock of that game takes it back on the phone and
// on the other devices, so the lock alert opens again there too
function takeBack(key){
  const ev = parseLockEvent(key), had = S.lockWait?.[key] || S.lockMiss?.[key], queued = (S.lockOut || []).includes(`missed|${key}`);
  dropWait(key);
  if (ev && had && lockTopic() && (!queued || LSYNC.sending)) sendLock(`unlock|${ev.w}|${ev.id}|${ev.date}`, pOf(ev.id).n);
}
// a "נעלתי" that Sleeper doesn't show: take the mark back
function dropPress(id){
  const w = SEA.d?.week, d = S.locks?.[w]?.[id]; if (typeof d !== "string") return;
  sendLock(`unlock|${w}|${id}|${d}`, pOf(id).n); save(); refreshAlerts(); rerenderSeason();
}
function skipLock(key, wait){
  const ev = parseLockEvent(key); if (!ev) return;
  ackOf()[key] = Date.now();
  const skip = `missed|${key}`, name = pOf(ev.id).n;
  S.lockMiss = S.lockMiss || {};
  S.lockWait = S.lockWait || {};     // apart from S.ack: "ניקוי הכל" in the bell is not a decision to wait (23.12.2026)
  if (wait) { delete S.lockMiss[key]; S.lockWait[key] = Date.now(); } else { delete S.lockWait[key]; S.lockMiss[key] = Date.now(); }    // a miss, kept apart from a wait (30.11.2026)
  S.lockOut = (S.lockOut || []).filter(k => k !== skip); S.lockOut.push(skip); save();
  if (!wait) toast(`${name}: סומן שפוספס. התזכורות על המשחק הזה נעצרו`);
  if (wait) toast(`${name}: לא נועלים. אחרי המשחק הבא שלו הרף נבדק שוב${lockTopic() ? "" : ". כדי שגם הטלפון יפסיק להזכיר, מחברים את ערוץ ההתראות בהגדרות"}`);
  flushLocks();
  refreshAlerts(); rerenderSeason();
}
function rerenderSeason(){
  renderHeader();
  if (S.tab === "watch") renderWatch();
  if (S.tab === "week") renderWeek();
  if (S.tab === "fa") renderFA();
  if (S.tab === "inj" && typeof renderInj === "function") renderInj();
  if (S.tab === "live" && LIVE.data) renderLive();
  if (S.tab === "news") renderNews();
  if (!$("alertsPop").hidden) renderAlertsPop();
}

// ---------- locks shared with the phone, live (ntfy, 24.10.2026) ----------
// The phone's "נעלתי" posts lock|<week>|<player>|<date of his latest game> to the topic <topic>-ack (engine/notify.py),
// and daily_alert.py reads that topic on every run. Here the same topic is a live stream (ntfy's SSE, CORS *): a press on
// the phone marks the lock within a second, and "נעלתי" here posts the same key, so the phone stops its reminders on the
// next run. The topic is NTFY_TOPIC from engine/.env, pasted once in the settings (S.ntfyTopic, this browser only):
// whoever knows it can read the alerts, so it is never in the code. ntfy keeps a message 12 hours and every connect asks
// for those 12 hours again; versioned lock/unlock events prevent an older replay from undoing a newer action.
const NTFY = "https://ntfy.sh";
const LSYNC = {es: null, topic: "", state: "off", tries: 0, timer: null, openAt: 0, sending: false, rr: null, news: []};
const lockTopic = () => { const t = String(S.ntfyTopic || "").trim(); return /^[-_A-Za-z0-9]{1,60}$/.test(t) ? t : ""; };
function lockSyncStart(){
  const t = ASOF ? "" : lockTopic();
  if (t && t === LSYNC.topic && (LSYNC.es || LSYNC.timer)) return;
  if (LSYNC.es) { LSYNC.es.close(); LSYNC.es = null; }
  clearTimeout(LSYNC.timer); LSYNC.timer = null;
  LSYNC.topic = t; LSYNC.tries = 0; LSYNC.openAt = 0;
  if (t) lockConnect(); else { LSYNC.state = "off"; paintLockSync(); }
}
// A dropped stream comes back after 5 s, 10 s, 20 s ... up to 5 minutes, never in a loop: one that drops within a
// minute of opening doesn't reset the wait. EventSource's own retry is cut off, since it retries every few seconds forever.
function lockConnect(){
  LSYNC.timer = null;
  if (!window.EventSource) { LSYNC.state = "bad"; paintLockSync(); return; }
  LSYNC.state = "busy";
  const es = LSYNC.es = new EventSource(`${NTFY}/${LSYNC.topic}-ack/sse?since=12h`);
  es.onopen = () => { LSYNC.state = "on"; LSYNC.openAt = Date.now(); paintLockSync(); flushLocks(); };
  es.onmessage = e => { let m = null; try { m = JSON.parse(e.data); } catch (err) {} if (m && m.event === "message") gotLock(String(m.message || "").trim(), (m.time || 0) * 1000); };
  es.onerror = () => {
    if (LSYNC.es !== es) return;
    es.close(); LSYNC.es = null;
    LSYNC.tries = LSYNC.openAt && Date.now() - LSYNC.openAt > 60e3 ? 1 : LSYNC.tries + 1;
    LSYNC.openAt = 0; LSYNC.state = "bad";
    LSYNC.timer = setTimeout(lockConnect, Math.min(300e3, 5e3 * 2 ** (LSYNC.tries - 1)));
    paintLockSync();
  };
  paintLockSync();
}
// Versioned events retain the time of the user's action, including while offline.
// Legacy phone buttons have four fields and use ntfy's delivery timestamp (seconds).
function parseLockEvent(key, at = 0){
  const m = /^(lock|unlock)\|([1-9]\d?)\|(\d{1,20})\|(\d{4}-\d\d-\d\d)(?:\|(\d{13}))?$/.exec(key);
  if (!m) return null;
  const [, kind, w, id, date, revision] = m, d = new Date(date + "T00:00:00Z");
  if (+w > 60 || date.startsWith("0000") || !Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== date) return null;
  const stamp = revision ? +revision : +at;
  if (!Number.isFinite(stamp) || stamp < 0) return null;
  return {kind, w, id, date, at: stamp, key};
}
function applyLockEvent(ev){
  S.lockEvents = S.lockEvents || {};
  const events = S.lockEvents[ev.w] = S.lockEvents[ev.w] || {}, old = events[ev.id];
  if (old && (old.at > ev.at || (old.at === ev.at && old.key >= ev.key))) return false;
  const acks = S.lockAcks || (S.lockAcks = {});
  // Preserve the old client's local cancellation when replaying its already-seen legacy message.
  if (!old && acks[ev.key] && acks[ev.key] >= ev.at) return false;
  events[ev.id] = {at: ev.at, key: ev.key}; acks[ev.key] = ev.at;
  S.locks = S.locks || {}; const wk = S.locks[ev.w] = S.locks[ev.w] || {};
  wk[ev.id] = ev.kind === "lock" ? ev.date : false;
  // a lock or an unlock after a wait on the same game replaces it
  const lk = `lock|${ev.w}|${ev.id}|${ev.date}`, wait = S.lockWait?.[lk] || S.lockMiss?.[lk];
  if (wait && wait <= ev.at) { dropWait(lk); S.unwait[lk] = ev.at; }
  return true;
}
function gotLock(key, at){
  // "מחכה" or "פספסתי" on the phone: the lock alert of that game closes here too
  if (key.startsWith("missed|")) {
    const lk = key.slice(7);
    if (!parseLockEvent(lk) || S.lockWait?.[lk] || S.lockMiss?.[lk] || (S.unwait?.[lk] || 0) >= (at || Date.now())) return;
    ackOf()[lk] = at || Date.now(); (S.lockWait = S.lockWait || {})[lk] = at || Date.now(); save();
    clearTimeout(LSYNC.rr);
    LSYNC.rr = setTimeout(() => { refreshAlerts(); rerenderSeason(); }, 200);
    return;
  }
  const ev = parseLockEvent(key, at);
  if (!ev || !ev.at || !applyLockEvent(ev)) return;
  // Persist immediately: closing the tab during the redraw debounce must not lose a received event.
  save();
  clearTimeout(LSYNC.rr);
  LSYNC.rr = setTimeout(() => { refreshAlerts(); rerenderSeason(); }, 200);
}
function sendLock(key, name){
  const ev = parseLockEvent(key); if (!ev) return;
  const old = S.lockEvents?.[ev.w]?.[ev.id];
  const at = Math.max(Date.now(), (old?.at || 0) + 1);
  key = `${ev.kind}|${ev.w}|${ev.id}|${ev.date}|${at}`;
  applyLockEvent(parseLockEvent(key));
  // Only the latest unsent intent for this player is useful. An in-flight older post is followed by this one.
  S.lockOut = (S.lockOut || []).filter(k => { const e = parseLockEvent(k.replace(/^missed\|/, "")); return e && (e.w !== ev.w || e.id !== ev.id); });
  S.lockOut.push(key); save();
  if (!lockTopic()) { toast(`${name}: הסימון עודכן כאן. הסנכרון יושלם אחרי חיבור ערוץ ההתראות בהגדרות`); return; }
  flushLocks(name);
}
async function flushLocks(name){
  const t = lockTopic();
  if (LSYNC.sending || !t || !(S.lockOut || []).length) return;
  LSYNC.sending = true;
  let failed = false;
  try {
    while ((S.lockOut || []).length && lockTopic() === t) {
      // missed|<lock key> ("מחכה" / "פספסתי") has no version to compare: it goes out as is
      const key = S.lockOut[0], skip = key.startsWith("missed|"), ev = parseLockEvent(skip ? key.slice(7) : key);
      const current = ev && !skip && S.lockEvents?.[ev.w]?.[ev.id];
      if (!ev || (!skip && !ev.at && S.locks?.[ev.w]?.[ev.id] !== ev.date) ||
          (!skip && ev.at && current && (current.at > ev.at || (current.at === ev.at && current.key > key)))) {
        S.lockOut.shift(); continue;
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const r = await fetch(`${NTFY}/${t}-ack`, {method: "POST", body: key, credentials: "omit", signal: controller.signal});
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        S.lockOut = S.lockOut.filter(k => k !== key);
      } catch (e) { failed = true; break; }
      finally { clearTimeout(timeout); }
    }
  } finally { LSYNC.sending = false; save(); }
  if (name) toast(failed || S.lockOut.length ? `${name}: הסימון נשמר כאן וממתין לסנכרון. אנסה שוב בעדכון הבא` : `${name}: הסימון סונכרן לטלפון`);
}
function lockSyncChip(){
  const st = LSYNC.topic ? LSYNC.state : "off";
  const [txt, tip] = {on: ["מחובר לטלפון", "\"נעלתי\" בטלפון מסומן כאן מיד, ו\"נעלתי\" כאן עוצר את התזכורות בטלפון"],
    busy: ["מתחבר לטלפון…", "מתחבר לערוץ ההתראות ב-ntfy"],
    bad: ["הטלפון לא מחובר", "החיבור ל-ntfy נפל. מנסה שוב לבד, כל פעם בהפסקה ארוכה יותר"],
    off: ["לחבר לטלפון", "מדביקים בהגדרות את ערוץ ההתראות (NTFY_TOPIC מ-engine/.env), ואז \"נעלתי\" עובר בין הטלפון לכאן"]}[st];
  return `<button id="lockSync" class="btn sm lsync" type="button" onclick="openSettings()" title="${esc(tip)}"><i class="sdot ${st === "on" ? "" : st}"></i>${txt}</button>`;
}
function paintLockSync(){ const b = $("lockSync"); if (b) b.outerHTML = lockSyncChip(); }

// ---------- alerts: what needs doing, with a deadline ----------
const ALR = {list: [], tonight: null};
const ackOf = () => S.ack || (S.ack = {});
// "החלפתי", here or in the bell: the new lineup counts at once (swapOn)
function ackAlert(id){
  const P = id.startsWith("swap|") && !S.swapNo?.[id] ? seasonState()?.plan : null;
  if (P?.ins.length) S.swapMark = {w: SEA.d.week, at: Date.now(), id, line: P.line, ins: P.ins.map(y => y.id), outs: P.outs.map(y => y.id)};
  if (S.cleared) delete S.cleared[id];
  ackOf()[id] = Date.now(); save(); refreshAlerts(); rerenderSeason();
}
// "ניקוי הכל" in the alerts popover (Nati, 24.10.2026): every open alert to "handled" at once, with one undo
let lastCleared = null;
function clearAllAlerts(){ const t = Date.now(); lastCleared = openAlerts().map(a => a.id); S.cleared = S.cleared || {}; lastCleared.forEach(id => { ackOf()[id] = S.cleared[id] = t; }); save(); refreshAlerts(); rerenderSeason(); }
function undoClearAll(){ (lastCleared || []).forEach(id => { delete ackOf()[id]; if (S.cleared) delete S.cleared[id]; }); lastCleared = null; save(); refreshAlerts(); rerenderSeason(); }
function unackAlert(id){ if (id.startsWith("lock|")) takeBack(id); if (S.swapMark?.id === id) S.swapMark = null; if (S.cleared) delete S.cleared[id]; if (S.swapNo) delete S.swapNo[id]; delete ackOf()[id]; save(); refreshAlerts(); rerenderSeason(); }
// the next game of a player's team as a deadline: Israel time when ESPN has it, the US date otherwise
function dueOf(team, date){
  const g = tipOf(team, date);
  return g ? {t: g.t, txt: ilTime(g.t), live: g.state === "in"} : {t: dObj(date).getTime(), txt: dLbl(date), live: false};
}
function computeAlerts(X){
  const {D, Wm, me, op, plan, fa} = X, w = D.week, out = [];
  const all = [...me.st.filter(Boolean), ...me.bench];
  const n = x => esc(x.p.n);
  const nextDue = x => x.left[0] ? dueOf(x.team, x.left[0].date) : null;
  const vs = g => `${g.home ? "מול " : "ב-"}${esc(g.opp)}`;
  // the model no longer matches Sleeper's scoring: every number below is off until the next refresh
  if (scoringChanged(D.lg)) {
    const live = Object.entries(D.lg.scoring_settings).filter(([, v]) => v).sort().map(([k, v]) => k + v).join(",");
    out.push({id: `score|${live}`, pri: 1, kind: "lineup", ic: "target", title: "שיטת הניקוד בליגה השתנתה",
      body: "המודל עדיין בניקוד הקודם, אז הערכים, הספים והנקודות לא תואמים ל-Sleeper. מריצים את <b>refresh_data.bat</b> ומרעננים את הדף.", act: [{t: "ראיתי", ack: true}]});
  }
  // locks: starters only. A game played on the bench never counts and can't be locked (as daily_alert.py, 24.10.2026)
  me.st.filter(x => x && x.act === "lock" && !x.unconf && !x.g.some(g => g.live)).sort((a, b) => b.lastFp - a.lastFp).forEach(x => {
    const last = x.played[x.played.length - 1], k = x.left.length;
    out.push({id: `lock|${w}|${x.id}|${last.date}`, pri: 1, kind: "lock", ic: "lock", pid: x.id, title: `לנעול את ${n(x)}`,
      body: (isOut(x.inj) ? `${f1(x.lastFp)} ${vs(last)}, והוא ${esc(injTxt(x.inj))}. נועלים לפני שהמשחק הבא מתחיל.`
        : `${f1(x.lastFp)} ${vs(last)}, מעל הרף ${f1(x.thr)}. ${k === 1 ? "נשאר לו משחק אחד" : `נשארו לו ${k} משחקים`}.`),
      due: nextDue(x), dueLbl: "לפני המשחק הבא", act: [{t: "נעלתי", fn: `toggleLock('${x.id}')`, primary: true},
        {t: "מחכה", fn: `skipLock('lock|${w}|${x.id}|${last.date}',1)`}, {t: "פספסתי", fn: `skipLock('lock|${w}|${x.id}|${last.date}')`}]});
  });
  // "נעלתי" was pressed, Sleeper was read since, and he is still open there: the score is lost unless he is locked for real
  me.st.filter(x => x && x.unconf).forEach(x => out.push({id: `conf|${w}|${x.id}|${x.lastDate}|${S.lockEvents?.[w]?.[x.id]?.at || 0}`, pri: 1, kind: "lock", ic: "lock", pid: x.id,
    title: `${n(x)} עדיין פתוח ב-Sleeper`, body: `סימנת שנעלת אותו על ${f1(x.lastFp)}, אבל בקריאה האחרונה מ-Sleeper הוא לא נעול.`,
    due: nextDue(x), dueLbl: "לפני המשחק הבא", act: [{t: "נעלתי עכשיו", fn: `toggleLock('${x.id}')`, primary: true}, {t: "לא נעלתי", fn: `dropPress('${x.id}')`}]}));
  // no notice for an "uncertain" starter (Nati, 24.10.2026): the two values are his last two games, served by Sleeper's
  // older and newer copies, and a game you didn't lock before the next one started can't be locked anymore. He counts
  // his latest game and isn't locked, unless "נעלתי" was pressed: nothing to check in the app.
  // starters who score 0 unless swapped
  const ir = (D.lg.settings.reserve_slots || 0) > me.ir.length;
  me.st.forEach((x, i) => {
    if (!x) { out.push({id: `empty|${w}|${i}`, pri: 1, kind: "lineup", ic: "users", title: `משבצת ${SLOTS[i]} ריקה בהרכב`, body: "להכניס שחקן שמשחק השבוע.", act: []}); return; }
    if (x.locked) return;
    if (isOut(x.inj) && x.lastFp == null && x.left.length)
      out.push({id: `out|${w}|${x.id}|${x.inj.s}`, pri: 1, kind: "injury", ic: "shield", pid: x.id, title: `להוציא את ${n(x)} מההרכב`,
        body: `${esc(injTxt(x.inj))}${x.inj.part ? ` (${esc(x.inj.part)})` : ""}. בהרכב הוא שווה 0.${ir ? " יש מקום פנוי ב-IR." : ""}`, due: nextDue(x), dueLbl: "לפני המשחק שלו", act: [{t: "טיפלתי", ack: true}]});
    else if (!x.g.length)
      out.push({id: `nog|${w}|${x.id}`, pri: 1, kind: "lineup", ic: "clock", pid: x.id, title: `${n(x)} בלי משחקים השבוע`, body: "בהרכב הוא שווה 0. להחליף במישהו מהספסל שמשחק.", act: [{t: "טיפלתי", ack: true}]});
    else if (!x.left.length && x.lastFp == null)
      out.push({id: `fin|${w}|${x.id}`, pri: 1, kind: "lineup", ic: "clock", pid: x.id, title: `${n(x)} סיים את השבוע בלי ניקוד`, body: "אין לו עוד משחקים. משבצת שכדאי לתת למישהו שעוד משחק.", act: [{t: "טיפלתי", ack: true}]});
  });
  // tonight's lineup (todayPlan), worded as the phone's "הרכב להלילה"; its id is the phone's key, so a new plan is a new alert
  if (plan.ins.length) {
    const day = plan.slate === Wm.today ? "היום" : `ב-${dLbl(plan.slate)}`;
    const why = x => !plan.tonight.has(x.id) ? (x.left.length ? `לא משחק ${day}` : `סיים את השבוע עם ${f1(x.pts)}`) : isOut(x.inj) ? "בחוץ" : `צפי ${f1(x.exp)}`;
    const ids = a => a.map(x => x.id).sort().join(",");
    // marked "החלפתי" but Sleeper, read 10 minutes later, still shows the old lineup: a new alert
    const sid = `swap|${w}|${plan.slate}|${ids(plan.ins)}>${ids(plan.outs)}`, ack = ackOf();
    let aid = sid;
    while (ack[aid] && !S.swapNo?.[aid] && !S.cleared?.[aid] && SEA.at - ack[aid] > SWAP_MS) aid = `${sid}|again|${ack[aid]}`;
    const again = aid !== sid;
    out.push({id: aid, pri: 1, kind: "lineup", ic: "swap", title: `${again ? "ההחלפה עוד לא מופיעה ב-Sleeper: " : ""}שינוי בהרכב ${plan.slate === Wm.today ? "להיום" : `ל-${dLbl(plan.slate)}`}`,
      body: `להכניס ${plan.ins.map(x => `<b>${n(x)}</b> (צפי ${f1(plan.worth(x))})`).join(", ")} במקום ${plan.outs.length ? plan.outs.map(x => `${n(x)} (${why(x)})`).join(", ") : "המשבצת הריקה"}. משחק מהספסל לא נספר ואי אפשר לנעול אותו.`,
      due: {t: plan.at, txt: ilTime(plan.at), live: false}, dueLbl: "לפני שהמשחק הראשון מהם מתחיל", act: [{t: "החלפתי", ack: true}]});
  }
  const pick = bestSwaps(X,1)[0];
  if (pick) out.push({id:"fa|"+w+"|"+pick.c.p.id+"|"+pick.d.id, pri:2, kind:"fa", ic:"trend", pid:pick.c.p.id,
    title:esc(pick.c.p.n)+" במקום "+n(pick.d), body:"השבוע "+sg(pick.thisWeek)+" · בשבוע הבא "+sg(pick.nextWeek),
    act:[{t:"לשוק",fn:"setTab('fa')"},{t:"לא עכשיו",ack:true}]});
  for (const x of fa.list.filter(x=>x.role && !isOut(x.inj))) out.push({
    id:"role|"+w+"|"+x.p.id, pri:3, kind:"fa", ic:"trend", pid:x.p.id, title:"למעקב: "+esc(x.p.n),
    body:faWhy(x)[0], act:[{t:"לשוק",fn:"setTab('fa')"},{t:"טיפלתי",ack:true}]});
  // watchlist
  (S.faWatch || []).forEach(id => {
    if (out.some(a => a.pid === id)) return;      // already an alert to sign him
    const x = fa.list.find(y => y.p.id === id);
    if (x && x.gain > 0 && !isOut(x.inj)) out.push({id: `watch|${w}|${id}`, pri: 2, kind: "fa", ic: "star", pid: id, title: `${esc(x.p.n)} מרשימת המעקב פנוי`,
      body: `שווה ${sg(x.gain)} לשבוע מול ${fa.worst ? esc(fa.worst.p.n) : "השחקן הכי חלש שלך"}. ${x.left} משחקים שנשארו השבוע.`, act: [{t: "לשוק", fn: "setTab('fa')"}, {t: "לא עכשיו", ack: true}]});
    else if (!x && fa.rostered.has(id)) {
      const r = D.rosters.find(r => (r.players || []).includes(id));
      if (r && r.owner_id !== MY_USER_ID) out.push({id: `taken|${id}|${r.owner_id}`, pri: 3, kind: "news", ic: "star", pid: id, title: `${esc(pOf(id).n)} נלקח`,
        body: `${esc(tName(D, r.owner_id))} החתים אותו. הוא יורד מרשימת המעקב שלך.`, act: [{t: "הסר ממעקב", fn: `toggleWatch('${id}')`}]});
    }
  });
  // injury news on my roster since you last looked
  const myIds = [...all, ...me.ir].map(x => x.id);
  injChanges(myIds).forEach(id => {
    const x = [...all, ...me.ir].find(y => y.id === id), i = injOf(id); if (!x) return;
    out.push({id: `inj|${id}|${injKey(id)}`, pri: i && isOut(i) ? 2 : 3, kind: "injury", ic: "shield", pid: id,
      title: i ? `עדכון פציעה: ${n(x)}` : `${n(x)} חזר לשחק`,
      body: i ? `${esc(injTxt(i))}${i.part ? ` (${esc(i.part)})` : ""}.${(() => { const e = espnInjOf(id); return e && e.ret ? ` ${retTxt(e.ret)}.` : ""; })()}` : "כבר לא ברשימת הפצועים.",
      act: [{t: "ראיתי", fn: `ackInjuries(['${id}'])`}]});
  });
  const rank = {1: 0, 2: 1, 3: 2};
  return out.sort((a, b) => (rank[a.pri] - rank[b.pri]) || ((a.due ? a.due.t : 9e15) - (b.due ? b.due.t : 9e15)));
}
// tonight (the next game day): who plays, when, and the bar to lock after the game
function tonightInfo(X){
  const {Wm, me, op} = X;
  const all = [...me.st.filter(Boolean), ...me.bench];
  const day = Wm.dates.find(d => d >= Wm.today && all.some(x => x.g.some(g => g.date === d && !g.done)));
  if (!day) return null;
  const start = new Set(me.st.filter(Boolean).map(x => x.id));
  const rows = all.filter(x => x.g.some(g => g.date === day && !g.done)).map(x => {
    const g = x.g.find(y => y.date === day), rest = x.left.length - 1;
    return {x, g, start: start.has(x.id), bar: x.locked ? null : rest >= 1 ? x.V[rest] : null, last: !x.locked && rest === 0, tip: tipOf(x.team, day)};
  }).sort((a, b) => (b.start - a.start) || ((a.tip ? a.tip.t : 0) - (b.tip ? b.tip.t : 0)) || (b.x.m - a.x.m));
  const oppN = op ? [...op.st.filter(Boolean), ...op.bench].filter(x => x.g.some(g => g.date === day && !g.done)).length : 0;
  return {day, rows, oppN};
}
function refreshAlerts(quiet){
  const X = seasonState();
  if (!X || !X.myR) return;
  noteLineup(X);
  ALR.list = computeAlerts(X);
  ALR.score = X.op ? {me: X.me.cur, op: X.op.cur} : null;
  ALR.tonight = tonightInfo(X);
  pruneAcks();
  if (!quiet) notifyNew();
  updateBell();
}
const openAlerts = () => ALR.list.filter(a => !ackOf()[a.id]);
function pruneAcks(){
  const old = Date.now() - 21 * DAY;
  [S.ack, S.notified, S.lockAcks, S.lockMiss, S.lockWait, S.unwait, S.swapNo, S.cleared].forEach(o => o && Object.keys(o).forEach(k => { if (o[k] < old) delete o[k]; }));
}
// a system notification for alerts you haven't been told about, only while the page is in the background
let firstAlerts = true;
function notifyNew(){
  const sent = S.notified || (S.notified = {});
  const fresh = openAlerts().filter(a => a.pri <= 2 && !sent[a.id]);
  fresh.forEach(a => { sent[a.id] = Date.now(); });
  if (fresh.length && document.hidden && !firstAlerts && S.sound) {
    try {
      if (window.Notification && Notification.permission === "granted") {
        const a = fresh[0];
        new Notification(fresh.length > 1 ? `${strip(a.title)} (ועוד ${fresh.length - 1})` : strip(a.title), {body: strip(a.body), tag: "sixpack-" + a.id});
      }
    } catch (e) {}
    if (fresh.some(a => a.pri === 1)) beep();
  }
  firstAlerts = false;
  save();
}
function updateBell(){
  const n = openAlerts().filter(a => a.pri <= 2).length, urgent = openAlerts().some(a => a.pri === 1);
  const b = $("bellN");
  if (b) { b.hidden = !n; b.textContent = n; b.classList.toggle("hot", urgent); }
  if (inSeason()) document.title = n ? `(${n}) Six Pack` : "Six Pack";
}
function alertRow(a, done){
  const due = a.due ? `<span class="due ${a.due.live ? "live" : ""}" title="${esc(a.dueLbl || "")}">${ric("clock")}${a.due.live ? "משחק עכשיו" : esc(a.due.txt)}</span>` : "";
  const acts = done ? `<button class="btn sm ghost" onclick="unackAlert('${esc(a.id)}')">החזר</button>`
    : a.act.map(x => `<button class="btn sm ${x.primary ? "primary" : ""}" onclick="${x.ack ? `ackAlert('${esc(a.id)}')` : esc(x.fn)}">${esc(x.t)}</button>`).join("");
  const who = a.pid ? av(pOf(a.pid), 32) : `<span class="al-ic">${ric(a.ic)}</span>`;
  return `<li class="al-i k-${a.kind} p${a.pri} ${done ? "done" : ""}">
    <span class="al-who">${who}<i class="al-badge">${ric(a.ic)}</i></span>
    <div class="al-b"><b>${a.title}</b><p>${a.body}</p></div>
    <div class="al-side">${due}<span class="al-acts">${acts}</span></div></li>`;
}

// ---------- the alerts popover in the header ----------
function toggleAlertsPop(){
  const p = $("alertsPop");
  if (!p.hidden) { closeAlertsPop(); return; }
  if (!SEA.d && inSeason()) maybeFetchSeason();
  renderAlertsPop(); p.hidden = false; $("bellBtn").setAttribute("aria-expanded", "true");
}
function closeAlertsPop(){ $("alertsPop").hidden = true; $("bellBtn").setAttribute("aria-expanded", "false"); }
function renderAlertsPop(){
  const list = openAlerts(), perm = window.Notification ? Notification.permission : "denied";
  const nt = !window.Notification ? "" : perm === "granted" && S.sound ? `<span class="muted">התראות דפדפן פעילות</span>`
    : perm === "denied" ? `<span class="muted">התראות הדפדפן חסומות בהגדרות הדפדפן</span>`
    : `<button class="btn sm" onclick="enableNotifications()">${ric("bell")}הפעלת התראות דפדפן</button>`;
  if (list.length) lastCleared = null;   // the undo is for the clear that just emptied the list
  $("alertsPop").innerHTML = `<div class="pop-h"><b>התראות</b><span class="muted">${list.length ? `${list.length} פתוחות` : "אין התראות פתוחות"}</span>${list.length > 1 ? `<button class="btn sm ghost clr" onclick="clearAllAlerts()">ניקוי הכל</button>` : lastCleared && lastCleared.length ? `<button class="btn sm ghost clr" onclick="undoClearAll()">ביטול הניקוי</button>` : ""}<button class="x" aria-label="סגירה" onclick="closeAlertsPop()">${IC.x}</button></div>
    ${list.length ? `<ol class="al compact">${list.map(a => alertRow(a)).join("")}</ol>` : `<p class="empty-note pop-empty">${SEA.d ? "הכל מסודר. כשיהיה משחק לנעול, שינוי להרכב או החתמה ששווה לעשות, זה יופיע כאן." : "מושך את השבוע מ-Sleeper…"}</p>`}
    <div class="pop-f">${nt}<button class="btn sm" onclick="closeAlertsPop();setTab('week')">למרכז הפעולות</button></div>`;
}
async function enableNotifications(){
  try { const r = await Notification.requestPermission(); if (r === "granted") { S.sound = true; save(); new Notification("Six Pack", {body: "התראות פעילות. תקבל הודעה כשיש משחק לנעול או החלפה לעשות."}); } } catch (e) {}
  renderAlertsPop();
}
// composedPath, not contains: a button in the popover re-renders it, so by now the clicked button is no longer inside it
// and the popover closed on every action (Nati, 24.10.2026). The path is fixed when the click happens.
document.addEventListener("click", e => { const p = $("alertsPop"), path = e.composedPath(); if (p && !p.hidden && !path.includes(p) && !path.some(n => n.id === "bellBtn")) closeAlertsPop(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("alertsPop") && !$("alertsPop").hidden) closeAlertsPop(); });

// header in season: the week, the live score of my matchup and when Sleeper was last read
function seasonHeader(){
  const clock = $("clock"), chip = $("syncChip"), D = SEA.d;
  clock.className = "clock sbug";
  chip.title = "לחיצה מושכת הכל עכשיו, כולל פציעות";
  $("bellBtn").hidden = false;
  if (!D) { clock.textContent = "עונה 26/27"; chip.innerHTML = `<i class="sdot ${SEA.err ? "bad" : "busy"}"></i><span class="sync-t">${SEA.err ? "Sleeper: שגיאה" : "טוען מ-Sleeper…"}</span>`; return; }
  const myR = rosterOfUser(D, MY_USER_ID), mp = myR && D.matchups.find(m => m.roster_id === myR.roster_id);
  const op = mp && D.matchups.find(m => m.matchup_id === mp.matchup_id && m.roster_id !== mp.roster_id);
  const oppUid = op && (D.rosters.find(r => r.roster_id === op.roster_id) || {}).owner_id;
  const a = ALR.score ? ALR.score.me : 0, b = ALR.score ? ALR.score.op : 0;
  clock.innerHTML = `<span class="sbug-wk">שבוע <b class="num">${D.week}</b></span>${op ? `<span class="sbug-t">${esc(tName(D, MY_USER_ID))}</span><b class="num ${a >= b ? "lead" : ""}">${f1(a)}</b><span class="sbug-sep">:</span><b class="num ${b > a ? "lead" : ""}">${f1(b)}</b><span class="sbug-t">${esc(tName(D, oppUid))}</span>` : ""}`;
  const ago = Math.round((Date.now() - SEA.at) / 60000);
  chip.innerHTML = `<i class="sdot ${SEA.loading ? "busy" : SEA.err ? "bad" : ""}"></i><span class="sync-t">${SEA.loading ? "מעדכן…" : ago ? `עודכן לפני ${ago} דק'` : "עודכן עכשיו"}</span>`;
}

// ---------- shared bits ----------
const injBadge = i => i ? `<span class="ib ${injCls(i)}" title="${esc([i.s, i.part, i.note].filter(Boolean).join(" · "))}">${esc(injTxt(i))}</span>` : "";
const uOf = (D, uid) => D.users.find(u => u.user_id === uid);
const tName = (D, uid) => { const u = uOf(D, uid); return u ? ((u.metadata && u.metadata.team_name) || u.display_name) : "—"; };
const pName = x => x.p.stub ? `<span>${esc(x.p.n)}</span>` : nameLink(x.p);
const fmtShort = d => `${d.getUTCDate()}.${d.getUTCMonth() + 1}`;
function weekRange(Wm){ return Wm.dates.length ? `${fmtShort(dObj(Wm.dates[0]))}–${fmtShort(dObj(Wm.dates[Wm.dates.length - 1]))}` : ""; }
const recOf = r => `<bdi dir="ltr">${r.settings.wins || 0}-${r.settings.losses || 0}</bdi>`;
function rankOf(D, rid){
  const pts = r => (r.settings.fpts || 0) + (r.settings.fpts_decimal || 0) / 100;
  return [...D.rosters].sort((a, b) => ((b.settings.wins || 0) - (a.settings.wins || 0)) || (pts(b) - pts(a))).findIndex(r => r.roster_id === rid) + 1;
}
function seasonGate(out){
  if (SEA.d) return false;
  out.innerHTML = SEA.err ? `<div class="panel empty-panel"><p>לא הצלחתי למשוך נתונים מ-Sleeper (${esc(SEA.err)}). בודקים חיבור לאינטרנט ולוחצים על רענון.</p><button class="btn" onclick="fetchSeason()">רענון</button></div>`
    : `<div class="dgrid">${["s12 sk-h1", "s7 sk-h2", "s5 sk-h2", "s12 sk-h3"].map(c => `<div class="panel skel ${c}"></div>`).join("")}</div>`;
  maybeFetchSeason();
  return true;
}

// ---------- "השבוע שלי" ----------
// Rows of blocks (אפיון-דשבורד.md): the matchup in four blocks, then what to do / tonight / head to head,
// the week board, and swaps / injuries / the league's week. Each block draws its own content.
function renderWeek(){
  const out = $("weekOut");
  startSeasonTimer();
  if (seasonGate(out)) return;
  const X = seasonState();
  if (!X || !X.myR) { out.innerHTML = `<div class="panel empty-panel"><p>לא מצאתי את הקבוצה שלך בליגה הזאת.</p></div>`; return; }
  const {D, Wm, me, op, oppR, myR} = X;
  const all = [...me.st.filter(Boolean), ...me.bench];
  const cMe = ucol(MY_USER_ID), cOp = op ? ucol(op.uid) : GRAY, oppName = op ? esc(tName(D, op.uid)) : "";
  const T = ALR.tonight;

  // ---- row 1: the matchup, the projection, the locks, the days ----
  let row1;
  if (op) {
    const pw = winP(me, op), lead = me.cur - op.cur;
    const team = (TW, R, uid, mine) => `<div class="mu-t">${uAvatar(uOf(D, uid), 38)}<div class="mu-n"><b>${esc(tName(D, uid))}</b><span>${mine ? "אתה · " : ""}${recOf(R)} · מקום ${rankOf(D, R.roster_id)}</span></div>
      <div class="mu-s"><strong class="fig ${(mine ? lead >= 0 : lead < 0) ? "lead" : ""}" title="${mine ? "נעול: מה ש-Sleeper סופר עכשיו" : "נעילות של היריב מזוהות רק אחרי שהשחקן שיחק משחק נוסף, אז זה לפחות הניקוד שלו"}">${f1(TW.cur)}</strong>
        <span title="כל פותח לא נעול מקבל את המשחק האחרון שלו בשבוע">אם נגמר עכשיו <b class="num">${f1(TW.prov)}</b></span></div></div>`;
    const matchup = `<section class="panel b-mu"><div class="ph"><h2>המאץ' · שבוע ${D.week}</h2><span class="meta"><bdi dir="ltr">${weekRange(Wm)}</bdi></span></div>
      ${team(me, myR, MY_USER_ID, true)}${team(op, oppR, op.uid, false)}
      <div class="mu-p"><div class="tug" role="img" aria-label="סיכוי לנצח ${Math.round(pw * 100)}%"><i style="width:${(pw * 100).toFixed(1)}%;background:${cMe}"></i><i style="width:${((1 - pw) * 100).toFixed(1)}%;background:${cOp}"></i></div>
        <div class="mu-pl"><span><b class="fig ${pw >= 0.5 ? "good" : "bad"}">${Math.round(pw * 100)}%</b> סיכוי לנצח</span><span class="muted">${lead > 0 ? `מוביל ב-${f1(lead)}` : lead < 0 ? `מפגר ב-${f1(-lead)}` : "שוויון"} בנעול</span></div></div></section>`;

    // locked (team colour) and what the games left should still add (projection colour), on one scale
    const maxE = Math.max(me.exp, op.exp, 1);
    const pjRow = (TW, uid, nm) => { const rest = Math.max(0, TW.exp - TW.cur);
      return `<div class="pj"><div class="pj-h"><span class="who">${mdot(uid)}${nm}</span><b class="fig">${f1(TW.exp)}</b></div>
        <div class="pj-b" role="img" aria-label="נעול ${f1(TW.cur)}, צפוי עוד ${f1(rest)}"><i style="width:${(TW.cur / maxE * 100).toFixed(1)}%;background:${uid === MY_USER_ID ? cMe : cOp}"></i><i class="ex" style="width:${(rest / maxE * 100).toFixed(1)}%"></i></div>
        <div class="pj-s"><span>נעול <b class="num">${f1(TW.cur)}</b></span><span>עוד צפוי <b class="num">${f1(rest)}</b></span></div></div>`; };
    const dExp = me.exp - op.exp;
    const proj = `<section class="panel b-pj"><div class="ph"><h2>צפי לסוף השבוע</h2><span class="meta">${dExp >= 0 ? `לפני ב-${f1(dExp)}` : `אחרי ב-${f1(-dExp)}`}</span></div>
      ${pjRow(me, MY_USER_ID, "אתה")}${pjRow(op, op.uid, oppName)}
      <div class="legend-row"><span><i class="bx" style="background:var(--label)"></i>נעול (בצבע הקבוצה)</span><span><i class="bx" style="background:var(--proj)"></i>צפוי מהמשחקים שנשארו</span></div></section>`;

    // one pip per starter slot
    const pip = (x, s) => {
      if (!x) return `<i class="pip none" title="${s}: ריק"></i>`;
      const st = x.locked ? "lk" : x.left.length ? "open" : x.g.length ? "fin" : "none";
      const lbl = {lk: `נעול על ${f1(x.pts || 0)}`, open: `פתוח, ${x.left.length} משחקים נשארו`, fin: "סיים בלי נעילה: נספר המשחק האחרון", none: "אין משחקים"}[st];
      return `<i class="pip ${st} ${!x.locked && isOut(x.inj) ? "hurt" : ""}" title="${s} · ${esc(x.p.n)} · ${lbl}"></i>`; };
    const pipRow = (TW, uid, nm) => `<div class="pp"><div class="pp-h"><span class="who">${mdot(uid)}${nm}</span><b class="fig">${TW.nLocked}<small>/${SLOTS.length}</small></b></div>
      <div class="pp-r">${TW.st.map((x, i) => pip(x, SLOTS[i])).join("")}</div></div>`;
    const locks = `<section class="panel b-lk"><div class="ph"><h2>נעולים</h2><span class="meta">משבצת לכל פותח</span></div>
      ${pipRow(me, MY_USER_ID, "אתה")}${pipRow(op, op.uid, oppName)}
      <div class="pp-sl">${SLOTS.map(s => `<span>${s}</span>`).join("")}</div>
      <div class="legend-row"><span><i class="pip lk"></i>נעול</span><span><i class="pip open"></i>פתוח</span><span><i class="pip fin"></i>סיים</span><span><i class="pip open hurt"></i>פצוע</span></div></section>`;

    // games per day, mine against his; the next game day is the spotlight
    const oppAll = [...op.st.filter(Boolean), ...op.bench];
    const cnt = (list, d) => list.filter(x => x.g.some(g => g.date === d)).length;
    const nextDay = Wm.dates.find(d => d >= Wm.today && all.some(x => x.g.some(g => g.date === d && !g.done)));
    const maxDay = Math.max(1, ...Wm.dates.map(d => Math.max(cnt(all, d), cnt(oppAll, d))));
    const days = `<section class="panel b-dy"><div class="ph"><h2>משחקים לפי יום</h2><span class="meta">כמה שחקנים משחקים</span></div>
      <div class="dyc">${Wm.dates.map(d => { const a = cnt(all, d), b = cnt(oppAll, d), when = d < Wm.today ? "past" : d === Wm.today ? "today" : "";
        return `<div class="dyc-d ${when} ${d === nextDay ? "next" : ""}" title="${dLbl(d)}: ${a} שלך, ${b} של ${oppName}">
          <div class="dyc-cols"><span class="dyc-c" style="--h:${(a / maxDay * 100).toFixed(1)}%;--c:${cMe}"><b>${a}</b></span><span class="dyc-c" style="--h:${(b / maxDay * 100).toFixed(1)}%;--c:${cOp}"><b>${b}</b></span></div>
          <span class="dyc-l">${WD[dObj(d).getUTCDay()]}'<small>${dObj(d).getUTCDate()}.${dObj(d).getUTCMonth() + 1}</small></span></div>`; }).join("")}</div>
      <div class="legend-row"><span><i class="bx" style="background:${cMe}"></i>אתה</span><span><i class="bx" style="background:${cOp}"></i>${oppName}</span><span><i class="bx" style="background:var(--spot)"></i>יום המשחקים הבא</span></div></section>`;
    row1 = `<div class="row r4">${matchup}${proj}${locks}${days}</div>`;
  } else row1 = `<div class="row r1"><section class="panel empty-panel"><p>אין מאץ'אפ לשבוע ${D.week} עדיין.</p></section></div>`;

  // ---- row 2: what to do now, tonight, head to head ----
  const open = openAlerts(), done = ALR.list.filter(a => ackOf()[a.id]);
  const nUrg = open.filter(a => a.pri === 1).length, nChk = open.filter(a => a.pri === 2).length;
  const ac = `<section class="panel ac"><div class="ph"><h2>מה לעשות עכשיו</h2><span class="meta">${nUrg ? `<span class="pill bad">${nUrg} דחופים</span>` : ""}${nChk ? `<span class="pill">${nChk} לבדוק</span>` : ""}</span>
      <span class="ph-act">${lockSyncChip()}<a class="btn sm" href="${SLEEPER_URL}" target="_blank" rel="noopener">${ric("ext")}Sleeper</a></span></div>
    ${open.length ? `<ol class="al">${open.map(a => alertRow(a)).join("")}</ol>` : `<div class="al-empty">${ric("check")}<div><b>הכל מסודר</b><p>אין משחק לנעול, שינוי בהרכב או החתמה ששווה לעשות כרגע. ההתראה הבאה תגיע כשמשחק ייגמר.</p></div></div>`}
    ${done.length ? `<details class="al-done"><summary>טופלו (${done.length})</summary><ol class="al compact">${done.map(a => alertRow(a, true)).join("")}</ol></details>` : ""}</section>`;
  const tRow = r => `<div class="tn-r">${av(r.x.p, 26)}<span class="tn-n">${pName(r.x)} ${injBadge(r.x.inj)}</span>
      <span class="tn-o" dir="ltr">${r.g.home ? "vs" : "@"} ${esc(r.g.opp)}</span>
      <span class="tn-t">${r.tip ? (r.tip.state === "in" ? `<b class="live-dot">חי</b>` : ilTime(r.tip.t, T.day !== Wm.today)) : ""}</span>
      <span class="tn-s">${r.x.locked ? `<span class="tag2 ok">נעול</span>` : r.last ? `<span class="tag2" title="המשחק האחרון שלו השבוע: נספר בכל מקרה">אחרון</span>` : `<span class="tag2 pj" title="אחרי המשחק: נועלים אם הוא עבר את המספר הזה">רף <b class="num">${f1(r.bar)}</b></span>`}</span></div>`;
  const tStart = T ? T.rows.filter(r => r.start) : [], tBench = T ? T.rows.filter(r => !r.start) : [];
  const tonight = `<section class="panel b-tn"><div class="ph"><h2><i class="spot-dot"></i>${T && T.day === Wm.today ? "הלילה" : "יום המשחקים הבא"}</h2><span class="meta">${T ? `${dLbl(T.day)} · ${T.rows.length} שלך · ${T.oppN} של היריב` : ""}</span></div>
    ${T ? `<div class="tn-l">${tStart.map(tRow).join("")}</div>
      ${tBench.length ? `<div class="tn-bn"><span class="tn-bk">ספסל</span><span class="tn-fs">${tBench.map(r => `<span title="${esc(r.x.p.n)} · ${r.g.home ? "vs" : "@"} ${esc(r.g.opp)}${r.bar != null ? ` · רף ${f1(r.bar)}` : ""}">${av(r.x.p, 24)}</span>`).join("")}</span><span class="tn-bt">${tBench.map(r => esc(r.x.p.n.split(" ").slice(-1)[0])).join(", ")}</span></div>` : ""}
      <p class="hint">רף = נועלים אחרי המשחק אם הניקוד מעליו. שעון ישראל.</p>`
      : `<p class="empty-note">אין לך עוד משחקים השבוע.</p>`}</section>`;
  let hh = "";
  if (op) {
    const ds = SLOTS.map((s, i) => { const a = me.st[i], b = op.st[i]; return {s, a, b, d: (a ? a.exp : 0) - (b ? b.exp : 0)}; });
    const mx = Math.max(1, ...ds.map(r => Math.abs(r.d))), sum = ds.reduce((x, r) => x + r.d, 0);
    const nm = x => x ? `<span class="hh-p">${x.p.stub ? esc(x.p.n) : nameLink(x.p)}</span>${x.locked ? `<span class="lk" title="נעול">${ric("lock")}</span>` : ""}` : `<span class="muted">ריק</span>`;
    hh = `<section class="panel b-hh"><div class="ph"><h2>ראש בראש לפי עמדה</h2><span class="meta">הפרש בצפי · סך הכל <b class="num ${sum >= 0 ? "good" : "bad"}">${sg(sum)}</b></span></div>
      <div class="hh-h"><span></span><span>אתה</span><span class="hh-c">יתרון</span><span>${oppName}</span><span></span></div>
      <div class="hh-l">${ds.map(r => `<div class="hh-r"><span class="pos ${posGroup(r.s)}">${r.s}</span><span class="hh-n a">${nm(r.a)}</span>
        <span class="hh-b" role="img" aria-label="${r.d >= 0 ? "יתרון לך" : "יתרון ליריב"} ${f1(Math.abs(r.d))}"><span class="hh-half me">${r.d > 0 ? `<i style="width:${(r.d / mx * 100).toFixed(1)}%;background:${cMe}"></i>` : ""}</span><span class="hh-half op">${r.d < 0 ? `<i style="width:${(-r.d / mx * 100).toFixed(1)}%;background:${cOp}"></i>` : ""}</span></span>
        <span class="hh-n b">${nm(r.b)}</span><b class="hh-d num ${r.d >= 0 ? "good" : "bad"}">${sg(r.d)}</b></div>`).join("")}</div></section>`;
  }
  // the swaps (built below) sit under what to do now, so the three columns end at about the same height
  const row2 = fa => op ? `<div class="row w534"><div class="stack">${ac}${fa}</div>${tonight}${hh}</div>` : `<div class="row r2"><div class="stack">${ac}${fa}</div>${tonight}</div>`;

  // ---- row 3: the week board, one row per player, one column per day ----
  const dayCount = d => all.filter(x => x.g.some(g => g.date === d)).length;
  const cellOf = (x, d) => {
    const g = x.g.find(y => y.date === d);
    if (!g) return `<td class="dc none"></td>`;
    const opp = `${g.home ? "" : "@"}${g.opp}`;
    if (g.done && g.fp != null) {
      const isLocked = x.lockedOn === d, counted = !x.locked && x.lastFp === g.fp && x.played[x.played.length - 1].date === d;
      const cls = g.fp >= x.m * 1.15 ? "hi" : g.fp <= x.m * 0.8 ? "lo" : "";
      return `<td class="dc done ${cls} ${isLocked ? "lockd" : counted ? "cnt" : ""}" title="${esc(opp)}"><b class="num">${f1(g.fp)}</b>${isLocked ? `<i>${ric("lock")}</i>` : ""}</td>`;
    }
    if (g.done) return `<td class="dc dnp" title="${esc(opp)}">לא שיחק</td>`;
    const tip = tipOf(x.team, d);
    return `<td class="dc fut ${g.today ? "today" : ""} ${g.live ? "live" : ""}" title="${tip ? "פתיחה " + ilTime(tip.t) + " שעון ישראל" : ""}"><span dir="ltr">${esc(opp)}</span></td>`;
  };
  const ACT = {locked: ["נעול", "ok"], lock: ["לנעול", "go"], wait: ["לחכות", ""], ahead: ["עוד לא שיחק", "muted"], final: ["סיים", "muted"], nogames: ["אין משחקים", "bad"], out: ["פצוע", "bad"]};
  const rowOf = (x, slot) => `<tr class="${slot ? "" : "bn"}">
      <td class="w-slot">${slot ? `<span class="pos ${posGroup(slot)}">${slot}</span>` : `<span class="pos bn">${slot === "" ? "IR" : "BN"}</span>`}</td>
      <td class="w-pl"><div class="pcell">${av(x.p, 28)}<div><div class="nm">${pName(x)} ${injBadge(x.inj)}</div><div class="psub">${esc(x.team)} · <span title="תחזית למשחק, ממנה הרף. לפני העונה ${f1(x.fpg)}${x.minutes != null ? `. הדקות וכל קטגוריה לדקה לומדות מ-${x.gp} המשחקים שלו העונה, בניקוד של הליגה: ${f1(x.minutes)} דקות (לפני העונה ${f1(x.p.pl.min)})` : `, ביחד עם ${x.gp} המשחקים שלו העונה`}">${f1(x.m)} למשחק</span></div></div></div></td>
      ${Wm.dates.map(d => cellOf(x, d)).join("")}
      <td class="num w-cur"><b class="${x.locked ? "" : "prov"}" title="${x.locked ? "נעול" : "לא נעול: המשחק האחרון שלו. נספר רק אם תנעל, או אוטומטית אם זה המשחק האחרון שלו בשבוע"}">${x.pts != null ? f1(x.pts) : "—"}</b></td>
      <td class="num w-thr">${x.locked ? "" : (x.act === "lock" || x.act === "wait") ? `<b>${f1(x.thr)}</b>` : x.thrNext != null ? `<span title="הרף אחרי המשחק הבא שלו">${f1(x.thrNext)}</span>` : ""}</td>
      <td class="w-act"><button class="act ${ACT[x.act][1]}" onclick="toggleLock('${x.id}')" title="לחיצה מסמנת או מבטלת נעילה (אם נעלת ב-Sleeper והמערכת לא זיהתה)">${ACT[x.act][0]}</button></td>
    </tr>`;
  const board = `<div class="row r1"><section class="panel wk-board"><div class="ph"><h2>הלוח של השבוע</h2>
      <span class="legend-k"><span><i class="lgk cnt"></i>נספר עכשיו</span><span><i class="lgk lockd"></i>נעול</span><span><i class="lgk hi"></i>מעל הממוצע שלו</span><span><b class="pj-t">רף</b> = נועלים אם המשחק האחרון מעליו</span></span></div>
    <div class="tablewrap"><table class="std wk"><thead><tr><th></th><th>שחקן</th>${Wm.dates.map(d => `<th class="dh ${d === Wm.today ? "today" : ""}">${dLbl(d)}<small>${dayCount(d)} שלך</small></th>`).join("")}<th title="נעול = מודגש. אפור = המשחק האחרון של שחקן לא נעול">נספר</th><th title="נועלים את המשחק האחרון אם הוא מעל המספר הזה">רף</th><th>מה לעשות</th></tr></thead>
    <tbody>${me.st.map((x, i) => x ? rowOf(x, SLOTS[i]) : "").join("")}<tr class="sep"><td colspan="${Wm.dates.length + 5}">ספסל</td></tr>${me.bench.map(x => rowOf(x, null)).join("")}${me.ir.map(x => rowOf(x, "")).join("")}</tbody></table></div></section></div>`;

  // ---- row 4: swaps, injuries, the league's week ----
  const sw = bestSwaps(X, 4), mxG = Math.max(0.1, ...sw.map(s => s.g));
  const faHtml = `<section class="panel b-sw"><div class="ph"><h2>החלפות בשוק</h2><span class="ph-act"><button class="btn sm" onclick="setTab('fa')">לכל השוק</button></span></div>
    ${sw.length ? `<div class="swl">${sw.map(s => { const a = seasonSum(s.c.p.id);
      return `<div class="swr g">${av(s.c.p, 28)}<div class="swr-t"><b>${nameLink(s.c.p)} ${injBadge(s.c.inj)}</b><span>במקום ${esc(s.d.p.n)} · ${s.c.left} משחקים${a ? ` · בפועל ${f1(a.avg)}` : ""}</span></div>
        <span class="gbar" role="img" aria-label="רווח ${f1(s.g)}"><i style="width:${(s.g / mxG * 100).toFixed(1)}%"></i></span><b class="num good">${sg(s.g)}</b></div>`; }).join("")}</div>`
      : `<p class="empty-note">אין כרגע שחקן פנוי שמשפר את הסגל שלך.</p>`}
    <p class="hint">הפס = כמה הסגל כולו מרוויח בשבוע, כולל עמדות.</p></section>`;
  const myIds = [...all, ...me.ir].map(x => x.id), oppIds = op ? [...op.st.filter(Boolean), ...op.bench, ...op.ir].map(x => x.id) : [];
  const fresh = injChanges(myIds);
  const injList = [...myIds.map(id => [id, true]), ...oppIds.map(id => [id, false])].filter(([id]) => injOf(id) || fresh.includes(id));
  const injHtml = `<section class="panel b-inj"><div class="ph"><h2>פציעות</h2><span class="meta">${injList.filter(x => x[1]).length} אצלך · ${injList.filter(x => !x[1]).length} אצל היריב</span>${fresh.length ? `<span class="ph-act"><button class="btn sm" onclick='ackInjuries(${JSON.stringify(fresh)})'>ראיתי (${fresh.length})</button></span>` : ""}</div>
    ${injList.length ? `<div class="injl">${injList.sort((a, b) => (fresh.includes(b[0]) - fresh.includes(a[0])) || (b[1] - a[1])).map(([id, mine]) => {
      const x = pOf(id), i = injOf(id), e = espnInjOf(id);
      return `<div class="inj ${fresh.includes(id) ? "new" : ""}"><span class="inj-who" style="--r:${mine ? cMe : cOp}">${av(x, 30)}</span><div class="inj-t"><b>${x.stub ? esc(x.n) : nameLink(x)}</b><span>${mine ? "אצלך" : `אצל ${oppName}`} · ${esc(teamOf(id))}${e && e.ret ? ` · ${retTxt(e.ret)}` : ""}</span></div>
        <div class="inj-s">${i ? injBadge(i) : `<span class="ib ok">חזר</span>`}<span class="muted">${esc(i && i.part || "")}</span></div>${fresh.includes(id) ? `<em class="new-tag">חדש</em>` : ""}</div>`; }).join("")}</div>`
      : `<p class="empty-note">אין פצועים אצלך או אצל היריב.</p>`}
    <p class="hint">הטבעת בצבע הקבוצה. מ-Sleeper פעם בשעה, או מיד ברענון. תאריך חזרה מ-ESPN.</p></section>`;
  const lgT = D.rosters.map(r => ({uid: r.owner_id, TW: teamWeek(D, Wm, r)})).sort((a, b) => b.TW.exp - a.TW.exp);
  const mxL = Math.max(1, ...lgT.map(x => x.TW.exp));
  const lgHtml = `<section class="panel b-lg"><div class="ph"><h2>הליגה השבוע</h2><span class="meta">צפי לסוף השבוע</span></div>
    <div class="lgb">${lgT.map(({uid, TW}, i) => { const mine = uid === MY_USER_ID, isOp = op && uid === op.uid, col = mine ? cMe : isOp ? cOp : "#4a5f88";
      return `<div class="lgb-r ${mine ? "me" : ""}"><span class="lgb-k">${i + 1}</span><span class="who">${uAvatar(uOf(D, uid), 20)}<span class="lgb-n">${esc(tName(D, uid))}</span></span>
        <span class="lgb-b" role="img" aria-label="נעול ${f1(TW.cur)}, צפי ${f1(TW.exp)}"><i style="width:${(TW.cur / mxL * 100).toFixed(1)}%;background:${col}"></i><i class="ex" style="width:${(Math.max(0, TW.exp - TW.cur) / mxL * 100).toFixed(1)}%"></i></span><b class="num">${f1(TW.exp)}</b></div>`; }).join("")}</div>
    <p class="hint">אתה ${mine1(lgT)} · מלא = נעול, סגול = צפוי. נעילות של קבוצות אחרות מזוהות רק אחרי משחק נוסף.</p></section>`;

  out.innerHTML = `<div class="dgrid">${row1}${row2(faHtml)}${board}<div class="row r2">${injHtml}${lgHtml}</div></div>`;
}
// "מקום 2 מתוך 6 בצפי" for the league block
const mine1 = lgT => { const i = lgT.findIndex(x => x.uid === MY_USER_ID); return i < 0 ? "" : `מקום ${i + 1} מתוך ${lgT.length} בצפי`; };

// ---------- "שוק חופשי" ----------
function toggleWatch(id){
  S.faWatch = S.faWatch || [];
  const i = S.faWatch.indexOf(id);
  if (i >= 0) S.faWatch.splice(i, 1); else S.faWatch.push(id);
  save(); refreshAlerts(); rerenderSeason();
}
function sortFA(k){ const F = SEA.fa; if (F.sort === k) F.dir = -F.dir; else { F.sort = k; F.dir = -1; } renderFA(); }
function renderFA(){
  const out = $("faOut");
  startSeasonTimer();
  if (seasonGate(out)) return;
  const X = seasonState(), F = SEA.fa;
  if (!X || !X.myR) { out.innerHTML = `<div class="panel empty-panel"><p>לא מצאתי את הקבוצה שלך בליגה הזאת.</p></div>`; return; }
  const {D, Wm, me, fa} = X, watch = new Set(S.faWatch || []);

  // ---- recommended swaps ----
  const sw = bestSwaps(X, 3);
  const seasonTxt = id => { const s = seasonSum(id); return s ? `העונה בפועל: <b class="num">${f1(s.avg)}</b> למשחק (${s.gp})` : "עוד לא שיחק העונה"; };
  const swCard = (s, i) => { const d = s.d;
    return `<section class="panel sw-c"><div class="ph"><h2>החלפה ${i + 1}</h2><span class="meta"><b class="num good">${sg(s.g)}</b> להרכב בשבועיים</span></div>
      <div class="sw">
      <div class="sw-p in"><span class="tag in">להחתים</span>${av(s.c.p, 44)}<div><b>${nameLink(s.c.p)}</b><span>${esc(s.c.team)} · ${(s.c.p.pos || []).join("/")} · ${f1(s.c.val)} לשבוע</span><span class="sw-act">${seasonTxt(s.c.p.id)}</span>
        <span class="sw-tags">${injBadge(s.c.inj)}${s.c.waiverUntil ? `<span class="ib q">waivers</span>` : ""}${s.c.trend ? `<span class="ib">${s.c.trend.toLocaleString("en-US")} הוסיפו</span>` : ""}</span></div></div>
      <span class="sw-x">${ric("swap")}</span>
      <div class="sw-p out"><span class="tag out">לשחרר</span>${av(d.p, 44)}<div><b>${pName(d)}</b><span>${esc(d.team)} · ${(d.p.pos || []).join("/")} · ${f1(adjL(d.p))} לשבוע</span><span class="sw-act">${seasonTxt(d.id)}</span><span class="sw-tags">${injBadge(d.inj)}</span></div></div></div>
      <div class="sw-f"><span>פער בערך ${sg(s.c.val - adjL(d.p))}</span><span>משחקים השבוע ${s.c.left} מול ${d.left.length}</span></div></section>`; };
  // my weakest players against the best free agent (the spotlight tick): how much room there is to upgrade
  const weak = fa.mineAll.filter(x => !x.p.stub).sort((a, b) => adjL(a.p) - adjL(b.p)).slice(0, 4);
  const bestFree = fa.list.filter(x => !isOut(x.inj)).reduce((a, x) => (!a || x.val > a.val ? x : a), null);
  const scaleW = Math.max(bestFree ? bestFree.val : 0, ...weak.map(x => adjL(x.p)), 1);
  const weakHtml = `<section class="panel b-weak"><div class="ph"><h2>הכי חלשים אצלך</h2><span class="meta">מי הולך לשוק אם מחתימים</span></div>
    <div class="wk4">${weak.map(x => { const v = adjL(x.p); return `<div class="wk4-r"><span class="who">${av(x.p, 22)}<span class="wk4-n">${nameLink(x.p)}</span></span>
      <span class="wk4-b" role="img" aria-label="ערך ${f1(v)}${bestFree ? `, הכי טוב שפנוי ${f1(bestFree.val)}` : ""}"><i style="width:${(v / scaleW * 100).toFixed(1)}%"></i>${bestFree ? `<em style="inset-inline-start:${(bestFree.val / scaleW * 100).toFixed(1)}%"></em>` : ""}</span><b class="num">${f1(v)}</b></div>`; }).join("")}</div>
    <div class="legend-row"><span><i class="bx" style="background:#4a5f88"></i>ערך שבועי</span>${bestFree ? `<span><i class="tick"></i>הכי טוב שפנוי: ${esc(bestFree.p.n)} · ${f1(bestFree.val)}</span>` : ""}</div></section>`;
  const swapsRow = sw.length ? `<div class="row r${sw.length + 1}">${sw.map(swCard).join("")}${weakHtml}</div>`
    : `<div class="row r2"><section class="panel empty-panel"><p>אין כרגע שחקן פנוי שמשפר את הסגל שלך. כשמישהו ישתחרר או שתפקיד יגדל, הוא יופיע כאן.</p></section>${weakHtml}</div>`;

  // ---- the list ----
  const posOk = x => F.pos === "ALL" || (x.p.pos || []).some(q => (ELIG[F.pos] || [F.pos]).includes(q));
  let list = fa.list.filter(x => posOk(x) && (!F.role || x.role) && (!F.healthy || !isOut(x.inj)) && (!F.watch || watch.has(x.p.id)));
  const actual = x => { const s = seasonSum(x.p.id); return s ? s.avg : -1; };
  const key = {gain: x => x.gain, val: x => x.val, fpg: x => x.fc, avg: actual, left: x => x.left * 100 + x.val, next: x => x.next * 100 + x.val, min: x => x.dMin, trend: x => x.trend}[F.sort] || (x => x.gain);
  list.sort((a, b) => F.dir * (key(a) - key(b)));
  const total = list.length;
  list = list.slice(0, 50);
  const chips = ["ALL", "G", "F", "SF", "PF", "C"].map(k => `<button class="${F.pos === k ? "sel" : ""}" onclick="SEA.fa.pos='${k}';renderFA()">${k === "ALL" ? "הכל" : k}</button>`).join("");
  const arrow = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${F.dir < 0 ? "m6 9 6 6 6-6" : "m18 15-6-6-6 6"}"/></svg>`;
  const th = (k, t, cls = "", tip = "") => `<th class="${cls} ${F.sort === k ? "sorted" : ""}" ${tip ? `title="${esc(tip)}"` : ""} aria-sort="${F.sort === k ? (F.dir < 0 ? "descending" : "ascending") : "none"}"><button class="th-s" onclick="sortFA('${k}')">${t}${F.sort === k ? arrow : ""}</button></th>`;
  const table = `<section class="panel fa-list">
    <div class="ph"><h2>שחקנים פנויים</h2><span class="meta">${total} שחקנים · מול ${fa.worst ? esc(fa.worst.p.n) : "—"}, הכי חלש אצלך</span><span class="ph-act"><a class="btn sm" href="${SLEEPER_URL}" target="_blank" rel="noopener">${ric("ext")}Sleeper</a></span></div>
    <div class="fa-tools"><div class="seg-pos">${chips}</div>
      <label class="chk"><input type="checkbox" ${F.role ? "checked" : ""} onchange="SEA.fa.role=this.checked;renderFA()"> שינוי תפקיד</label>
      <label class="chk"><input type="checkbox" ${F.healthy ? "checked" : ""} onchange="SEA.fa.healthy=this.checked;renderFA()"> בלי פצועים</label>
      <label class="chk"><input type="checkbox" ${F.watch ? "checked" : ""} onchange="SEA.fa.watch=this.checked;renderFA()"> רק במעקב (${watch.size})</label></div>
    <div class="tablewrap"><table class="std dt">
    <thead><tr><th class="w-star"></th><th>שחקן</th>${th("val", "ערך", "", "נקודות לשבוע ב-Lock-in לפי המודל, אחרי סיכון")}${th("gain", "פער", "", "מול השחקן הכי חלש שלך")}${th("avg", "בפועל", "", "ממוצע הנקודות שלו העונה בניקוד של הליגה, ובסוגריים כמה משחקים")}<th class="hide-sm" title="שלושת המשחקים האחרונים, מהישן לחדש. ירוק = מעל התחזית, אפור = מתחת">אחרונים</th>${th("fpg", "תחזית", "hide-sm", "תחזית למשחק")}${th("left", "השבוע", "", "משחקים שנשארו מתוך כל המשחקים של הקבוצה השבוע")}${th("next", "שבוע הבא", "hide-sm")}${th("min", "דקות תחזית", "hide-sm", "דקות בתחזית של השבוע מול התחזית לעונה")}<th class="hide-sm" title="ממוצע דקות בפועל עד שלושת המשחקים האחרונים; ↑ = לפחות 5 דקות מעל תחזית קדם העונה בשלושה משחקים">דקות בפועל</th>${th("trend", "מגמה", "hide-sm", "כמה הוסיפו אותו ב-Sleeper ב-24 השעות האחרונות")}</tr></thead>
    <tbody>${list.length ? list.map(x => `<tr class="${watch.has(x.p.id) ? "watched" : ""}"><td class="w-star"><button class="star ${watch.has(x.p.id) ? "on" : ""}" onclick="toggleWatch('${x.p.id}')" title="${watch.has(x.p.id) ? "הסרה מרשימת המעקב" : "מעקב: התראה כשהוא משתלם"}" aria-label="מעקב">${IC.star}</button></td>
      <td><div class="pcell">${av(x.p, 28)}<div><div class="nm">${nameLink(x.p)} ${injBadge(x.inj)}${x.waiverUntil ? ` <span class="ib q" title="שוחרר לאחרונה, עובר דרך waivers">waivers עד ${new Date(x.waiverUntil).toLocaleDateString("he-IL", {day: "numeric", month: "numeric"})}</span>` : ""}</div><div class="psub">${esc(x.team)} · ${(x.p.pos || []).join("/")}${x.p.age ? ` · גיל ${x.p.age}` : ""}</div></div></div></td>
      <td class="num"><b>${f1(x.val)}</b></td><td class="num ${x.gain > 0 ? "good" : "bad"}">${sg(x.gain)}</td><td class="num">${actualCell(x.p.id, x.p.fpg)}</td><td class="num hide-sm">${lastCell(x.p.id, x.p.fpg)}</td><td class="num hide-sm">${f1(x.p.fpg)}</td>
      <td class="num">${x.left}<span class="muted">/${x.games}</span></td><td class="num hide-sm">${x.next || "—"}</td>
      <td class="num hide-sm ${x.dMin >= 3 ? "good" : x.dMin <= -3 ? "bad" : ""}">${x.wkMin ? `<span dir="ltr">${Math.round(x.wkMin)}${Math.abs(x.dMin) >= 1 ? ` <small>(${x.dMin > 0 ? "+" : "−"}${Math.round(Math.abs(x.dMin))})</small>` : ""}</span>` : "—"}</td>
      <td class="num hide-sm" title="דקות בפועל עד שלושת המשחקים האחרונים; משחקי היום אינם נכללים. כוכבית: חסרים נתוני עבר; חץ: עלייה של 5 דקות ומעלה לעומת התחזית אחרי שלושה משחקים">${x.actualMin.average == null ? "—" : `${Math.round(x.actualMin.average)}${x.actualMin.partial ? "*" : ""}${x.actualMin.rising ? " ↑" : ""}`}</td>
      <td class="num hide-sm">${x.trend ? x.trend.toLocaleString("en-US") : ""}</td></tr>`).join("") : `<tr><td colspan="12" class="empty-row">${F.watch ? "אין שחקנים ברשימת המעקב. לוחצים על הכוכב ליד שחקן כדי לעקוב אחריו." : "אין שחקנים שמתאימים לסינון."}</td></tr>`}</tbody></table></div>
    <p class="hint">"בפועל" = ממוצע הנקודות שלו העונה בניקוד של הליגה (לחיצה על השם פותחת את כל המשחקים). "השבוע" = משחקים שנשארו מתוך כל המשחקים של הקבוצה השבוע: ב-Lock-in יותר משחקים = יותר הזדמנויות. הכוכב = מעקב, עם התראה כשהשחקן משתלם.${HIST.loading ? " מושך את השבועות הקודמים…" : ""}</p></section>`;

  // ---- side ----
  const tr = (D.trend || []).slice(0, 8).map(t => ({id: t.player_id, c: t.count, p: pOf(t.player_id), free: !fa.rostered.has(t.player_id)}));
  const trHtml = `<section class="panel"><div class="ph"><h2>מה מוסיפים ב-Sleeper</h2><span class="meta">24 שעות</span></div><div class="trl">${tr.map(t => `<div class="tri ${t.free ? "" : "taken"}">${av(t.p, 24)}<span class="nm">${t.p.stub ? esc(t.p.n) : nameLink(t.p)}</span><span class="muted">${esc(teamOf(t.id))}</span><b class="num">${t.c.toLocaleString("en-US")}</b><em>${t.free ? "פנוי" : "תפוס"}</em></div>`).join("")}</div>
    <p class="hint">הוספות בכל הליגות ב-Sleeper. שם מתגלים שחקנים שהתפקיד שלהם גדל.</p></section>`;
  const opp = [];
  Object.entries(SEA.pl || {}).forEach(([id, x]) => {
    if (!x.team || !isOut(injOf(id))) return;
    const p = PMAP.get(id); if (!p || (p.min || 0) < 26) return;
    const mates = fa.list.filter(f => f.team === x.team && !isOut(f.inj) && f.p.pos.some(q => (p.pos || []).includes(q))).sort((a, b) => (b.dMin - a.dMin) || (b.val - a.val)).slice(0, 2);
    if (mates.length) opp.push({p, team: x.team, mates, e: espnInjOf(id)});
  });
  const oppHtml = `<section class="panel"><div class="ph"><h2>הזדמנויות מפציעות</h2></div>${opp.length ? `<div class="ops">${opp.sort((a, b) => b.p.min - a.p.min).slice(0, 5).map(o => `<div class="op">${av(o.p, 26)}<div><div class="op-h"><b>${esc(o.p.n)}</b><span class="ib out">בחוץ</span><span class="muted">${esc(o.team)}${o.e && o.e.ret ? ` · ${retTxt(o.e.ret)}` : ""}</span></div>
      <div class="op-m">פנויים: ${o.mates.map(m => `${nameLink(m.p)}${m.dMin >= 2 ? ` <small class="good"><bdi dir="ltr">+${Math.round(m.dMin)}</bdi> דק'</small>` : ""}`).join(", ")}</div></div></div>`).join("")}</div>` : `<p class="empty-note">אין כרגע שחקן רוטציה בחוץ עם מחליף פנוי.</p>`}
    <p class="hint">שחקן עם 26+ דקות שמסומן בחוץ, ושחקנים פנויים מאותה קבוצה ועמדה.</p></section>`;
  out.innerHTML = `<div class="dgrid">${swapsRow}<div class="row w93">${table}<div class="stack fa-side">${oppHtml}${trHtml}</div></div></div>`;
}
