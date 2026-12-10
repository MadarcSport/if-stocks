import assert from "node:assert/strict";
import test from "node:test";
import { portfolioTotals, positionFromCalculation } from "./portfolio.ts";
import { isDateOnly, simulate } from "./simulation.ts";

const near = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-8, `${value} != ${expected}`);
const quote = (date, close) => ({ date, close });
const dividend = (date, amount) => ({ date, amount });
const split = (date, numerator, denominator) => ({ date, numerator, denominator });

test("NVDA and AAPL split ratios do not multiply already adjusted shares", () => {
  for (const action of [split("2024-06-10", 10, 1), split("2020-08-31", 4, 1), split("2024-06-10", 1, 10)]) {
    const result = simulate(1000, "2020-01-01", [
      quote("2020-01-02", 50),
      quote(action.date, 50),
      quote("2025-01-02", 100),
    ], [], [action]);
    assert.deepEqual(result.history[1].values, { price: 1000, cash: 1000, reinvest: 1000 });
    for (const scenario of Object.values(result.scenarios)) near(scenario.value, 2000);
    assert.deepEqual(result.actions, [{ ...action, kind: "split" }]);
  }
});

test("cash dividends stay flat in shares while reinvested dividends compound", () => {
  const result = simulate(1000, "2024-01-01", [
    quote("2024-01-02", 100),
    quote("2024-05-01", 100),
    quote("2024-09-01", 100),
    quote("2025-01-02", 110),
  ], [
    dividend("2024-09-01", 5),
    dividend("2024-01-02", 80),
    dividend("2024-05-01", 10),
    dividend("2025-02-01", 50),
  ], []);
  near(result.scenarios.price.value, 1100);
  near(result.scenarios.cash.value, 1250);
  near(result.scenarios.reinvest.value, 1270.5);
  near(result.cash, 150);
  near(result.dividendsReinvested, 155);
  near(result.scenarios.cash.profit, 250);
  near(result.scenarios.cash.percentage, 25);
  near(result.scenarios.cash.multiplier, 1.25);
  near(result.scenarios.cash.cagr, (1.25 ** (365.2425 / 366) - 1) * 100);
  assert.equal(result.actions.length, 2);
});

test("a missing close reinvests on the next priced session and preserves ex-date", () => {
  const result = simulate(100, "2024-01-06", [
    quote("2024-01-05", 4),
    quote("2024-01-10", 20),
    quote("2024-01-09", null),
    quote("2024-01-08", 10),
  ], [dividend("2024-01-09", 2)], []);
  assert.equal(result.usedStartDate, "2024-01-08");
  assert.equal(result.actions[0].date, "2024-01-09");
  near(result.scenarios.reinvest.value, 220);
});

test("same-day valuations have no annualized return and empty history returns null", () => {
  assert.equal(simulate(100, "2024-01-01", [], [], []), null);
  const result = simulate(100, "2024-01-01", [quote("2024-01-01", 6)], [], []);
  assert.equal(result.scenarios.price.value, 100);
  assert.equal(result.scenarios.reinvest.cagr, null);
});

test("calendar dates reject rollover and non-ISO inputs", () => {
  assert.equal(isDateOnly("2024-02-29"), true);
  assert.equal(isDateOnly("2026-02-29"), false);
  assert.equal(isDateOnly("2026-02-01T00:00:00Z"), false);
});

test("portfolio values use each lot's own investment and keep currencies separate", () => {
  const first = simulate(100, "2024-01-01", [
    quote("2024-01-01", 10), quote("2024-02-01", 20),
  ], [dividend("2024-02-01", 1)], []);
  const second = simulate(300, "2024-01-02", [
    quote("2024-01-02", 10), quote("2024-03-01", 5),
  ], [], []);
  const lot = (id, simulation, currency, requestedStartDate) => positionFromCalculation(id, {
    ...simulation, ticker: "LOT", name: "Example", currency, requestedStartDate, source: "yahoo",
  });
  const a = lot("a", first, "USD", "2024-01-01");
  const b = { ...lot("b", second, "USD", "2024-01-02"), ticker: "TWO" };
  const c = lot("c", first, "EUR", "2024-01-01");
  assert.equal(b.usedStartDate, "2024-01-02");
  assert.equal(b.asOf, "2024-03-01");
  const [usd, eur] = portfolioTotals([a, b, c], "reinvest");
  assert.equal(usd.currency, "USD");
  near(usd.invested, 400);
  near(usd.value, 360);
  near(usd.profit, -40);
  near(usd.percentage, -10);
  assert.equal(eur.currency, "EUR");
  near(eur.value, 210);
  assert.deepEqual(usd.allocation.map(({ ticker, value }) => [ticker, value]), [["LOT", 210], ["TWO", 150]]);
  near(usd.allocation[0].share, 210 / 360);
  near(portfolioTotals([a, { ...a, id: "another" }], "cash")[0].allocation[0].value, 420);
  near(portfolioTotals([a, b], "price")[0].value, 350);
  assert.deepEqual(portfolioTotals([], "cash"), []);
});
