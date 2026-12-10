"use client";

import { FormEvent, useState } from "react";

const POPULAR_TICKERS = ["AAPL", "TSLA", "MSFT", "NVDA", "AMZN", "META"];

type PeriodKey = "oneYear" | "twoYears" | "fiveYears";

type CalculateApiResponse = {
  ticker: string;
  amount: number;
  asOf: string;
  currentPrice: number;
  period: PeriodKey;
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

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

function formatPercent(value: number) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(2)}%`;
}

function formatDisplayDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function isValidTicker(value: string) {
  return /^[A-Z.\-]{1,10}$/.test(value);
}

export function InvestmentCalculator() {
  const [ticker, setTicker] = useState("AAPL");
  const [amount, setAmount] = useState("2000");
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey>("twoYears");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CalculateApiResponse | null>(null);

  async function runCalculation(periodToUse: PeriodKey) {
    const normalizedTicker = ticker.trim().toUpperCase();
    const amountValue = Number(amount);

    if (!isValidTicker(normalizedTicker)) {
      setError("Enter a valid stock ticker such as AAPL or NVDA.");
      setResult(null);
      return;
    }

    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      setError("Enter an investment amount greater than zero.");
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch(
        `/api/calculate?ticker=${encodeURIComponent(normalizedTicker)}&amount=${encodeURIComponent(String(amountValue))}&period=${encodeURIComponent(periodToUse)}`,
      );
      const payload = (await response.json()) as
        | CalculateApiResponse
        | { error: string };

      if (!response.ok || "error" in payload) {
        throw new Error(
          "error" in payload
            ? payload.error
            : "Unable to fetch ROI data right now.",
        );
      }

      setResult(payload);
      setNotice(payload.notice ?? null);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Unable to complete the calculation right now.",
      );
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runCalculation(selectedPeriod);
  }

  const periodEntries: Array<[PeriodKey, string]> = [
    ["oneYear", "1 Year"],
    ["twoYears", "2 Years"],
    ["fiveYears", "5 Years"],
  ];
  const selectedPeriodLabel =
    periodEntries.find(([key]) => key === selectedPeriod)?.[1] ?? "2 Years";

  return (
    <main className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <div className="rounded-[28px] border border-border bg-surface px-5 py-4 text-center text-sm text-zinc-500 shadow-[0_18px_60px_rgba(24,24,27,0.06)] backdrop-blur sm:px-6">
          Ad space ready: top banner placeholder for AdSense or sponsorship
          creative.
        </div>

        <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="rounded-[32px] border border-border bg-surface px-6 py-8 shadow-[0_24px_80px_rgba(24,24,27,0.08)] backdrop-blur sm:px-8">
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-zinc-500">
              Demo stock calculator
            </p>
            <h1 className="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
              What If You Invested...?
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600 sm:text-lg">
              Enter a ticker and amount to estimate your ROI from 1, 2, and 5
              years ago.
            </p>

            <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-medium text-zinc-700">
                  Stock ticker
                  <input
                    className="h-12 rounded-2xl border border-zinc-200 bg-white px-4 text-base uppercase text-zinc-950 outline-none transition focus:border-zinc-400"
                    list="popular-tickers"
                    maxLength={10}
                    name="ticker"
                    onChange={(event) =>
                      setTicker(event.target.value.toUpperCase())
                    }
                    placeholder="AAPL"
                    value={ticker}
                  />
                  <datalist id="popular-tickers">
                    {POPULAR_TICKERS.map((entry) => (
                      <option key={entry} value={entry} />
                    ))}
                  </datalist>
                </label>

                <label className="grid gap-2 text-sm font-medium text-zinc-700">
                  Investment amount
                  <input
                    className="h-12 rounded-2xl border border-zinc-200 bg-white px-4 text-base text-zinc-950 outline-none transition focus:border-zinc-400"
                    inputMode="decimal"
                    min="1"
                    name="amount"
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="2000"
                    step="0.01"
                    value={amount}
                  />
                </label>
              </div>

              <div className="grid gap-2 text-sm font-medium text-zinc-700">
                <span>Time horizon</span>
                <div className="inline-flex w-fit rounded-full border border-zinc-200 bg-white p-1">
                  {periodEntries.map(([key, label]) => (
                    <button
                      className={`rounded-full px-4 py-2 text-sm transition ${
                        selectedPeriod === key
                          ? "bg-zinc-950 text-white"
                          : "text-zinc-600"
                      }`}
                      key={key}
                      onClick={() => {
                        setSelectedPeriod(key);
                        if (key !== selectedPeriod) {
                          void runCalculation(key);
                        }
                      }}
                      type="button"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  className="inline-flex h-12 items-center justify-center rounded-full bg-zinc-950 px-6 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
                  disabled={loading}
                  type="submit"
                >
                  {loading ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Calculating
                    </span>
                  ) : (
                    "Calculate"
                  )}
                </button>
                <p className="text-sm leading-6 text-zinc-500">
                  Runs against your backend route and returns ROI for the
                  selected horizon.
                </p>
              </div>

              {error ? (
                <p
                  className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  role="alert"
                >
                  {error}
                </p>
              ) : null}

              {notice ? (
                <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  {notice}
                </p>
              ) : null}
            </form>
          </div>

          <aside className="grid gap-6">
            <section className="rounded-[32px] border border-border bg-surface-strong px-6 py-8 shadow-[0_24px_80px_rgba(24,24,27,0.07)] sm:px-8">
              <p className="text-sm font-medium uppercase tracking-[0.22em] text-zinc-500">
                Results
              </p>
              {result ? (
                <div className="mt-5 grid gap-6">
                  <div>
                    <p className="text-sm text-zinc-500">Current snapshot</p>
                    <p className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950">
                      {result.ticker} at {formatCurrency(result.currentPrice)}
                    </p>
                    <p className="mt-2 text-base text-zinc-600">
                      As of {formatDisplayDate(result.asOf)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-4">
                    <p className="text-sm font-medium text-zinc-700">
                      Selected horizon: {selectedPeriodLabel}
                    </p>
                    <p className="mt-2 text-xl font-semibold text-zinc-950">
                      {formatCurrency(result.currentValue)}
                    </p>
                    <p className="mt-1 text-sm text-zinc-600">
                      Shares bought:{" "}
                      {numberFormatter.format(result.sharesBought)}
                    </p>
                    <p className="mt-1 text-sm text-zinc-600">
                      Historical price: {formatCurrency(result.startPrice)} on{" "}
                      {formatDisplayDate(result.usedStartDate)}
                    </p>
                    <p className="mt-1 text-sm text-zinc-600">
                      Profit/Loss: {formatCurrency(result.profit)} (
                      {formatPercent(result.percentage)})
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Data source:{" "}
                      {result.source === "demo" ? "Demo mode" : "Yahoo Finance"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-5 rounded-3xl border border-dashed border-zinc-300 bg-zinc-50 px-5 py-8 text-sm leading-7 text-zinc-500">
                  Run a calculation to see estimated value, shares purchased,
                  and return percentages for 1, 2, and 5 years.
                </div>
              )}
            </section>

            <section className="rounded-[32px] border border-border bg-surface px-6 py-8 shadow-[0_24px_80px_rgba(24,24,27,0.06)] sm:px-8">
              <p className="text-sm font-medium uppercase tracking-[0.22em] text-zinc-500">
                FAQ
              </p>
              <div className="mt-5 grid gap-4 text-sm leading-7 text-zinc-600">
                <div>
                  <h2 className="font-semibold text-zinc-950">
                    Which prices are used?
                  </h2>
                  <p>
                    Yahoo Finance daily prices when available. If Yahoo is
                    unreachable, deterministic demo-mode prices are used.
                  </p>
                </div>
                <div>
                  <h2 className="font-semibold text-zinc-950">
                    Why might dates differ a little?
                  </h2>
                  <p>
                    The backend picks the nearest candle at or before each
                    1-year, 2-year, or 5-year target date.
                  </p>
                </div>
                <div>
                  <h2 className="font-semibold text-zinc-950">
                    Does this include taxes or fees?
                  </h2>
                  <p>
                    No, this is a pure price-based estimate to compare rough ROI
                    scenarios.
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </section>
      </div>
    </main>
  );
}
