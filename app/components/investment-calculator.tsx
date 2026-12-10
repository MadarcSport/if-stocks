"use client";

import { useState, type FormEvent, type PointerEvent } from "react";
import { PERIODS, SCENARIOS, type Calculation, type Scenario } from "../simulation";

import { positionFromCalculation } from "../portfolio";
import { formatDate, formatPercent, money } from "./investment-format";
import { Portfolio, updatePortfolio } from "./portfolio";

const tickers = [
  ["NVDA", "NVIDIA"], ["AAPL", "Apple"], ["MSFT", "Microsoft"],
  ["AMZN", "Amazon"], ["META", "Meta"], ["TSLA", "Tesla"],
] as const;
const scenarios = Object.keys(SCENARIOS) as Scenario[];

function GrowthChart({ result, scenario }: { result: Calculation; scenario: Scenario }) {
  const [selected, setSelected] = useState<number | null>(null);
  const { history, currency } = result;
  const values = history.map(point => point.values[scenario]);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const spread = high - low;
  const firstDay = Date.parse(history[0].date);
  const span = Date.parse(result.asOf) - firstDay;
  const plot = history.map((point, index) => ({
    x: span ? (Date.parse(point.date) - firstDay) / span * 800 : 0,
    y: spread ? 172 - (values[index] - low) / spread * 154 : 95,
  }));
  const index = selected ?? plot.length - 1;
  const current = plot[index];
  const line = plot.map(point => `${point.x},${point.y}`).join(" ");

  function inspect(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * 800;
    const nearest = plot.findIndex((point, position) =>
      position === plot.length - 1 || x <= (point.x + plot[position + 1].x) / 2);
    setSelected(nearest);
  }

  return (
    <figure className="growth">
      <figcaption className="section-head">
        <h3>Portfolio history</h3>
        <span>{formatDate(history[index].date)} · {money(currency, values[index])}</span>
      </figcaption>
      <div className="plot">
        <div className="scale" aria-hidden="true">
          <span>{money(currency, high, true)}</span>
          <span>{money(currency, (high + low) / 2, true)}</span>
          <span>{money(currency, low, true)}</span>
        </div>
        <svg viewBox="0 0 800 190" preserveAspectRatio="none" role="img"
          aria-label={`Portfolio history from ${formatDate(result.usedStartDate)} to ${formatDate(result.asOf)}`}
          onPointerMove={inspect} onPointerLeave={() => setSelected(null)}>
          <defs>
            <linearGradient id="growth-fill" x2="0" y2="1">
              <stop stopColor="#5ae7ac" stopOpacity=".25" />
              <stop offset="1" stopColor="#5ae7ac" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[18, 95, 172].map(y => <line key={y} x1="0" y1={y} x2="800" y2={y} className="gridline" />)}
          <polygon points={`0,190 ${line} ${plot[plot.length - 1].x},190`} fill="url(#growth-fill)" />
          <polyline points={line} className="chart-line" />
          <line x1={current.x} x2={current.x} y1="0" y2="190" className="chart-marker" />
          <line x1={current.x} x2={current.x} y1={current.y} y2={current.y} className="chart-dot" />
        </svg>
      </div>
      {history.length > 1 && (
        <input className="chart-slider" type="range" min="0" max={history.length - 1}
          value={index} aria-label="Inspect a trading session"
          aria-valuetext={`${formatDate(history[index].date)}, ${money(currency, values[index])}`}
          onChange={event => setSelected(Number(event.target.value))} />
      )}
      <div className="date-axis">
        <span>{formatDate(result.usedStartDate)}</span><span>{formatDate(result.asOf)}</span>
      </div>
    </figure>
  );
}

export function InvestmentCalculator() {
  const [ticker, setTicker] = useState("NVDA");
  const [amount, setAmount] = useState("1000");
  const [period, setPeriod] = useState<keyof typeof PERIODS | "custom">("fiveYears");
  const [start, setStart] = useState("");
  const [scenario, setScenario] = useState<Scenario>("reinvest");
  const [result, setResult] = useState<Calculation | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [added, setAdded] = useState(false);

  function addToPortfolio() {
    if (!result || added) return;
    const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
    const position = positionFromCalculation(id, result);
    updatePortfolio(current => [...current, position]);
    setAdded(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    setAdded(false);
    const params = new URLSearchParams({ ticker: ticker.trim(), amount, period });
    if (period === "custom") params.set("startDate", start);
    try {
      const response = await fetch(`/api/calculate?${params}`);
      const payload = await response.json() as Calculation | { error: string };
      if ("error" in payload) throw new Error(payload.error);
      if (!response.ok) throw new Error("Unable to run the simulation. Try again shortly.");
      setResult(payload);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to run the simulation.");
    } finally {
      setLoading(false);
    }
  }

  const metrics = result?.scenarios[scenario];
  const formatMoney = (value: number) => money(result?.currency ?? "USD", value);

  return (
    <main className="workspace">
      <header className="topbar">
        <div className="brand"><span className="brand-icon" aria-hidden="true">↗</span> IF<span>Stocks</span></div>
        <a href="#methodology">Methodology</a>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">Historical investment simulator</p>
        <h1 id="page-title">What if you <em>had invested?</em></h1>
        <p>See how a past investment would have grown through price changes, stock splits, and dividends.</p>
      </section>

      <div className="dashboard">
        <form className="panel inputs" onSubmit={submit}>
          <h2>Investment setup</h2>
          <fieldset disabled={loading}>
            <label htmlFor="ticker">Stock ticker</label>
            <input id="ticker" list="tickers" value={ticker} required maxLength={20}
              autoComplete="off" spellCheck={false} onChange={event => setTicker(event.target.value.toUpperCase())} />
            <datalist id="tickers">{tickers.map(([symbol, name]) =>
              <option key={symbol} value={symbol} label={name} />
            )}</datalist>
            <div className="ticker-list" aria-label="Popular tickers">
              {tickers.slice(0, 3).map(([symbol]) =>
                <button type="button" key={symbol} aria-pressed={ticker === symbol}
                  onClick={() => setTicker(symbol)}>{symbol}</button>
              )}
            </div>

            <label htmlFor="amount">Initial investment</label>
            <input id="amount" type="number" min=".01" max="1000000000" step=".01" required
              value={amount} aria-describedby="currency-note" onChange={event => setAmount(event.target.value)} />
            <small id="currency-note">In the stock’s trading currency</small>

            <fieldset className="choice">
              <legend>Purchase date</legend>
              <div className="periods">
                {Object.entries(PERIODS).map(([key, years]) => (
                  <button type="button" key={key} aria-pressed={period === key}
                    onClick={() => setPeriod(key as keyof typeof PERIODS)}>{years}Y</button>
                ))}
                <button type="button" aria-pressed={period === "custom"}
                  onClick={() => setPeriod("custom")}>Custom</button>
              </div>
              {period === "custom" && <input type="date" aria-label="Custom purchase date"
                value={start} min="1900-01-01" required onChange={event => setStart(event.target.value)} />}
            </fieldset>

            <button type="submit" className="submit">{loading ? "Calculating…" : "Run simulation"} <span aria-hidden="true">↗</span></button>
          </fieldset>
          {error && <p className="error" role="alert">{error}</p>}
        </form>

        <section className="panel result" aria-busy={loading}>
          <div className="section-head">
            <h2>Portfolio value</h2>
            <span className="data-source">Yahoo Finance</span>
          </div>
          {result && metrics ? (
            <>
              <div className="summary">
                <p>{result.name} <span>· {result.ticker}</span></p>
                <strong>{formatMoney(metrics.value)}</strong>
                <div className={metrics.profit < 0 ? "loss" : "gain"}>
                  {metrics.profit > 0 && "+"}{formatMoney(metrics.profit)} · {formatPercent(metrics.percentage)}
                </div>
                <small>As of {formatDate(result.asOf)} · {result.currency}</small>
              </div>
              <div className="scenarios" aria-label="Dividend treatment">
                {scenarios.map(key => <button type="button" key={key} aria-pressed={scenario === key}
                  onClick={() => setScenario(key)}>
                  <span>{SCENARIOS[key]}</span>
                  <strong>{formatMoney(result.scenarios[key].value)}</strong>
                </button>)}
              </div>
              <div className="add-position">
                <button className="portfolio-button" type="button" onClick={addToPortfolio} disabled={added}>
                  Add to portfolio
                </button>
                <span className="muted" role="status">{added ? "Added to portfolio" : ""}</span>
              </div>
              <GrowthChart key={scenario} result={result} scenario={scenario} />
              <dl className="metrics">
                <div><dt>Annualized return</dt><dd>{metrics.cagr === null ? "—" : formatPercent(metrics.cagr)}</dd></div>
                <div><dt>Investment multiple</dt><dd>{metrics.multiplier.toLocaleString("en", { maximumFractionDigits: 2 })}×</dd></div>
                <div><dt>{scenario === "reinvest" ? "Dividends reinvested" : "Cash dividends"}</dt>
                  <dd>{formatMoney(scenario === "reinvest" ? result.dividendsReinvested : scenario === "cash" ? result.cash : 0)}</dd></div>
              </dl>
              {result.requestedStartDate !== result.usedStartDate && (
                <p className="muted">First available session on or after {formatDate(result.requestedStartDate)} was {formatDate(result.usedStartDate)}.</p>
              )}
            </>
          ) : (
            <div className="empty" role="status">
              <span aria-hidden="true">↗</span>
              <p>{loading ? "Fetching daily prices and corporate actions…" : "Run a simulation to compare your returns."}</p>
            </div>
          )}

          {result && <details className="events">
            <summary>
              <span>Corporate actions</span>
              <span className="event-count">{result.actions.length} {result.actions.length === 1 ? "event" : "events"}</span>
            </summary>
            {result.actions.length > 0 ? (
              <ul tabIndex={0} aria-label="Corporate action history">
                {result.actions.map((action, index) => (
                  <li key={`${action.kind}-${action.date}-${index}`}>
                    <time dateTime={action.date}>{formatDate(action.date)}</time>
                    <span>{action.kind === "split" ? "Stock split" : "Dividend ex-date"}</span>
                    <strong>{action.kind === "split"
                      ? `${action.numerator} for ${action.denominator}`
                      : `${formatMoney(action.cash)} cash · ${formatMoney(action.reinvested)} reinvested`}</strong>
                  </li>
                ))}
              </ul>
            ) : <p className="muted">Yahoo Finance reported no dividend or split events during this holding period.</p>}
          </details>}
        </section>
      </div>

      <Portfolio />

      <details className="methodology" id="methodology">
        <summary>How the simulation works</summary>
        <p>The simulation buys fractional shares at the first available daily close on or after the purchase date and values them at Yahoo Finance’s latest available daily price, which can be intraday. Prices already account for splits. The cash scenario holds dividends without interest. The reinvestment scenario buys more shares at the ex-date close or the next available close. A purchase at the ex-date close earns no dividend that day.</p>
        <p>Values use the stock’s trading currency and exclude taxes, fees, currency conversion, and non-dividend distributions. Dividends are modeled on ex-dates. Actual payment and reinvestment dates can differ.</p>
      </details>
    </main>
  );
}
