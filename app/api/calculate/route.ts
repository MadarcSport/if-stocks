import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import YahooFinance from "yahoo-finance2";

export const runtime = "nodejs";

type CalculateResponse = {
  ticker: string;
  amount: number;
  asOf: string;
  currentPrice: number;
  period: "oneYear" | "twoYears" | "fiveYears";
  years: number;
  requestedStartDate: string;
  usedStartDate: string;
  sharesBought: number;
  startPrice: number;
  endPrice: number;
  currentValue: number;
  profit: number;
  percentage: number;
  source: "yahoo" | "demo";
  notice?: string;
};

type PeriodKey = CalculateResponse["period"];

const yahooFinance = new YahooFinance();

const PERIODS: Array<{ key: PeriodKey; years: number; label: string }> = [
  { key: "oneYear", years: 1, label: "1 Year" },
  { key: "twoYears", years: 2, label: "2 Years" },
  { key: "fiveYears", years: 5, label: "5 Years" },
];

function isValidTicker(ticker: string) {
  return /^[A-Z.\-]{1,10}$/.test(ticker);
}

function toDateInput(value: Date) {
  return value.toISOString().slice(0, 10);
}

function getYearsAgoDate(years: number) {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - years);
  return date;
}

function getPeriodFromSearchParams(value: string | null) {
  if (value === "oneYear" || value === "twoYears" || value === "fiveYears") {
    return value;
  }

  return "twoYears";
}

function getYearsForPeriod(period: PeriodKey) {
  return PERIODS.find((entry) => entry.key === period)?.years ?? 2;
}

function getStartDateForPeriod(period: PeriodKey) {
  return getYearsAgoDate(getYearsForPeriod(period));
}

function buildResponseFromPrices(
  ticker: string,
  amount: number,
  period: PeriodKey,
  startDate: Date,
  usedStartDate: Date,
  asOfDate: Date,
  startPrice: number,
  endPrice: number,
  source: "yahoo" | "demo",
  notice?: string,
): CalculateResponse {
  const sharesBought = amount / startPrice;
  const currentValue = sharesBought * endPrice;
  const profit = currentValue - amount;
  const percentage = (profit / amount) * 100;

  return {
    ticker,
    amount,
    asOf: toDateInput(asOfDate),
    currentPrice: endPrice,
    period,
    years: getYearsForPeriod(period),
    requestedStartDate: toDateInput(startDate),
    usedStartDate: toDateInput(usedStartDate),
    sharesBought,
    startPrice,
    endPrice,
    currentValue,
    profit,
    percentage,
    source,
    notice,
  };
}

// Deterministic demo prices so hobby mode still works when upstream blocks requests.
function hashTicker(ticker: string) {
  return ticker.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

function buildDemoResponse(
  ticker: string,
  amount: number,
  period: PeriodKey,
  startDate: Date,
  currentPriceOverride?: number,
): CalculateResponse {
  const seed = hashTicker(ticker);
  const years = getYearsForPeriod(period);
  const usedStartDate = new Date(startDate);
  const asOfDate = new Date();

  const basePrice = 20 + (seed % 180);
  const demoCurrentPrice = Number(
    (basePrice * (0.95 + (seed % 5) * 0.05)).toFixed(2),
  );
  const endPrice = Number(
    (currentPriceOverride ?? demoCurrentPrice).toFixed(2),
  );
  const annualGrowth = 1.04 + (seed % 9) * 0.01;
  // Reverse-engineer an older price from today's price for a plausible demo timeline.
  const startPrice = Number((endPrice / annualGrowth ** years).toFixed(2));

  return buildResponseFromPrices(
    ticker,
    amount,
    period,
    startDate,
    usedStartDate,
    asOfDate,
    startPrice,
    endPrice,
    "demo",
    "Live Yahoo history is unavailable in this environment. Using demo-mode historical estimates.",
  );
}

async function fetchStooqLatestPrice(ticker: string) {
  try {
    const symbol = `${ticker.toLowerCase()}.us`;
    const url = `https://stooq.com/q/l/?s=${encodeURIComponent(symbol)}&i=d`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const raw = (await response.text()).trim();
    // Format: SYMBOL,YYYYMMDD,HHMMSS,OPEN,HIGH,LOW,CLOSE,VOLUME,
    const columns = raw.split(",");
    const close = Number(columns[6]);
    return Number.isFinite(close) && close > 0 ? close : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const ticker = request.nextUrl.searchParams
    .get("ticker")
    ?.trim()
    .toUpperCase();
  const rawAmount = request.nextUrl.searchParams.get("amount")?.trim() ?? "";
  const period = getPeriodFromSearchParams(
    request.nextUrl.searchParams.get("period"),
  );
  const amount = Number(rawAmount);

  if (!ticker || !isValidTicker(ticker)) {
    return NextResponse.json(
      { error: "Provide a valid ticker symbol." },
      { status: 400 },
    );
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "Provide an investment amount greater than zero." },
      { status: 400 },
    );
  }

  const startDate = getStartDateForPeriod(period);
  const endDate = new Date();
  const fallbackCurrentPrice = await fetchStooqLatestPrice(ticker);

  try {
    const chart = await yahooFinance.chart(ticker, {
      period1: startDate,
      period2: endDate,
      interval: "1d",
    });

    const rows = (chart.quotes ?? [])
      .map((row) => ({
        date: row.date instanceof Date ? row.date : new Date(row.date),
        close: Number(row.adjclose ?? row.close),
      }))
      .filter(
        (row) =>
          row.date instanceof Date &&
          !Number.isNaN(row.date.getTime()) &&
          Number.isFinite(row.close) &&
          row.close > 0,
      )
      .sort((left, right) => left.date.getTime() - right.date.getTime());

    if (rows.length < 2) {
      const payload = buildDemoResponse(
        ticker,
        amount,
        period,
        startDate,
        fallbackCurrentPrice ?? undefined,
      );
      return NextResponse.json(payload, {
        headers: {
          "Cache-Control": "no-store",
        },
      });
    }

    const first = rows[0];
    const last = rows[rows.length - 1];

    const payload = buildResponseFromPrices(
      ticker,
      amount,
      period,
      startDate,
      first.date,
      last.date,
      first.close,
      last.close,
      "yahoo",
    );

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const payload = buildDemoResponse(
      ticker,
      amount,
      period,
      startDate,
      fallbackCurrentPrice ?? undefined,
    );
    const message = error instanceof Error ? error.message : "fetch failed";
    return NextResponse.json(
      {
        ...payload,
        notice: `${payload.notice} ${fallbackCurrentPrice ? "Current price is live from Stooq." : "Current price is also estimated."} Reason: ${message}`,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
