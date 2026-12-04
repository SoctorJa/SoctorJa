import { createSession, tick, START_EQUITY, view } from "../lib/sim";

const session = createSession(1440);
let steps = 0;
while (!session.done && steps < 20000) {
  tick(session, 50);
  steps++;
}

const v = view(session);
const problems: string[] = [];
if (!(session.equity > START_EQUITY * 40)) problems.push(`equity too small: ${session.equity}`);
if (session.equity > START_EQUITY * 800) problems.push(`equity too large: ${session.equity}`);
if (session.trades < 50) problems.push(`too few trades: ${session.trades}`);
if (session.wins + session.losses !== session.trades) problems.push("win/loss mismatch");
if (session.wins <= session.losses) problems.push("expected more wins than losses");
if (session.filtered < 5) problems.push(`too few filters: ${session.filtered}`);
if (!v.tape.some((row) => row.filtered)) problems.push("missing filtered tape row");
if (!v.tape.some((row) => (row.pnl ?? 0) > 0)) problems.push("missing winning tape row");
if (!v.tape.some((row) => (row.pnl ?? 0) < 0)) problems.push("missing losing tape row");
if (v.clock !== "07:00:00") problems.push(`clock ${v.clock}`);
if (!Number.isFinite(session.equity)) problems.push("equity not finite");

const milestones: number[] = [START_EQUITY];
const replay = createSession(1);
for (const ev of replay.events) {
  if (ev.kind === "exit" && ev.equityAfter) milestones.push(ev.equityAfter);
}

console.log(
  JSON.stringify(
    {
      steps,
      equity: Number(session.equity.toFixed(2)),
      trades: session.trades,
      wins: session.wins,
      losses: session.losses,
      filtered: session.filtered,
      checked: session.checked,
      logLine: session.logLine,
      first: milestones.slice(0, 4).map((n) => Number(n.toFixed(2))),
      mid: Number(milestones[Math.floor(milestones.length / 2)]?.toFixed(2)),
      last: Number(milestones[milestones.length - 1]?.toFixed(2)),
      tickers: [...new Set(replay.events.filter((e) => e.kind === "exit").map((e) => e.ticker))].slice(0, 8),
    },
    null,
    2,
  ),
);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
