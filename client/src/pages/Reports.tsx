import { useState } from "react";
import { api, downloadFile } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table } from "@/components/ui";
import { fmtCurrency, today } from "@/utils/format";

export function Reports() {
  const [daily, setDaily] = useState<Record<string, unknown> | null>(null);
  const [farmers, setFarmers] = useState<Record<string, unknown>[]>([]);
  const [customers, setCustomers] = useState<Record<string, unknown>[]>([]);
  const [date, setDate] = useState(today());

  const loadDaily = () => api<Record<string, unknown>>(`/reports/daily?date=${date}`).then(setDaily);
  const loadBalances = () => {
    api<Record<string, unknown>[]>("/reports/farmers").then(setFarmers);
    api<Record<string, unknown>[]>("/reports/customers").then(setCustomers);
  };

  return (
    <div>
      <PageHeader title="Reports" subtitle="Daily, weekly, and monthly business reports" />

      <div className="mb-6 flex flex-wrap gap-3">
        <Button onClick={() => downloadFile("/reports/weekly.xlsx", `weekly-report.xlsx`)}>Download Weekly Excel</Button>
        <Button onClick={() => downloadFile("/reports/monthly.pdf", `monthly-report.pdf`)} variant="secondary">Download Monthly PDF</Button>
      </div>

      <Card className="mb-6">
        <h3 className="mb-4 font-semibold">Daily Report</h3>
        <div className="mb-4 flex gap-3">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="max-w-xs" />
          <Button onClick={loadDaily}>Generate</Button>
        </div>
        {daily && (
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Milk (L)", daily.milkPurchased],
              ["Milk Cost", fmtCurrency(Number(daily.milkCost))],
              ["Sales", fmtCurrency(Number(daily.sales))],
              ["Expenses", fmtCurrency(Number(daily.expenses))],
              ["Returned (L)", daily.returnedMilk],
              ["Profit", fmtCurrency(Number(daily.profit))],
            ].map(([l, v]) => (
              <div key={String(l)} className="rounded-lg border p-3 dark:border-stone-700">
                <p className="text-xs text-stone-500">{String(l)}</p>
                <p className="font-bold">{String(v)}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold">Farmer Payment Report</h3>
            <Button size="sm" onClick={loadBalances}>Load</Button>
          </div>
          {farmers.length > 0 && <Table headers={["Farmer", "Owed", "Paid", "Balance"]} rows={farmers.map((f) => [f.farmer_name as string, fmtCurrency(Number(f.total_owed)), fmtCurrency(Number(f.total_paid)), fmtCurrency(Number(f.balance))])} />}
        </Card>
        <Card>
          <h3 className="mb-4 font-semibold">Customer Balance Report</h3>
          {customers.length > 0 && <Table headers={["Customer", "Purchases", "Paid", "Balance"]} rows={customers.map((c) => [c.customer_name as string, fmtCurrency(Number(c.total_purchases)), fmtCurrency(Number(c.total_paid)), fmtCurrency(Number(c.balance))])} />}
        </Card>
      </div>
    </div>
  );
}
