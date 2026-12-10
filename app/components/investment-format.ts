const dates = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const percent = new Intl.NumberFormat("en", { maximumFractionDigits: 2, signDisplay: "exceptZero" });
export const formatDate = (date: string) => dates.format(new Date(date));
export const formatPercent = (value: number) => `${percent.format(value)}%`;

export function money(currency: string, value: number, compact = false) {
  const format = new Intl.NumberFormat("en", {
    style: /^[A-Z]{3}$/.test(currency) ? "currency" : "decimal",
    currency: /^[A-Z]{3}$/.test(currency) ? currency : undefined,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 2,
  }).format(value);
  return /^[A-Z]{3}$/.test(currency) ? format : `${format} ${currency}`;
}
