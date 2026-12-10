# Project: Time Reverse Stock Investment Calculator

## 🎯 Core Concept

A simple, fast, single-page web tool that answers: **"If I invested X dollars in Y stock, Z years ago, how much would I have today?"**

## 👥 Target User Flow

1. User lands on the page. Sees a clean calculator interface.
2. User selects a stock ticker (e.g., AAPL, TSLA, MSFT, NVDA, AMZN).
3. User enters an amount (e.g., $2000).
4. User selects a past date (e.g., "2 years ago" or picks a specific date).
5. User clicks **"Calculate"**.
6. Page displays:
   - Past price per share on that date
   - Shares purchased
   - Current value
   - Total profit/loss
   - Percentage return

## 📊 Data Source

Use **Alpha Vantage API** (free tier).

- Endpoint: `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY_ADJUSTED&symbol={TICKER}&apikey={API_KEY}`
- Use the `5. adjusted close` price for accurate split/dividend handling.
- Store API key in a backend function (Netlify/Vercel) OR use a proxy. Do not expose in frontend.

## 🎨 Design Requirements

- **Style**: Minimalist, clean, white/grey background, no clutter.
- **Font**: System default (Inter or Arial).
- **Responsive**: Works perfectly on mobile and desktop.
- **Speed**: No heavy libraries. Vanilla HTML/CSS/JS only.
- **AdSense ready**: Leave space for ads (top banner, sidebar, or between results).

## 🔧 Technical Constraints

- No external CSS frameworks (Tailwind/Bootstrap).
- Use modern JavaScript (ES6+).
- Cache API results in localStorage for 1 hour to avoid rate limits.
- Show loading spinner during API calls.
- Handle errors gracefully (e.g., "Rate limit exceeded, try later").

## 📈 SEO & Content

- Title tag: "Time Reverse Stock Calculator – See Past Investments"
- Meta description: "Ever wondered how much you'd have if you invested in Apple, Tesla, or Nvidia years ago? Use our free historical stock calculator."
- H1: "What If You Invested...?"
- Add a small FAQ section at bottom:
  - Q: How accurate is this? A: Uses daily adjusted close prices.
  - Q: Does it include dividends? A: Adjusted close includes dividends.
  - Q: What stocks are supported? A: Any US stock on Alpha Vantage.

## ✅ Deliverable

Generate a complete `index.html` file that includes:

- All HTML structure
- Inline CSS (<style> tag)
- Vanilla JavaScript with fetch API
- Mobile-first responsive design
- Comments explaining key functions

## 🧪 Sample Calculation

If user selects AAPL, $2000, "2 years ago":

- Fetch AAPL price from exactly 2 years ago.
- Fetch current AAPL price.
- Past price = $150, Current price = $220.
- Shares = 2000 / 150 = 13.33
- Current value = 13.33 \* 220 = $2933.33
- Profit = $933.33
- Display: "Your $2000 would be worth $2933.33 today (+46.7%)"

## 🔑 Placeholder for API Key

Use `const API_KEY = 'YOUR_DEMO_KEY'` initially. Add a comment: "Replace with your actual Alpha Vantage API key."
