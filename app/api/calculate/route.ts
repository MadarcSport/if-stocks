import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import YahooFinance from "yahoo-finance2";
import {
  isDateOnly, isValidAmount, isValidTicker, PERIODS, simulate,
  type Calculation,
} from "../../simulation";

export const runtime = "nodejs";
const yahoo = new YahooFinance();

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const ticker = params.get("ticker")?.trim().toUpperCase() ?? "";
  const amount = Number(params.get("amount"));
  const periodParam = params.get("period");
  const period = periodParam === "oneYear" || periodParam === "fiveYears" ? periodParam : "twoYears";
  if (!isValidTicker(ticker)) return error("Enter a valid Yahoo Finance ticker.", 400);
  if (!isValidAmount(amount)) return error("Enter an amount between 0.01 and 1 billion.", 400);

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const preset = new Date(now);
  preset.setUTCFullYear(preset.getUTCFullYear() - PERIODS[period]);
  if (preset.getUTCMonth() !== now.getUTCMonth()) preset.setUTCDate(0);
  const start = params.get("startDate") ?? preset.toISOString().slice(0, 10);
  if (!isDateOnly(start) || start < "1900-01-01" || start > today) {
    return error("Choose a purchase date from 1900 through today.", 400);
  }

  try {
    // Pad the fetch so the requested exchange-local day is present in any time zone.
    const chart = await yahoo.chart(ticker, {
      period1: new Date(Date.parse(start) - 86_400_000),
      period2: now,
      interval: "1d",
      events: "div|split",
      includePrePost: false,
    });
    const dateFormat = new Intl.DateTimeFormat("en", {
      year: "numeric", month: "2-digit", day: "2-digit", timeZone: chart.meta.exchangeTimezoneName,
    });
    const exchangeDate = (date: Date) => {
      const parts = dateFormat.formatToParts(date);
      return ["year", "month", "day"].map(type => parts.find(part => part.type === type)?.value).join("-");
    };
    const simulation = simulate(
      amount, start,
      chart.quotes.map(({ date, close }) => ({ date: exchangeDate(date), close })),
      (chart.events?.dividends ?? []).map(item => ({ ...item, date: exchangeDate(item.date) })),
      (chart.events?.splits ?? []).map(item => ({ ...item, date: exchangeDate(item.date) })),
    );
    if (!simulation) return error("No trading sessions found on or after the purchase date.", 404);

    const payload: Calculation = {
      ...simulation,
      ticker,
      name: chart.meta.longName ?? chart.meta.shortName ?? ticker,
      currency: chart.meta.currency,
      requestedStartDate: start,
      source: "yahoo",
    };
    const reinvested = simulation.scenarios.reinvest;
    return NextResponse.json({
      ...payload,
      period: params.has("startDate") ? "custom" : period,
      years: params.has("startDate") ? null : PERIODS[period],
      currentPrice: simulation.endPrice,
      sharesBought: amount / simulation.startPrice,
      currentValue: reinvested.value,
      profit: reinvested.profit,
      percentage: reinvested.percentage,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    if (cause instanceof Error && cause.name === "NoDataError") {
      return error("Yahoo Finance found no history for this ticker.", 404);
    }
    console.error("Yahoo Finance historical data request failed", cause instanceof Error ? cause.name : "");
    return error("Yahoo Finance historical data is unavailable. Check the ticker or try again shortly.", 502);
  }
}
