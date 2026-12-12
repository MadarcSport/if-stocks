export const PERIODS = { oneYear: 1, twoYears: 2, fiveYears: 5 } as const;

export const SCENARIOS = {
  price: "Price only",
  cash: "Cash dividends",
  reinvest: "Reinvest dividends",
} as const;

export type Scenario = keyof typeof SCENARIOS;
type DateOnly = string;
type Quote = { date: DateOnly; close: number | null };
type Dividend = { date: DateOnly; amount: number };
type Split = { date: DateOnly; numerator: number; denominator: number };

export type CorporateAction =
  | { kind: "dividend"; date: DateOnly; amount: number; cash: number; reinvested: number }
  | ({ kind: "split" } & Split);

type Values = Record<Scenario, number>;
type Metrics = { value: number; profit: number; percentage: number; multiplier: number; cagr: number | null };

export type Simulation = NonNullable<ReturnType<typeof simulate>>;
export type Calculation = Simulation & {
  ticker: string;
  name: string;
  currency: string;
  requestedStartDate: string;
  source: "yahoo";
};

const DAY = 86_400_000;

export function isValidTicker(ticker: string) {
  return /^[A-Z0-9][A-Z0-9.-]{0,19}$/.test(ticker);
}

export function isValidAmount(amount: number) {
  return Number.isFinite(amount) && amount >= 0.01 && amount <= 1_000_000_000;
}

export function isDateOnly(value: string) {
  const date = new Date(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function simulate(
  amount: number,
  start: DateOnly,
  quotes: Quote[],
  dividends: Dividend[],
  splits: Split[],
) {
  const closes = new Map<DateOnly, number>();
  for (const { date, close } of quotes) {
    if (date >= start && close !== null && Number.isFinite(close) && close > 0) {
      closes.set(date, close);
    }
  }

  const sessions = [...closes].sort(([left], [right]) => left.localeCompare(right));
  if (sessions.length === 0) return null;

  const [usedStartDate, startPrice] = sessions[0];
  const [asOf, endPrice] = sessions[sessions.length - 1];
  const splitEvents = splits
    .filter(({ date }) => date > usedStartDate && date <= asOf)
    .map((split): CorporateAction => ({ ...split, kind: "split" }));

  // Yahoo's Close and historical dividend amounts use the same split-adjusted basis.
  // Keep shares on that basis throughout. Split events are informational.
  const baseShares = amount / startPrice;
  let reinvestedShares = baseShares;
  let cash = 0;
  let dividendsReinvested = 0;
  const actions: CorporateAction[] = [...splitEvents];
  const eligibleDividends = dividends
    .filter(({ date, amount }) => date > usedStartDate && date <= asOf && amount > 0)
    .sort((left, right) => left.date.localeCompare(right.date));

  let nextDividend = 0;
  const history = sessions.map(([date, close], index) => {
    let reinvestAtClose = 0;
    while (nextDividend < eligibleDividends.length && eligibleDividends[nextDividend].date <= date) {
      const dividend = eligibleDividends[nextDividend++];
      const cashPayment = baseShares * dividend.amount;
      const reinvested = reinvestedShares * dividend.amount;
      cash += cashPayment;
      reinvestAtClose += reinvested;
      actions.push({ ...dividend, kind: "dividend", cash: cashPayment, reinvested });
    }
    dividendsReinvested += reinvestAtClose;
    reinvestedShares += reinvestAtClose / close;

    const priceValue = index === 0 ? amount : baseShares * close;
    const values: Values = {
      price: priceValue,
      cash: priceValue + cash,
      reinvest: index === 0 ? amount : reinvestedShares * close,
    };
    return { date, values };
  });

  const elapsedYears = (Date.parse(asOf) - Date.parse(usedStartDate)) / DAY / 365.2425;
  const finalValues = history[history.length - 1].values;
  const metrics = (value: number): Metrics => {
    const multiplier = value / amount;
    const cagr = elapsedYears > 0 ? Math.expm1(Math.log(multiplier) / elapsedYears) * 100 : null;
    return {
      value, profit: value - amount, multiplier, percentage: (multiplier - 1) * 100,
      cagr: cagr !== null && Number.isFinite(cagr) ? cagr : null,
    };
  };

  return {
    amount, usedStartDate, asOf, startPrice, endPrice, cash, dividendsReinvested,
    history,
    scenarios: {
      price: metrics(finalValues.price),
      cash: metrics(finalValues.cash),
      reinvest: metrics(finalValues.reinvest),
    },
    actions: actions.sort((left, right) => right.date.localeCompare(left.date)),
  };
}
