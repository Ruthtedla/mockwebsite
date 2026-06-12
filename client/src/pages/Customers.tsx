import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table, Badge } from "@/components/ui";
import { CustomerStatement } from "@/components/CustomerStatement";
import { fmtCurrency, paymentBadge } from "@/utils/format";
import { FileText } from "lucide-react";

export function Customers() {
  const [customers, setCustomers] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ customerName: "", phone: "", address: "", customerType: "shop" });
  const [statementId, setStatementId] = useState<string | null>(null);

  const load = () => api<Record<string, unknown>[]>("/customers").then(setCustomers);
  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/customers", { method: "POST", body: JSON.stringify(form) });
    setForm({ customerName: "", phone: "", address: "", customerType: "shop" });
    load();
  };

  return (
    <div>
      <PageHeader title="Customers" subtitle="Distributors and shops" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h3 className="mb-4 font-semibold">Add Customer</h3>
          <form onSubmit={submit}>
            <Field label="Customer Name"><Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
            <Field label="Type">
              <select className="w-full rounded-lg border px-4 py-3" value={form.customerType} onChange={(e) => setForm({ ...form, customerType: e.target.value })}>
                <option value="shop">Shop</option>
                <option value="distributor">Distributor</option>
              </select>
            </Field>
            <Button type="submit" size="lg" className="w-full">Add Customer</Button>
          </form>
        </Card>
        <Card className="lg:col-span-2">
          <Table
            headers={["Name", "Type", "Purchases", "Paid", "Balance", "Status", ""]}
            rows={customers.map((c) => [
              c.customer_name as string,
              c.customer_type as string,
              fmtCurrency(Number(c.totalPurchases ?? 0)),
              fmtCurrency(Number(c.totalPaid ?? 0)),
              fmtCurrency(Number(c.balance ?? 0)),
              <Badge key={`badge-${c.id}`} color={paymentBadge(c.paymentStatus as string)}>{c.paymentStatus as string}</Badge>,
              <Button key={`stmt-${c.id}`} size="sm" variant="secondary" onClick={() => setStatementId(c.id as string)}>
                <FileText className="h-4 w-4" /> Statement
              </Button>,
            ])}
          />
        </Card>
      </div>

      {statementId && <CustomerStatement customerId={statementId} onClose={() => setStatementId(null)} />}
    </div>
  );
}
