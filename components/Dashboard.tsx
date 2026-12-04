"use client";

import { useEffect, useRef, useState } from "react";
import { formatPnl, formatUsd } from "@/lib/format";
import {
  SPEEDS,
  createSession,
  particlePosition,
  tick,
  view,
  type Session,
  type ViewModel,
} from "@/lib/sim";

function Roll({ value }: { value: string }) {
  return <span className="roll">{value}</span>;
}

function PriceLine({ points, up, id }: { points: number[]; up: boolean; id: string }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(max - min, Math.abs(max) * 0.02, 1e-9);
  const coords = points.map((v, i) => {
    const x = (i / (points.length - 1)) * 100;
    const y = 3 + (1 - (v - min) / span) * 34;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = coords.join(" ");
  const color = up ? "#22c55e" : "#f43f5e";
  return (
    <svg className="price-line" viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.38" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`${line} 100,42 0,42`} fill={`url(#${id})`} />
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EquityLine({ points }: { points: number[] }) {
  if (points.length < 2) return <svg className="eq-line" viewBox="0 0 100 28" aria-hidden />;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(max - min, 1);
  const line = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * 100;
      const y = 3 + (1 - (v - min) / span) * 22;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  return (
    <svg className="eq-line" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden>
      <polyline points={line} fill="none" stroke="#22c55e" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Icon({ name }: { name: string }) {
  if (name === "scanner") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="4" fill="#facc15" />
        <path d="M8 12h8" stroke="#12161c" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "rug") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M12 3.2 21.2 20H2.8L12 3.2Z" fill="#f43f5e" />
        <path d="M12 9.2v5" stroke="#12161c" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="16.6" r="0.9" fill="#12161c" />
      </svg>
    );
  }
  if (name === "sizer") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M12 2.5 21.5 12 12 21.5 2.5 12 12 2.5Z" fill="#c084fc" />
      </svg>
    );
  }
  if (name === "exec") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="9" fill="#22d3ee" />
        <rect x="8.2" y="7.5" width="2.3" height="9" rx="1" fill="#08323a" />
        <rect x="13.5" y="7.5" width="2.3" height="9" rx="1" fill="#08323a" />
      </svg>
    );
  }
  if (name === "logger") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <rect x="4" y="3" width="16" height="18" rx="3" fill="#fb923c" />
        <path d="M8 8.5h8M8 12h8M8 15.5h5" stroke="#12161c" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "equity") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M12 2.5c3.2 3.6 6 6.6 6 10.1a6 6 0 1 1-12 0c0-3.5 2.8-6.5 6-10.1Z" fill="#38bdf8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="8" r="3.1" fill="#e8eef6" />
      <path d="M5.5 19.2c1.2-3 3.4-4.4 6.5-4.4s5.3 1.4 6.5 4.4" stroke="#e8eef6" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Mascot({ running, onClick }: { running: boolean; onClick: () => void }) {
  return (
    <button className="mascot" type="button" onClick={onClick} aria-label={running ? "Pause the night" : "Play the night"}>
      <svg viewBox="0 0 64 64" aria-hidden>
        <circle cx="32" cy="32" r="30" fill="#f4f7fb" />
        {running ? (
          <>
            <rect x="22" y="18" width="7" height="28" rx="3.5" fill="#14181f" />
            <rect x="35" y="18" width="7" height="28" rx="3.5" fill="#14181f" />
          </>
        ) : (
          <path d="M26 18.5 48 32 26 45.5Z" fill="#14181f" />
        )}
      </svg>
    </button>
  );
}

export default function Dashboard() {
  const ref = useRef<Session | null>(null);
  const [snap, setSnap] = useState<ViewModel>(() => view(createSession(480)));
  const [flash, setFlash] = useState<"" | "up" | "down">("");
  const prev = useRef({ trades: 0, wins: 0 });
  const logRef = useRef<HTMLDivElement>(null);
  const tapeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const session = createSession(480);
    ref.current = session;
    setSnap(view(session));
    let last = performance.now();
    let acc = 0;
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(80, now - last);
      last = now;
      const current = ref.current ?? session;
      const changed = tick(current, dt);
      acc += dt;
      if (changed && acc >= 32) {
        setSnap(view(current));
        acc = 0;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (snap.trades === prev.current.trades) return;
    setFlash(snap.wins > prev.current.wins ? "up" : "down");
    prev.current = { trades: snap.trades, wins: snap.wins };
    const id = window.setTimeout(() => setFlash(""), 480);
    return () => window.clearTimeout(id);
  }, [snap.trades, snap.wins]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [snap.logs]);

  useEffect(() => {
    const el = tapeRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [snap.tape]);

  const publish = () => {
    if (ref.current) setSnap(view(ref.current));
  };
  const toggle = () => {
    const session = ref.current;
    if (!session) return;
    if (session.done) ref.current = createSession(session.speed);
    else session.running = !session.running;
    publish();
  };
  const reset = () => {
    const speed = ref.current?.speed ?? 480;
    ref.current = createSession(speed);
    publish();
  };
  const setSpeed = (speed: number) => {
    if (!ref.current) return;
    ref.current.speed = speed;
    publish();
  };

  const up = snap.chart.change >= 0;
  const slots = snap.chips.length ? snap.chips : Array.from({ length: 4 }, () => null);

  return (
    <main className="desk">
      <section className="window" aria-label="Grok Bot Terminal">
        <div className="chrome">
          <span className="lights" aria-hidden>
            <i /><i /><i />
          </span>
          <span className="chrome-title">Grok Bot Terminal — overnight · six agents · log first</span>
          <span className="live"><i /> paper off · live</span>
        </div>

        <header className="header">
          <Mascot running={snap.running} onClick={toggle} />
          <div className="identity">
            <div className="title-row">
              <h1>Grok Bot Terminal</h1>
              <span className="ver">v1.0-night</span>
            </div>
            <div className={`clock ${snap.clockLabel}`}>
              <i /> {snap.clockLabel} · {snap.clock}
            </div>
            <div className={`event tone-${snap.eventTone}`}>{snap.eventText}</div>
            <p className="tagline">every trade gets a reason</p>
          </div>
          <div className={`balance ${flash}`}>
            <Roll value={snap.equityText} />
            <span className="kicker">balance</span>
          </div>
          <div className="stat-row">
            <div className="stat">
              <Roll value={String(snap.trades)} />
              <span className="kicker">trades</span>
            </div>
            <div className="stat wins">
              <Roll value={String(snap.wins)} />
              <span className="kicker">wins</span>
            </div>
            <div className="stat losses">
              <Roll value={String(snap.losses)} />
              <span className="kicker">losses</span>
            </div>
          </div>
        </header>

        <div className="body">
          <aside className="agents">
            <div className="col-h">
              <span>Agents</span>
              <span className="online"><i /> 6 online</span>
            </div>
            {snap.agents.map((agent) => (
              <article key={agent.id} className={`agent tone-${agent.tone}${agent.hot ? " hot" : ""}`}>
                <span className="ico"><Icon name={agent.id} /></span>
                <span className="name">{agent.name}</span>
                <span className={`pill pill-${agent.pill}`}>{agent.pill}</span>
                <span className="blurb">{agent.blurb}</span>
                <span className="line">{agent.line}</span>
                <span className="foot">{agent.foot}</span>
              </article>
            ))}
          </aside>

          <div className="stage">
            <section className="flow" aria-label="Live flow">
              <div className="flow-h">
                <b>Live flow · scan → check → size → exec → log</b>
                <span>checked {snap.checked}</span>
              </div>
              <div className="chips">
                {slots.map((chip, index) =>
                  chip ? (
                    <div key={chip.ticker + chip.note} className={`token tone-${chip.tone}`}>
                      <b>${chip.ticker}</b>
                      <small>{chip.note}</small>
                    </div>
                  ) : (
                    <div key={`empty-${index}`} className="token empty">
                      <b>—</b>
                      <small>waiting</small>
                    </div>
                  ),
                )}
              </div>
              <div className="chart-stage">
                <PriceLine points={snap.chart.points} up={up} id="priceFill" />
                <svg className="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                  <path d="M22 64 Q 50 30 78 64" />
                </svg>
                <div className="chart-tag">
                  {snap.chart.ticker ? (
                    <>
                      ${snap.chart.ticker} {snap.chart.closed ? "closed" : "live"}
                      <em className={up ? "up" : "down"}>
                        {snap.chart.change >= 0 ? "+" : ""}
                        {snap.chart.change.toFixed(1)}%
                      </em>
                    </>
                  ) : (
                    <span className="fine">waiting for the first pair</span>
                  )}
                </div>
                <div className="path-label">pass → size → enter</div>
                <div className="node node-rug">
                  <Icon name="rug" />
                  <div>
                    <strong>RUG CHECK</strong>
                    <small>{snap.nodes[1]?.sub}</small>
                  </div>
                </div>
                <div className="node node-exec">
                  <Icon name="exec" />
                  <div>
                    <strong>EXECUTOR</strong>
                    <small>{snap.nodes[3]?.sub}</small>
                  </div>
                </div>
                {snap.showStamp && <div className="stamp">FILTERED</div>}
                {snap.particles.map((particle) => {
                  const pos = particlePosition(particle);
                  return (
                    <i
                      key={particle.id}
                      className={`spark-dot ${particle.fail ? "bad" : particle.id % 2 ? "cyan" : "amber"}`}
                      style={{ left: `${pos.x}%`, top: `${pos.y}%`, opacity: pos.opacity }}
                    />
                  );
                })}
              </div>
              <div className="minis">
                <div className="mini">
                  <div className="label"><i className="swatch red" /> Filtered</div>
                  <b>{snap.filtered}</b>
                  <small className="down">+ {snap.skipped} skipped</small>
                </div>
                <div className="mini">
                  <div className="label"><i className="swatch violet" /> Sizer</div>
                  <b>{snap.minis.sizer === "skip" || snap.minis.sizer === "—" ? "—" : snap.minis.sizer}</b>
                  <small>{snap.sizerDollars == null ? "waiting" : formatUsd(snap.sizerDollars)}</small>
                </div>
                <div className="mini">
                  <div className="label"><i className="swatch orange" /> Logger</div>
                  <b>{snap.minis.logger}</b>
                  <small>each with a reason</small>
                </div>
                <div className="mini">
                  <div className="label"><i className="swatch green" /> Equity</div>
                  <b className={snap.minis.lastPnl == null ? "" : snap.minis.lastPnl >= 0 ? "up" : "down"}>
                    {snap.minis.lastPnl == null ? "—" : formatPnl(snap.minis.lastPnl)}
                  </b>
                  <small>{snap.minis.lastPnl == null ? "no close yet" : "last close"}</small>
                </div>
              </div>
            </section>

            <div className="mid">
              <article className="trade">
                <div className="panel-h"><span>Trade · entry vs exit</span></div>
                {snap.trade ? (
                  <>
                    <div className="trade-top">
                      <div>
                        <span className="ticker">${snap.trade.ticker}</span>
                        <span className="long">LONG</span>
                      </div>
                      <span className="status-tag">{snap.trade.status}</span>
                    </div>
                    <div className={`pnl ${snap.trade.status === "OPEN" ? (up ? "up" : "down") : snap.trade.pnlTone === "down" ? "down" : "up"}`}>
                      {snap.trade.status === "OPEN" ? `${snap.trade.change} live` : snap.trade.pnl}
                    </div>
                    <div className="kv">
                      <span>entry</span><b>{snap.trade.entry}</b>
                      <span>exit</span><b>{snap.trade.status === "OPEN" ? "open" : snap.trade.exit}</b>
                      <span>slip</span><b>{snap.trade.slip}</b>
                      <span>size</span><b>{snap.trade.size}</b>
                    </div>
                    <p className="reason"><b>reason: </b>{snap.trade.reason}</p>
                    <p className="reason"><b>exit: </b>{snap.trade.exitReason || "—"}</p>
                  </>
                ) : (
                  <p className="empty">No execution yet. Rug check is still clearing the tape.</p>
                )}
              </article>
              <article className="log-panel">
                <div className="panel-h">
                  <span className="prompt">tail -f night.log</span>
                  <span>{snap.logLine} lines</span>
                </div>
                <div className="log-body" ref={logRef}>
                  {snap.logs.length === 0 && <p className="empty">night open · the tail is quiet</p>}
                  {snap.logs.map((line) => (
                    <div key={line.id} className="log-line">
                      <span className="when">{line.time}</span>
                      <span>
                        <span className={`verb tone-text-${line.tone === "violet" ? "violet" : line.tone === "red" ? "red" : "green"}`}>{line.verb}</span>
                        {line.rest}
                      </span>
                      {line.detail && <span className="detail">{line.detail}</span>}
                    </div>
                  ))}
                  <div className="caret">▍</div>
                </div>
              </article>
            </div>

            <section className="result">
              <div>
                <div className="panel-h"><span>Result · start vs now</span></div>
                <EquityLine points={snap.equityCurve} />
                <div className="bar" aria-hidden><i style={{ width: `${Math.max(2, snap.progress * 100)}%` }} /></div>
                <div className="wl"><b className="up">{snap.wins} W</b> / <b className="down">{snap.losses} L</b></div>
              </div>
              <div className="result-nums">
                <div className="when">one night · 23:00 → 07:00</div>
                <div className="start">{snap.startText}</div>
                <div className="now">{snap.equityText}</div>
                <p className="fine">Simulated data, not financial advice</p>
              </div>
            </section>

            <section className="tape" aria-label="Equity tape">
              <div className="panel-h">
                <span>Equity · would-you-long-this.log</span>
                <span>reading the log</span>
              </div>
              <div className="tape-body" ref={tapeRef}>
                {snap.tape.length === 0 && <p className="empty">Closes, filters and skips land here.</p>}
                {snap.tape.map((row) => (
                  <div key={row.id} className="tape-row">
                    <span className="when">{row.start}</span>
                    <span className={`act act-${row.action} ${row.pnl != null && row.pnl < 0 ? "down" : "up"}`}>{row.action}</span>
                    <span>${row.ticker}</span>
                    <span className={row.pnl != null && row.pnl < 0 ? "down" : row.action === "EXIT" ? "up" : ""}>{row.aside}</span>
                    <span className="why">reason: {row.reason}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>

        <footer className="controls">
          <div role="group" aria-label="Simulation speed">
            {SPEEDS.map((speed) => (
              <button
                key={speed.id}
                type="button"
                aria-pressed={snap.speed === speed.id}
                title={speed.title}
                onClick={() => setSpeed(speed.id)}
              >
                {speed.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={reset}>reset</button>
          <p className="fine">Simulated data, not financial advice</p>
        </footer>
      </section>
    </main>
  );
}
