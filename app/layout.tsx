import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IF Stocks | Historical Investment Simulator",
  description:
    "Compare the historical value of a stock investment with price returns, cash dividends, and dividend reinvestment.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
