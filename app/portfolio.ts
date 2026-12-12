import type { Calculation, Scenario } from "./simulation";

export type Position = Pick<Calculation, "ticker" | "name" | "amount" | "currency" | "requestedStartDate" | "usedStartDate" | "asOf"> & {
  id: string;
  values: Record<Scenario, number>;
};

export function positionFromCalculation(id: string, result: Calculation): Position {
  const { ticker, name, amount, currency, requestedStartDate, usedStartDate, asOf, scenarios } = result;
  return {
    id, ticker, name, amount, currency, requestedStartDate, usedStartDate, asOf,
    values: { price: scenarios.price.value, cash: scenarios.cash.value, reinvest: scenarios.reinvest.value },
  };
}

export function portfolioTotals(positions: Position[], scenario: Scenario) {
  const currencies = new Map<string, { invested: number; value: number; byTicker: Map<string, number> }>();
  for (const { ticker, currency, amount, values } of positions) {
    const total = currencies.get(currency) ?? { invested: 0, value: 0, byTicker: new Map<string, number>() };
    total.invested += amount;
    total.value += values[scenario];
    total.byTicker.set(ticker, (total.byTicker.get(ticker) ?? 0) + values[scenario]);
    currencies.set(currency, total);
  }

  return [...currencies].map(([currency, { invested, value, byTicker }]) => ({
    currency, invested, value, profit: value - invested, percentage: (value / invested - 1) * 100,
    allocation: [...byTicker].map(([ticker, positionValue]) => ({
      ticker, value: positionValue, share: positionValue / value,
    })),
  }));
}
