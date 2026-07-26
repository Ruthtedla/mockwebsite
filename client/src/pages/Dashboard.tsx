import { useEffect, useState } from "react";
import { api } from "@/api/client";
import type { DashboardMetrics } from "@/types";
import { PageHeader, StatCard, Card, Alert, Badge } from "@/components/ui";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";

function fmt(n: number) {
  return new Intl.NumberFormat("en-ET", { style: "currency", currency: "ETB", maximumFractionDigits: 0 }).format(n);
}

export function Dashboard() {
  const [data, setData] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<DashboardMetrics>("/dashboard")
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load dashboard"));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
        <p className="font-semibold">Could not load dashboard</p>
        <p className="mt-2 text-sm">{error}</p>
        <p className="mt-3 text-sm">Try running <code className="rounded bg-red-100 px-1 dark:bg-red-900/50">npm run db:migrate</code> in the project folder, then refresh.</p>
      </div>
    );
  }

  if (!data) return <div className="animate-pulse text-stone-400">Loading dashboard...</div>;

  return (
    <div>
      <PageHeader title="Owner Dashboard" subtitle="Today's and monthly business overview" />

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">Key Metrics — This Month</h2>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Milk Purchased" value={`${data.kpis.totalMilkPurchasedMonth.toFixed(0)} L`} />
        <StatCard label="Sales Revenue" value={fmt(data.kpis.totalSalesRevenueMonth)} accent="text-emerald-700 dark:text-emerald-400" />
        <StatCard label="Owed to Farmers" value={fmt(data.kpis.totalOwedToFarmers)} accent="text-amber-600 dark:text-amber-400" />
        <StatCard label="Customer Outstanding" value={fmt(data.kpis.totalCustomerOutstanding)} accent="text-sky-600 dark:text-sky-400" />
        <StatCard label="Net Profit" value={fmt(data.kpis.netProfitMonth)} accent={data.kpis.netProfitMonth >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"} />
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Today — Milk (L)" value={data.today.milkPurchased} />
        <StatCard label="Today — Revenue" value={fmt(data.today.salesRevenue)} />
        <StatCard label="Today — Expenses" value={fmt(data.today.expenses)} />
        <StatCard label="Month — Returned Milk" value={`${data.month.returnedMilkLiters} L`} />
      </div>

      {data.lowStockAlerts.length > 0 && (
        <Alert type="warning">
          <strong>Low stock:</strong> {data.lowStockAlerts.map((s) => `${s.product_name} (${s.current_stock} ${s.unit})`).join(", ")}
        </Alert>
      )}

      {(data.salaryReminders ?? []).length > 0 && (
        <Card className="mb-8 border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-amber-900 dark:text-amber-200">Salary Reminders</h3>
            <Link to="/app/employees" className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400">Manage employees →</Link>
          </div>
          <div className="space-y-3">
            {(data.salaryReminders ?? []).map((r) => (
              <div key={r.employeeId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white p-3 dark:border-amber-800 dark:bg-stone-900">
                <div>
                  <p className="font-medium">{r.fullName}</p>
                  <p className="text-sm text-stone-500 dark:text-stone-400">{fmt(r.salary)} · Due {r.dueDate}</p>
                </div>
                <Badge color={r.urgency === "overdue" ? "red" : r.urgency === "tomorrow" ? "yellow" : "blue"}>
                  {r.daysUntil < 0 ? `${Math.abs(r.daysUntil)} days overdue` : r.daysUntil === 0 ? "Due today" : r.daysUntil === 1 ? "Due tomorrow" : `Due in ${r.daysUntil} days`}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 font-semibold">Monthly Revenue & Expenses</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.charts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip formatter={(v) => fmt(Number(v))} />
              <Legend />
              <Bar dataKey="revenue" fill="#047857" name="Revenue" />
              <Bar dataKey="expenses" fill="#f59e0b" name="Expenses" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <h3 className="mb-4 font-semibold">Milk Collection Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.charts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="milkLiters" stroke="#0ea5e9" name="Liters" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card>
        <h3 className="mb-4 font-semibold">Current Stock</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.stock.map((s) => (
            <div key={s.product_name} className="rounded-lg border border-stone-200 p-3 dark:border-stone-700">
              <p className="font-medium">{s.product_name}</p>
              <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{s.current_stock} {s.unit}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
