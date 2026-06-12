export function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-ET", { style: "currency", currency: "ETB", maximumFractionDigits: 2 }).format(n);
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function paymentBadge(status: string): "green" | "yellow" | "red" {
  if (status === "paid") return "green";
  if (status === "partially_paid") return "yellow";
  return "red";
}
