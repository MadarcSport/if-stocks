```markdown
# Project: Time Reverse Stock Investment Calculator for Next.js

## 🎯 Core Concept

Build a fast, SEO-friendly stock calculator inside the existing Next.js App Router project. The app answers: **"If I invested X dollars in Y stock, Z years ago, how much would I have today?"**

## 👥 Target User Flow

1. User lands on the homepage and sees a clean calculator interface.
2. User enters a stock ticker such as AAPL, TSLA, MSFT, NVDA, or AMZN.
3. User enters an investment amount such as $2000.
4. User chooses either a relative date like "2 years ago" or a specific past date.
5. User clicks **"Calculate"**.
6. The page shows:
   - Past adjusted close price
   - Shares purchased
   - Current value
   - Profit or loss
   - Percentage return
   - A note when the selected date falls on a non-trading day and the app uses the closest earlier trading date

## 📊 Data Source

Use **Alpha Vantage TIME_SERIES_DAILY_ADJUSTED** data.

- Fetch data only from a server-side route handler in `app/api/stock/route.ts`.
- Keep the API key in `ALPHA_VANTAGE_API_KEY` in an `.env` file.
- Never expose the private API key to client-side code.
- Use `5. adjusted close` for split and dividend-aware calculations.

## 🧱 Technical Stack

- Next.js App Router
- React with TypeScript
- Tailwind CSS for styling
- Client-side localStorage cache for 1 hour per ticker
- Server-side proxy route for Alpha Vantage requests

## 🎨 Design Requirements

- Minimalist, clean, white/grey visual direction
- Mobile-first responsive layout
- Lightweight feel with no heavy component libraries
- AdSense-friendly placeholders for banner or sidebar ads
- Result area should be immediately scannable

## 🔧 Technical Constraints

- Keep the app to a single main page for the calculator experience
- Use a Client Component for the interactive form and result rendering
- Use a Route Handler for secure API access
- Show a loading spinner while fetching data
- Handle API errors and rate limits gracefully
- Cache normalized stock data in localStorage for one hour
- Use the nearest earlier trading day if the requested date has no market data

## 📈 SEO & Content

- Page title: "Time Reverse Stock Calculator – See Past Investments"
- Meta description: "Ever wondered how much you'd have if you invested in Apple, Tesla, or Nvidia years ago? Use our free historical stock calculator."
- H1: "What If You Invested...?"
- Include a compact FAQ section with:
  - How accurate is this?
  - Does it include dividends?
  - What stocks are supported?

## ✅ Deliverables

Implement these files in the Next.js project:

- `app/page.tsx` for the homepage
- `app/components/investment-calculator.tsx` for the interactive calculator UI
- `app/api/stock/route.ts` for the Alpha Vantage proxy
- `app/layout.tsx` metadata updates
- `.env.example` with `ALPHA_VANTAGE_API_KEY=YOUR_DEMO_KEY`

## 🧪 Sample Calculation

If the user selects AAPL, enters $2000, and chooses "2 years ago":

- Load the historical daily adjusted series for AAPL
- Find the adjusted close on the requested day or nearest earlier trading day
- Find the most recent adjusted close
- Example math:
  - Past price = $150
  - Current price = $220
  - Shares = 2000 / 150 = 13.33
  - Current value = 13.33 × 220 = $2933.33
  - Profit = $933.33
  - Display: "Your $2000 would be worth $2933.33 today (+46.7%)"

## 📦 Extra Deliverable

Keep a standalone vanilla version of the original concept available at `public/vanilla/index.html` for comparison or static deployment experiments.
```
