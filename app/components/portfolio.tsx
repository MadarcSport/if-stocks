"use client";

import { useState, useSyncExternalStore } from "react";
import { portfolioTotals, type Position } from "../portfolio";
import { SCENARIOS, type Scenario } from "../simulation";
import { formatDate, formatPercent, money } from "./investment-format";

const storageKey = "if-stocks.portfolio.v1";
const storageChange = "if-stocks-portfolio-change";
let unsavedSnapshot: string | null = null;

function readSnapshot() {
  if (unsavedSnapshot !== null) return unsavedSnapshot;
  try {
    return window.localStorage.getItem(storageKey) ?? "[]";
  } catch {
    return "[]";
  }
}

function readPositions(snapshot: string): Position[] {
  try {
    const positions = JSON.parse(snapshot);
    return Array.isArray(positions) ? positions : [];
  } catch {
    return [];
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(storageChange, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(storageChange, listener);
    window.removeEventListener("storage", listener);
  };
}

export function updatePortfolio(update: (positions: Position[]) => Position[]) {
  const snapshot = JSON.stringify(update(readPositions(readSnapshot())));
  try {
    window.localStorage.setItem(storageKey, snapshot);
    unsavedSnapshot = null;
  } catch {
    unsavedSnapshot = snapshot;
  }
  window.dispatchEvent(new Event(storageChange));
}

function signedMoney(currency: string, value: number) {
  return `${value > 0 ? "+" : ""}${money(currency, value)}`;
}

export function Portfolio() {
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, () => "[]");
  const positions = readPositions(snapshot);
  const [scenario, setScenario] = useState<Scenario>("reinvest");
  const totals = portfolioTotals(positions, scenario);

  return (
    <section className="panel portfolio" aria-labelledby="portfolio-title">
      <div className="section-head">
        <h2 id="portfolio-title">Portfolio</h2>
        {positions.length > 0 && <span>{positions.length} {positions.length === 1 ? "position" : "positions"}</span>}
      </div>
      {positions.length === 0 ? (
        <p className="muted">Run a simulation and select Add to portfolio to compare several investments.</p>
      ) : (
        <>
          <div className="portfolio-controls scenarios" role="group" aria-label="Portfolio dividend treatment">
            {(Object.keys(SCENARIOS) as Scenario[]).map(key => (
              <button type="button" key={key} aria-pressed={scenario === key}
                onClick={() => setScenario(key)}>{SCENARIOS[key]}</button>
            ))}
          </div>
          {totals.length > 1 && <p className="muted">Totals are shown per trading currency.</p>}
          <div className="portfolio-totals" aria-live="polite">
            {totals.map(total => (
              <section key={total.currency} aria-label={`Portfolio totals in ${total.currency}`}>
                <h3>{total.currency}</h3>
                <dl className="metrics">
                  <div><dt>Total invested</dt><dd>{money(total.currency, total.invested)}</dd></div>
                  <div><dt>Portfolio value</dt><dd>{money(total.currency, total.value)}</dd></div>
                  <div><dt>Total gain or loss</dt><dd className={total.profit < 0 ? "loss" : "gain"}>
                    {signedMoney(total.currency, total.profit)} · {formatPercent(total.percentage)}
                  </dd></div>
                </dl>
              </section>
            ))}
          </div>
          <ul className="portfolio-positions">
            {positions.map(position => {
              const value = position.values[scenario];
              const profit = value - position.amount;
              return (
                <li key={position.id}>
                  <div>
                    <h3>{position.ticker} <span>· {position.name}</span></h3>
                    <p className="muted">Bought {formatDate(position.usedStartDate)} · Valued {formatDate(position.asOf)} · {position.currency}</p>
                    {position.requestedStartDate !== position.usedStartDate && (
                      <p className="muted">Requested {formatDate(position.requestedStartDate)}</p>
                    )}
                  </div>
                  <span><small>Invested</small><strong>{money(position.currency, position.amount)}</strong></span>
                  <span><small>Value</small><strong>{money(position.currency, value)}</strong></span>
                  <span><small>Gain or loss</small><strong className={profit < 0 ? "loss" : "gain"}>
                    {signedMoney(position.currency, profit)}
                  </strong></span>
                  <button className="portfolio-button" type="button" aria-label={`Remove ${position.ticker}, bought ${formatDate(position.usedStartDate)}`}
                    onClick={() => updatePortfolio(current => current.filter(entry => entry.id !== position.id))}>Remove</button>
                </li>
              );
            })}
          </ul>
          <p className="muted">Each position keeps the valuation from when you added it.</p>
        </>
      )}
    </section>
  );
}
