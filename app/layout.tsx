import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Time Reverse Stock Calculator – See Past Investments",
  description:
    "Ever wondered how much you'd have if you invested in Apple, Tesla, or Nvidia years ago? Use our free historical stock calculator.",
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
