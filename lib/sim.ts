import { formatPct, formatPnl, formatPx, formatUsd, formatVol, pad2 } from "./format";

export const NIGHT_SECONDS = 8 * 60 * 60;
export const START_EQUITY = 44.82;

export const SPEEDS = [
  { id: 1, label: "1×", title: "Real time. The night takes eight hours." },
  { id: 60, label: "60×", title: "One simulated minute per second." },
  { id: 480, label: "480×", title: "The eight-hour night plays in about a minute." },
  { id: 1440, label: "night", title: "Timelapse. The night finishes in about twenty seconds." },
] as const;

export type SpeedId = (typeof SPEEDS)[number]["id"];

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TICKERS = [
  "BWAFFL",
  "ROZY",
  "LUMP",
  "YETIX",
  "TOFUU",
  "ZORBI",
  "KAPPU",
  "DOZY",
  "WAFFL",
  "ZINGR",
  "BLIMPY",
  "GRUBZ",
  "SNOOT",
  "PLOP",
  "GLORB",
  "MEEP",
  "CHONK",
  "HONK",
  "GURT",
  "CRUMB",
  "LUMO",
  "ZAZA",
  "NIB",
  "SNOUT",
  "BLIMP",
  "DOOK",
  "KELP",
  "LOAF",
  "NOOD",
  "QUOK",
  "SLAP",
  "VIBE",
  "WORM",
  "YAP",
  "ZONK",
  "BLOOP",
  "DERP",
  "FOMO",
  "JEET",
];

const REJECTS = [
  "honeypot sim failed",
  "mint authority still live",
  "lp unlocked · 96% can pull",
  "top holder 48%",
  "sell tax 18%",
  "freeze authority set",
  "bundled snipers 71%",
  "liquidity under $8k",
  "LP 92% one wallet",
  "top-10 hold 71%",
];

const ENTERS = [
  "breakout over 1h high · LP 86% locked",
  "volume fade then reclaim · mint revoked",
  "lag vs pool print · 1.8s · buyers 3.1×",
  "first green after washout · lp locked 91%",
  "spread 0.6% · age 40s · tax 0",
  "higher-low hold · lp 88% locked",
];

const EXITS_WIN = ["take-profit 2R", "take-profit 3R", "volume faded 40%", "stop 7% hit"];
const EXITS_LOSS = ["stop 13% hit", "stop 14% hit", "time stop 20m", "momentum stall"];
const SKIPS = ["spike faded before fill", "spread widened past 2%", "size under minimum", "book too thin"];

export type EventKind = "scan" | "reject" | "pass" | "skip" | "size" | "enter" | "exit";

interface NightEvent {
  t: number;
  kind: EventKind;
  ticker: string;
  reason?: string;
  sizePct?: number;
  entry?: number;
  exitPx?: number;
  slip?: number;
  pnl?: number;
  pnlPct?: number;
  equityAfter?: number;
  volume?: number;
  exitT?: number;
  exitReason?: string;
}

export interface Particle {
  id: number;
  ticker: string;
  fail: boolean;
  age: number;
  duration: number;
}

interface OpenPos {
  ticker: string;
  entry: number;
  exitPx: number;
  t0: number;
  t1: number;
  sizePct: number;
  slip: number;
  reason: string;
  exitReason: string;
  volume: number;
  startClock: string;
  pnl: number;
  pnlPct: number;
  equityAfter: number;
  equityAtEntry: number;
}

export interface LogLine {
  id: number;
  time: string;
  verb: string;
  rest: string;
  detail: string;
  tone: "green" | "red" | "cyan" | "yellow" | "orange" | "blue" | "violet" | "dim";
}

export interface TapeRow {
  id: number;
  start: string;
  end: string;
  ticker: string;
  pnl: number | null;
  reason: string;
  filtered: boolean;
  action: "ENTER" | "EXIT" | "FILTERED" | "SKIP";
  aside: string;
}

export interface Chip {
  ticker: string;
  note: string;
  tone: "yellow" | "violet" | "orange" | "cyan";
}

interface TradeCard {
  ticker: string;
  status: "OPEN" | "CLOSED";
  entry: number;
  exitPx: number | null;
  volume: number;
  slip: number;
  sizePct: number;
  pnl: number | null;
  pnlPct: number | null;
  reason: string;
  exitReason: string;
  changePct: number;
}

interface FilterCard {
  ticker: string;
  volume: number;
  reason: string;
}

export interface Session {
  speed: number;
  running: boolean;
  done: boolean;
  simTime: number;
  events: NightEvent[];
  cursor: number;
  equity: number;
  displayEquity: number;
  trades: number;
  wins: number;
  losses: number;
  filtered: number;
  skipped: number;
  checked: number;
  logLine: number;
  chips: Chip[];
  equityHist: number[];
  hot: string;
  filterStamp: number;
  sizerDollars: number | null;
  loggerHot: number;
  equityHot: number;
  particles: Particle[];
  nextPid: number;
  logs: LogLine[];
  tape: TapeRow[];
  nextId: number;
  open: OpenPos | null;
  lastTrade: TradeCard | null;
  lastFilter: FilterCard | null;
  eventText: string;
  eventTone: "green" | "yellow" | "red" | "cyan" | "violet";
  scannerFoot: string;
  rugPill: "IDLE" | "PASS" | "FILTERED";
  sizerPill: "IDLE" | "SIZE" | "SKIP";
  rugFoot: string;
  sizerFoot: string;
  sizerHot: number;
  execFoot: string;
  loggerFoot: string;
  equityFoot: string;
  chart: number[];
  chartTicker: string;
  chartChange: number;
  chartClosed: boolean;
  lastPnl: number | null;
  nodeScan: string;
  nodeCheck: string;
  nodeSize: string;
  nodeExec: string;
}

export function clockOf(simTime: number): { label: "running" | "morning"; hms: string } {
  const total = 23 * 3600 + Math.min(NIGHT_SECONDS, Math.max(0, simTime));
  const day = total % (24 * 3600);
  const h = Math.floor(day / 3600);
  const m = Math.floor((day % 3600) / 60);
  const s = Math.floor(day % 60);
  const label = h >= 5 && h < 12 ? "morning" : "running";
  return { label, hms: `${pad2(h)}:${pad2(m)}:${pad2(s)}` };
}

function memePrice(rng: Rng): number {
  const exp = 3 + Math.floor(rng() * 3);
  const mant = 0.8 + rng() * 8.4;
  return Number((mant * 10 ** -exp).toPrecision(6));
}

function buildPath(entry: number, exitPx: number, seed: number): number[] {
  const rng = mulberry32(seed || 1);
  const n = 32;
  const pts: number[] = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const ease = u * u * (3 - 2 * u);
    const noise = (rng() - 0.5) * 0.035 * Math.sin(Math.PI * u);
    pts.push(entry * (1 + (exitPx / entry - 1) * ease + noise));
  }
  pts[0] = entry;
  pts[n - 1] = exitPx;
  return pts;
}

function hm(t: number): string {
  return clockOf(t).hms.slice(0, 5);
}

const CHIP_TONES: Chip["tone"][] = ["yellow", "violet", "orange", "cyan"];

function chipNote(ticker: string): string {
  const h = [...ticker].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const notes = [
    `LP ${82 + (h % 16)}% locked`,
    `vol ${(1.2 + (h % 40) / 10).toFixed(1)}×`,
    `spike ${(2.2 + (h % 28) / 10).toFixed(1)}×`,
    `buys ${62 + (h % 30)}%`,
  ];
  return notes[h % 4];
}

function pushChip(s: Session, ticker: string) {
  const note = chipNote(ticker);
  s.chips.unshift({ ticker, note, tone: CHIP_TONES[s.checked % 4] });
  if (s.chips.length > 4) s.chips.pop();
  s.scannerFoot = `next $${ticker} · ${note}`;
}

function pushLog(
  s: Session,
  time: string,
  verb: string,
  rest: string,
  tone: LogLine["tone"],
  detail = "",
) {
  s.logLine += 1;
  s.logs.push({ id: s.nextId++, time, verb, rest, tone, detail });
  if (s.logs.length > 80) s.logs.splice(0, s.logs.length - 80);
  const short = rest.replace(/\s+/g, " ").slice(0, 42);
  s.loggerFoot = `line #${s.logLine} · ${verb.toLowerCase()} ${short}`.trim();
}

function buildNight(seed = 20261025): NightEvent[] {
  const rng = mulberry32(seed);
  const nTrades = 64;
  const nRejects = 19;
  const nSkips = 9;
  const lossAt = new Set<number>();
  while (lossAt.size < 21) {
    lossAt.add(1 + Math.floor(rng() * (nTrades - 2)));
  }

  const targets: number[] = [];
  let eq = START_EQUITY;
  for (let i = 0; i < nTrades; i++) {
    if (i === 0) {
      eq = START_EQUITY * 1.36;
    } else if (lossAt.has(i)) {
      eq *= 1 - (0.07 + rng() * 0.12);
    } else {
      const roll = rng();
      let up: number;
      if (roll > 0.93) up = 0.55 + rng() * 0.5;
      else if (roll > 0.72) up = 0.22 + rng() * 0.18;
      else up = 0.07 + rng() * 0.12;
      eq *= 1 + up;
    }
    targets.push(Math.max(12, eq));
  }

  const end = targets[targets.length - 1];
  if (end < 9000 || end > 15000) {
    const desired = 11240;
    const scale = desired / end;
    let prev = START_EQUITY;
    for (let i = 0; i < targets.length; i++) {
      const raw = START_EQUITY + (targets[i] - START_EQUITY) * scale;
      if (!lossAt.has(i) && i > 0 && raw <= prev) targets[i] = prev * 1.06;
      else if (lossAt.has(i) && raw >= prev) targets[i] = prev * 0.9;
      else targets[i] = Math.max(12, raw);
      prev = targets[i];
    }
  }

  const plan: Array<"T" | "R" | "K"> = [];
  let ti = 0;
  let ri = 0;
  let si = 0;
  while (ti < nTrades || ri < nRejects || si < nSkips) {
    const roll = rng();
    if (si < nSkips && (ti >= nTrades && ri >= nRejects || roll < 0.1)) {
      plan.push("K");
      si++;
    } else if (ri < nRejects && (ti >= nTrades || roll < 0.28)) {
      plan.push("R");
      ri++;
    } else if (ti < nTrades) {
      plan.push("T");
      ti++;
    }
  }

  const events: NightEvent[] = [];
  let t = 40;
  let tradeI = 0;
  let rejectI = 0;
  const usedRecently: string[] = [];
  const pick = (forced?: string) => {
    if (forced) return forced;
    for (let k = 0; k < 8; k++) {
      const ticker = TICKERS[Math.floor(rng() * TICKERS.length)];
      if (!usedRecently.includes(ticker)) {
        usedRecently.push(ticker);
        if (usedRecently.length > 6) usedRecently.shift();
        return ticker;
      }
    }
    return TICKERS[Math.floor(rng() * TICKERS.length)];
  };

  for (const step of plan) {
    const volume = Math.round((12 + rng() * 420) * 1000);
    if (step === "R") {
      const ticker = pick(rejectI === 0 ? "ZORBI" : undefined);
      rejectI++;
      const reason = REJECTS[Math.floor(rng() * REJECTS.length)];
      events.push({ t, kind: "scan", ticker, volume });
      events.push({ t: t + 2, kind: "reject", ticker, reason, volume });
      t += 18 + Math.floor(rng() * 40);
      continue;
    }
    if (step === "K") {
      const ticker = pick();
      const reason = SKIPS[Math.floor(rng() * SKIPS.length)];
      events.push({ t, kind: "scan", ticker, volume });
      events.push({ t: t + 2, kind: "pass", ticker, reason: "mint revoked · lp locked", volume });
      events.push({ t: t + 4, kind: "skip", ticker, reason, volume });
      t += 16 + Math.floor(rng() * 36);
      continue;
    }

    const ticker = pick(tradeI === 0 ? "BWAFFL" : tradeI === 20 ? "LUMP" : tradeI === nTrades - 1 ? "YETIX" : undefined);
    const prev = tradeI === 0 ? START_EQUITY : targets[tradeI - 1];
    const next = targets[tradeI];
    const pnl = next - prev;
    const pnlPct = (pnl / prev) * 100;
    const sizePct = 22 + Math.floor(rng() * 24);
    const entry = memePrice(rng);
    const posRet = pnl / (prev * (sizePct / 100));
    const exitPx = entry * (1 + Math.max(-0.92, Math.min(4.2, posRet)));
    const slip = Math.round((0.35 + rng() * 1.5) * 100) / 100;
    const reason = ENTERS[Math.floor(rng() * ENTERS.length)];
    const exitReason = (pnl >= 0 ? EXITS_WIN : EXITS_LOSS)[Math.floor(rng() * 4)];
    const hold = 35 + Math.floor(rng() * 160);
    events.push({ t, kind: "scan", ticker, volume });
    events.push({ t: t + 2, kind: "pass", ticker, reason: "mint revoked · lp locked", volume });
    events.push({ t: t + 4, kind: "size", ticker, sizePct, volume });
    events.push({
      t: t + 6,
      kind: "enter",
      ticker,
      reason,
      sizePct,
      entry,
      exitPx,
      slip,
      pnl,
      pnlPct,
      equityAfter: next,
      volume,
      exitT: t + 6 + hold,
      exitReason,
    });
    events.push({
      t: t + 6 + hold,
      kind: "exit",
      ticker,
      reason: exitReason,
      sizePct,
      entry,
      exitPx,
      slip,
      pnl,
      pnlPct,
      equityAfter: next,
      volume,
    });
    tradeI++;
    t += hold + 50 + Math.floor(rng() * 160);
  }

  events.sort((a, b) => a.t - b.t || order(a.kind) - order(b.kind));
  const lastT = events[events.length - 1]?.t ?? 1;
  const scale = (NIGHT_SECONDS - 25) / lastT;
  for (const ev of events) ev.t = Math.max(1, Math.round(ev.t * scale));
  for (const ev of events) {
    if (ev.kind === "enter" && ev.exitT) ev.exitT = Math.round(ev.exitT * scale);
  }
  events.sort((a, b) => a.t - b.t || order(a.kind) - order(b.kind));
  return events;
}

function order(kind: EventKind): number {
  return { scan: 0, reject: 1, pass: 2, skip: 3, size: 4, enter: 5, exit: 6 }[kind];
}

function spawnParticle(s: Session, ticker: string, fail: boolean) {
  const existing = s.particles.find((p) => p.ticker === ticker && p.age < 400);
  if (existing && fail) {
    existing.fail = true;
    existing.duration = existing.age + 900;
    return;
  }
  if (s.particles.length >= 5) s.particles.shift();
  s.particles.push({
    id: s.nextPid++,
    ticker,
    fail,
    age: 0,
    duration: fail ? 1100 : 1600,
  });
}

function rememberTape(s: Session, row: TapeRow) {
  s.tape.push(row);
  if (s.tape.length > 48) s.tape.splice(0, s.tape.length - 48);
}

function apply(s: Session, ev: NightEvent) {
  const time = hm(ev.t);
  if (ev.kind === "scan") {
    pushChip(s, ev.ticker);
    s.nodeScan = `$${ev.ticker}`;
    s.hot = "scanner";
    s.eventText = `SCANNER · WATCHING $${ev.ticker}`;
    s.eventTone = "yellow";
    spawnParticle(s, ev.ticker, false);
    return;
  }
  if (ev.kind === "reject") {
    s.checked += 1;
    s.filtered += 1;
    s.rugPill = "FILTERED";
    s.rugFoot = `filtered $${ev.ticker}: ${ev.reason}`;
    s.nodeCheck = `FILTER $${ev.ticker}`;
    s.eventText = `RUG CHECK · FILTERED $${ev.ticker}`;
    s.eventTone = "red";
    s.hot = "rug";
    s.filterStamp = 1400;
    s.loggerHot = ev.t + 20;
    s.lastFilter = { ticker: ev.ticker, volume: ev.volume ?? 0, reason: ev.reason ?? "filtered" };
    spawnParticle(s, ev.ticker, true);
    pushLog(s, time, "FILTERED", `$${ev.ticker} not traded`, "red", ev.reason ?? "");
    rememberTape(s, {
      id: s.nextId++,
      start: time,
      end: time,
      ticker: ev.ticker,
      pnl: null,
      reason: ev.reason ?? "filtered",
      filtered: true,
      action: "FILTERED",
      aside: "not traded",
    });
    return;
  }
  if (ev.kind === "pass") {
    s.checked += 1;
    s.rugPill = "PASS";
    s.rugFoot = `passed $${ev.ticker}`;
    s.nodeCheck = `PASS $${ev.ticker}`;
    s.eventText = `RUG CHECK · PASS $${ev.ticker}`;
    s.eventTone = "green";
    s.hot = "rug";
    return;
  }
  if (ev.kind === "skip") {
    s.skipped += 1;
    s.sizerPill = "SKIP";
    s.sizerHot = ev.t + 40;
    s.sizerFoot = `skipped $${ev.ticker}`;
    s.sizerDollars = null;
    s.nodeSize = "skip";
    s.hot = "sizer";
    s.loggerHot = ev.t + 20;
    s.eventText = `SIZER · SKIPPED $${ev.ticker}`;
    s.eventTone = "violet";
    pushLog(s, time, "SKIP", `$${ev.ticker} no order`, "violet", ev.reason ?? "");
    rememberTape(s, {
      id: s.nextId++,
      start: time,
      end: time,
      ticker: ev.ticker,
      pnl: null,
      reason: ev.reason ?? "skipped",
      filtered: false,
      action: "SKIP",
      aside: "no order",
    });
    return;
  }
  if (ev.kind === "size") {
    s.sizerPill = "SIZE";
    s.sizerHot = ev.t + 40;
    s.sizerFoot = `${ev.sizePct}% of ${formatUsd(s.equity)}`;
    s.sizerDollars = ((ev.sizePct ?? 0) / 100) * s.equity;
    s.nodeSize = `${ev.sizePct}% eq`;
    s.hot = "sizer";
    s.eventText = `SIZER · ${ev.sizePct}% EQ`;
    s.eventTone = "violet";
    return;
  }
  if (ev.kind === "enter") {
    const startClock = time;
    s.open = {
      ticker: ev.ticker,
      entry: ev.entry ?? 0,
      exitPx: ev.exitPx ?? ev.entry ?? 0,
      t0: ev.t,
      t1: ev.exitT ?? ev.t + 30,
      sizePct: ev.sizePct ?? 25,
      slip: ev.slip ?? 1,
      reason: ev.reason ?? "",
      exitReason: ev.exitReason ?? "",
      volume: ev.volume ?? 0,
      startClock,
      pnl: ev.pnl ?? 0,
      pnlPct: ev.pnlPct ?? 0,
      equityAfter: ev.equityAfter ?? s.equity,
      equityAtEntry: s.equity,
    };
    s.execFoot = `LONG $${ev.ticker} slip ${(ev.slip ?? 0).toFixed(1)}%`;
    s.nodeExec = `LIVE $${ev.ticker}`;
    s.eventText = `EXECUTOR · ENTERED $${ev.ticker}`;
    s.eventTone = "cyan";
    s.hot = "exec";
    s.loggerHot = ev.t + 25;
    s.chartTicker = ev.ticker;
    s.chart = buildPath(ev.entry ?? 1, ev.exitPx ?? ev.entry ?? 1, ev.t + ev.ticker.length * 17);
    s.chartChange = (((ev.exitPx ?? 1) / (ev.entry ?? 1) - 1) * 100);
    s.chartClosed = false;
    s.lastTrade = {
      ticker: ev.ticker,
      status: "OPEN",
      entry: ev.entry ?? 0,
      exitPx: null,
      volume: ev.volume ?? 0,
      slip: ev.slip ?? 0,
      sizePct: ev.sizePct ?? 0,
      pnl: null,
      pnlPct: null,
      reason: ev.reason ?? "",
      exitReason: ev.exitReason ?? "",
      changePct: 0,
    };
    pushLog(s, time, "ENTER", `$${ev.ticker} size ${ev.sizePct}%`, "green", ev.reason ?? "");
    rememberTape(s, {
      id: s.nextId++,
      start: time,
      end: time,
      ticker: ev.ticker,
      pnl: null,
      reason: ev.reason ?? "",
      filtered: false,
      action: "ENTER",
      aside: `size ${ev.sizePct}%`,
    });
    return;
  }
  if (ev.kind === "exit") {
    const open = s.open && s.open.ticker === ev.ticker ? s.open : null;
    const pnl = ev.pnl ?? 0;
    s.equity = ev.equityAfter ?? s.equity + pnl;
    s.trades += 1;
    if (pnl >= 0) s.wins += 1;
    else s.losses += 1;
    s.lastPnl = pnl;
    s.execFoot = `closed $${ev.ticker} ${formatPnl(pnl)}`;
    s.nodeExec = "FLAT";
    s.equityFoot = `${formatUsd(s.equity)} · ${s.trades} closes`;
    s.eventText = `TRADE CLOSED · LOGGED $${ev.ticker}`;
    s.eventTone = pnl >= 0 ? "green" : "red";
    s.hot = "equity";
    s.equityHot = ev.t + 35;
    s.loggerHot = ev.t + 25;
    s.equityHist.push(s.equity);
    if (s.equityHist.length > 80) s.equityHist.shift();
    s.chartTicker = ev.ticker;
    s.chartClosed = true;
    s.chartChange = ((ev.exitPx ?? 1) / (ev.entry ?? 1) - 1) * 100;
    if (open) {
      s.chart = buildPath(open.entry, open.exitPx, ev.t);
    }
    s.lastTrade = {
      ticker: ev.ticker,
      status: "CLOSED",
      entry: ev.entry ?? 0,
      exitPx: ev.exitPx ?? null,
      volume: ev.volume ?? 0,
      slip: ev.slip ?? 0,
      sizePct: ev.sizePct ?? 0,
      pnl,
      pnlPct: ev.pnlPct ?? 0,
      reason: open?.reason ?? ev.reason ?? "",
      exitReason: ev.reason ?? "",
      changePct: s.chartChange,
    };
    pushLog(s, time, "EXIT", `$${ev.ticker} ${formatPnl(pnl)}`, pnl >= 0 ? "green" : "red", ev.reason ?? "");
    rememberTape(s, {
      id: s.nextId++,
      start: open?.startClock ?? time,
      end: time,
      ticker: ev.ticker,
      pnl,
      reason: ev.reason ?? "",
      filtered: false,
      action: "EXIT",
      aside: formatPnl(pnl),
    });
    s.open = null;
  }
}

export function createSession(speed: number = 480): Session {
  const events = buildNight();
  const session: Session = {
    speed,
    running: true,
    done: false,
    simTime: 0,
    events,
    cursor: 0,
    equity: START_EQUITY,
    displayEquity: START_EQUITY,
    trades: 0,
    wins: 0,
    losses: 0,
    filtered: 0,
    skipped: 0,
    checked: 0,
    logLine: 0,
    chips: [],
    equityHist: [START_EQUITY],
    hot: "",
    filterStamp: 0,
    sizerDollars: null,
    loggerHot: -1,
    equityHot: -1,
    particles: [],
    nextPid: 1,
    logs: [],
    tape: [],
    nextId: 1,
    open: null,
    lastTrade: null,
    lastFilter: null,
    eventText: "NIGHT OPEN · SIX AGENTS ARMED",
    eventTone: "green",
    scannerFoot: "tape is quiet",
    rugPill: "IDLE",
    sizerPill: "IDLE",
    rugFoot: "waiting on the first mint",
    sizerFoot: "no fixed ticket",
    sizerHot: -1,
    execFoot: "flat · waiting",
    loggerFoot: "line #0",
    equityFoot: `${formatUsd(START_EQUITY)} · 0 closes`,
    chart: [],
    chartTicker: "",
    chartChange: 0,
    chartClosed: false,
    lastPnl: null,
    nodeScan: "new pairs",
    nodeCheck: "idle",
    nodeSize: "—",
    nodeExec: "FLAT",
  };
  return session;
}

export function tick(s: Session, realDtMs: number): boolean {
  const dt = Math.max(0, Math.min(realDtMs, 80));
  let changed = false;
  if (s.running && !s.done) {
    changed = true;
    s.simTime += (dt / 1000) * s.speed;
    if (s.simTime > NIGHT_SECONDS) s.simTime = NIGHT_SECONDS;
    let guard = 0;
    while (s.cursor < s.events.length && s.events[s.cursor].t <= s.simTime && guard < 500) {
      apply(s, s.events[s.cursor]);
      s.cursor++;
      guard++;
    }
    if (s.simTime >= NIGHT_SECONDS && s.cursor >= s.events.length) {
      s.simTime = NIGHT_SECONDS;
      s.done = true;
      s.running = false;
      s.scannerFoot = "night done, 07:00";
      s.eventText = "NIGHT COMPLETE · READ THE LOG";
      s.eventTone = "green";
    }
    if (s.open) {
      const u = Math.max(0, Math.min(1, (s.simTime - s.open.t0) / Math.max(1, s.open.t1 - s.open.t0)));
      const live = s.open.entry + (s.open.exitPx - s.open.entry) * u;
      s.chartChange = (live / s.open.entry - 1) * 100;
      if (s.lastTrade && s.lastTrade.status === "OPEN") {
        s.lastTrade = {
          ...s.lastTrade,
          exitPx: live,
          changePct: s.chartChange,
          pnl: (s.chartChange / 100) * (s.open.sizePct / 100) * s.open.equityAtEntry,
        };
      }
    }
  }
    if (s.particles.length) {
      changed = true;
      for (const p of s.particles) p.age += dt;
      s.particles = s.particles.filter((p) => p.age < p.duration);
    }
    if (s.filterStamp > 0) {
      s.filterStamp = Math.max(0, s.filterStamp - dt);
      changed = true;
    }
  const gap = s.equity - s.displayEquity;
  if (Math.abs(gap) > 0.004) {
    changed = true;
    const k = 1 - Math.exp(-dt / 340);
    s.displayEquity += gap * k;
    if (Math.abs(s.equity - s.displayEquity) < 0.01) s.displayEquity = s.equity;
  } else if (s.displayEquity !== s.equity) {
    s.displayEquity = s.equity;
    changed = true;
  }
  return changed;
}

export interface AgentVM {
  id: string;
  name: string;
  blurb: string;
  line: string;
  foot: string;
  pill: string;
  tone: "yellow" | "red" | "violet" | "cyan" | "orange" | "blue" | "green";
  hot: boolean;
}

export interface ViewModel {
  clockLabel: "running" | "morning";
  clock: string;
  equity: number;
  equityText: string;
  startText: string;
  trades: number;
  wins: number;
  losses: number;
  filtered: number;
  checked: number;
  logLine: number;
  running: boolean;
  done: boolean;
  speed: number;
  eventText: string;
  eventTone: Session["eventTone"];
  agents: AgentVM[];
  nodes: { id: string; name: string; sub: string; tone: string }[];
  particles: Particle[];
  chips: Chip[];
  equityCurve: number[];
  skipped: number;
  showStamp: boolean;
  sizerDollars: number | null;
  chart: { ticker: string; points: number[]; change: number; closed: boolean };
  minis: { filtered: number; skipped: number; sizer: string; sizerDollars: number | null; logger: string; lastPnl: number | null };
  trade: {
    ticker: string;
    status: "OPEN" | "CLOSED";
    entry: string;
    exit: string;
    volume: string;
    slip: string;
    size: string;
    pnl: string;
    pnlTone: "up" | "down" | "flat";
    reason: string;
    exitReason: string;
    change: string;
  } | null;
  filter: { ticker: string; volume: string; reason: string } | null;
  logs: LogLine[];
  tape: TapeRow[];
  progress: number;
  youReading: boolean;
}

function pnlTone(n: number | null): "up" | "down" | "flat" {
  if (n == null || Math.abs(n) < 0.004) return "flat";
  return n > 0 ? "up" : "down";
}

export function view(s: Session): ViewModel {
  const clock = clockOf(s.simTime);
  const morning = s.done || clock.label === "morning";
  const agents: AgentVM[] = [
    {
      id: "scanner",
      name: "SCANNER",
      blurb: "new pairs · volume spikes",
      line: "flags only, never trades",
      foot: s.done ? "night done, 07:00" : s.scannerFoot,
      pill: s.cursor > 0 ? "SCAN" : "IDLE",
      tone: "yellow",
      hot: s.hot === "scanner",
    },
    {
      id: "rug",
      name: "RUG CHECK",
      blurb: "filters suspicious tokens",
      line: "nothing executes before a pass",
      foot: s.rugFoot,
      pill: s.rugPill,
      tone: "red",
      hot: s.hot === "rug",
    },
    {
      id: "sizer",
      name: "SIZER",
      blurb: "sizes from account equity",
      line: "never trades a fixed ticket",
      foot: s.sizerFoot,
      pill: s.simTime < s.sizerHot ? s.sizerPill : "IDLE",
      tone: "violet",
      hot: s.hot === "sizer",
    },
    {
      id: "exec",
      name: "EXECUTOR",
      blurb: "opens · closes, tracks slip",
      line: "slippage cap 2.0%",
      foot: s.execFoot,
      pill: s.open ? "LIVE" : "FLAT",
      tone: "cyan",
      hot: s.hot === "exec",
    },
    {
      id: "logger",
      name: "LOGGER",
      blurb: "writes every decision",
      line: "no trade without a reason",
      foot: s.loggerFoot,
      pill: s.simTime < s.loggerHot ? "WRITE" : "IDLE",
      tone: "orange",
      hot: s.hot === "logger",
    },
    {
      id: "equity",
      name: "EQUITY",
      blurb: "balance · curve",
      line: "updates on every close",
      foot: s.equityFoot,
      pill: s.simTime < s.equityHot ? "UPDATE" : "IDLE",
      tone: "blue",
      hot: s.hot === "equity",
    },
    {
      id: "you",
      name: "YOU",
      blurb: "reads the log in the morning",
      line: "stopped asking, started reading",
      foot: `${s.logLine} lines to read`,
      pill: "READING",
      tone: "green",
      hot: false,
    },
  ];

  const progress = Math.max(
    0,
    Math.min(1, Math.log(Math.max(s.displayEquity, START_EQUITY) / START_EQUITY) / Math.log(12000 / START_EQUITY)),
  );

  return {
    clockLabel: morning ? "morning" : "running",
    clock: s.done ? "07:00:00" : clock.hms,
    equity: s.displayEquity,
    equityText: formatUsd(s.displayEquity),
    startText: formatUsd(START_EQUITY),
    trades: s.trades,
    wins: s.wins,
    losses: s.losses,
    filtered: s.filtered,
    checked: s.checked,
    logLine: s.logLine,
    running: s.running,
    done: s.done,
    speed: s.speed,
    eventText: s.eventText,
    eventTone: s.eventTone,
    agents,
    nodes: [
      { id: "scan", name: "SCAN", sub: s.nodeScan, tone: "yellow" },
      { id: "check", name: "CHECK", sub: s.nodeCheck, tone: "red" },
      { id: "size", name: "SIZE", sub: s.nodeSize, tone: "violet" },
      { id: "exec", name: "EXEC", sub: s.nodeExec, tone: "cyan" },
    ],
    particles: s.particles.map((p) => ({ ...p })),
    chips: s.chips.map((c) => ({ ...c })),
    equityCurve: s.equityHist.slice(),
    skipped: s.skipped,
    showStamp: s.filterStamp > 0,
    sizerDollars: s.sizerDollars,
    chart: {
      ticker: s.chartTicker,
      points: s.chart.slice(),
      change: s.chartChange,
      closed: s.chartClosed && !s.open,
    },
    minis: {
      filtered: s.filtered,
      skipped: s.skipped,
      sizer: s.nodeSize,
      sizerDollars: s.sizerDollars,
      logger: `line #${s.logLine}`,
      lastPnl: s.lastPnl,
    },
    trade: s.lastTrade
      ? {
          ticker: s.lastTrade.ticker,
          status: s.lastTrade.status,
          entry: formatPx(s.lastTrade.entry),
          exit: formatPx(s.lastTrade.exitPx),
          volume: formatVol(s.lastTrade.volume),
          slip: `${s.lastTrade.slip.toFixed(2)}%`,
          size: `${s.lastTrade.sizePct}% of equity`,
          pnl: s.lastTrade.pnl == null ? "open" : formatPnl(s.lastTrade.pnl),
          pnlTone: pnlTone(s.lastTrade.pnl),
          reason: s.lastTrade.reason,
          exitReason: s.lastTrade.exitReason,
          change: formatPct(s.lastTrade.changePct || s.chartChange),
        }
      : null,
    filter: s.lastFilter
      ? {
          ticker: s.lastFilter.ticker,
          volume: formatVol(s.lastFilter.volume),
          reason: s.lastFilter.reason,
        }
      : null,
    logs: s.logs.slice(),
    tape: s.tape.slice(),
    progress,
    youReading: morning,
  };
}

export function particlePosition(p: Particle): { x: number; y: number; opacity: number } {
  const u = Math.min(1, p.age / Math.max(1, p.duration));
  if (p.fail) {
    return { x: 22, y: 62 + u * 26, opacity: 1 - u * 0.9 };
  }
  const x = 22 + 56 * u;
  const y = 62 - Math.sin(Math.PI * u) * 18;
  const opacity = u < 0.06 ? u / 0.06 : u > 0.92 ? (1 - u) / 0.08 : 1;
  return { x, y, opacity };
}
