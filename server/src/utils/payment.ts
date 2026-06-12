import type { PaymentStatus } from "../types/index.js";

export function computePaymentStatus(total: number, paid: number): PaymentStatus {
  if (paid <= 0) return "unpaid";
  if (paid >= total) return "paid";
  return "partially_paid";
}

export function roundMoney(n: number) {
  return Math.round(n * 100) / 100;
}
