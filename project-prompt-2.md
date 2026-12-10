# Task: Implement Stock ROI Calculator using Finnhub API

I am building a Next.js (App Router), React, and TypeScript application. The goal is to calculate the return on investment (ROI) for a given stock if a user invested a specific amount 1, 2, or 5 years ago.

We are using the **Finnhub.io** free tier API. To avoid hitting rate limits or fetching huge payloads, we will fetch **Monthly Candles ('M')** instead of daily data.

## System & Environment Details
- Framework: Next.js (App Router)
- Language: TypeScript, React
- Styling: Tailwind CSS
- API Key Location: `process.env.FINNHUB_API_KEY` (already configured in `.env.local`)

---

## Step 1: Create the Next.js API Route
Please create or update the file `app/api/calculate/route.ts`. This route needs to:
1. Accept `ticker` and `amount` as URL search parameters.
2. Calculate UNIX timestamps for **today** and **5 years ago**.
3. Fetch data from: `https://finnhub.io/api/v1/stock/candle?symbol=${ticker}&resolution=M&from=${fiveYearsAgo}&to=${now}&token=${process.env.FINNHUB_API_KEY}`
4. Parse the closing prices array (`data.c`).
5. Extract the closing prices from approximately 12 months ago (1 year), 24 months ago (2 years), and 60 months ago (5 years) relative to the end of the array.
6. Calculate:
   - `sharesBought = investmentAmount / historicalPrice`
   - `currentValue = sharesBought * currentPrice`
   - `profit = currentValue - investmentAmount`
   - `percentage = (profit / investmentAmount) * 100`
7. Return a clean JSON response with safe TypeScript types.

---

## Step 2: Connect Frontend to the API
Please update my main Page or Form component (where the "Calculate" button lives) to:
1. Use React `useState` to track input for `ticker` and `amount`.
2. Implement a `handleCalculate` function that fetches from `/api/calculate?ticker=${ticker}&amount=${amount}` when the calculate button is clicked.
3. Store the response data in a state variable and map it nicely to the UI display cards.
4. Include clean error handling if the API returns a 404 or a rate-limit error.

Please review my existing files and generate the code for both the API backend route and the updated frontend interaction.