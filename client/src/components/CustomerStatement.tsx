import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { Button, Card, Table } from "@/components/ui";
import { fmtCurrency } from "@/utils/format";
import { Printer } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

type Statement = {
  customer: { customer_name: string; phone?: string; address?: string; customer_type: string };
  balance: { totalPurchases: number; totalPaid: number; balance: number; paymentStatus: string };
  sales: { sale_date: string; order_number: string; total_amount: string; amount_paid: string; payment_status: string }[];
  payments: { payment_date: string; amount: string; notes?: string }[];
};

export function CustomerStatement({ customerId, onClose }: { customerId: string; onClose: () => void }) {
  const [data, setData] = useState<Statement | null>(null);

  useEffect(() => {
    api<Statement>(`/customers/${customerId}/statement`).then(setData);
  }, [customerId]);

  if (!data) return <p className="text-stone-400">Loading statement...</p>;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:relative print:inset-auto print:bg-white">
      <Card className="max-h-[90vh] w-full max-w-2xl overflow-auto print:max-h-none print:shadow-none">
        <div className="mb-4 flex items-center justify-between print:hidden">
          <h3 className="text-lg font-bold">Payment Statement</h3>
          <div className="flex gap-2">
            <Button onClick={() => window.print()} variant="secondary"><Printer className="h-4 w-4" /> Print</Button>
            <Button onClick={onClose} variant="ghost">Close</Button>
          </div>
        </div>

        <div className="statement-print">
          <BrandLogo variant="statement" className="mb-6" />
          <p className="mb-6 text-center text-sm font-medium text-stone-600">Customer Payment Statement · {new Date().toLocaleDateString()}</p>

          <div className="mb-4">
            <p className="font-semibold">{data.customer.customer_name}</p>
            <p className="text-sm capitalize text-stone-500">{data.customer.customer_type}</p>
            {data.customer.phone && <p className="text-sm">{data.customer.phone}</p>}
            {data.customer.address && <p className="text-sm">{data.customer.address}</p>}
          </div>

          <div className="mb-6 grid grid-cols-2 gap-4 rounded-lg bg-stone-50 p-4 dark:bg-stone-800 sm:grid-cols-3">
            <div><p className="text-xs text-stone-500">Total Purchases</p><p className="font-bold">{fmtCurrency(data.balance.totalPurchases)}</p></div>
            <div><p className="text-xs text-stone-500">Total Paid</p><p className="font-bold">{fmtCurrency(data.balance.totalPaid)}</p></div>
            <div><p className="text-xs text-stone-500">Balance Due</p><p className="font-bold text-emerald-700">{fmtCurrency(data.balance.balance)}</p></div>
          </div>

          <h4 className="mb-2 font-semibold">Sales</h4>
          <Table
            headers={["Date", "Order #", "Total", "Paid", "Status"]}
            rows={data.sales.length ? data.sales.map((s) => [
              s.sale_date, s.order_number, fmtCurrency(Number(s.total_amount)), fmtCurrency(Number(s.amount_paid)), s.payment_status,
            ]) : [["—", "—", "—", "—", "No sales yet"]]}
          />

          <h4 className="mb-2 mt-6 font-semibold">Payments</h4>
          <Table
            headers={["Date", "Amount", "Notes"]}
            rows={data.payments.length ? data.payments.map((p) => [p.payment_date, fmtCurrency(Number(p.amount)), p.notes || "—"]) : [["—", "—", "No payments yet"]]}
          />
        </div>
      </Card>
    </div>
  );
}
