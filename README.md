This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Install dependencies with `npm ci` on Node.js 22 or later, then start the development server.

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Historical simulation

Run `npm test` for the split and dividend calculations, `npm run lint` for lint, and `npm run build` for a production build.

The simulator compares price-only, cash-dividend, and dividend-reinvestment outcomes using Yahoo Finance daily history. It enters at the first available session close on or after the requested purchase date. The latest daily value can include an in-progress session. Close prices and reported dividend amounts already reflect splits. The simulator uses those values directly and shows split events in the timeline.

Dividends are credited on the ex-date for positions held before that date. Reinvestment uses the close on the ex-date or the next session with a valid close. Fractional shares are supported. Taxes, fees, interest on cash, foreign exchange conversion, and non-dividend distributions are outside the model. The API returns an error when Yahoo history is unavailable.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
