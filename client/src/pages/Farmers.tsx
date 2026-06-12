import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table, Badge } from "@/components/ui";
import { FarmerStatement } from "@/components/FarmerStatement";
import { fmtCurrency, paymentBadge } from "@/utils/format";
import { FileText } from "lucide-react";

export function Farmers() {
  const [farmers, setFarmers] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ farmerName: "", phone: "", address: "" });
  const [payForm, setPayForm] = useState({ farmerId: "", paymentDate: new Date().toISOString().slice(0, 10), amount: "", notes: "" });
  const [msg, setMsg] = useState("");
  const [statementId, setStatementId] = useState<string | null>(null);

  const load = () => api<Record<string, unknown>[]>("/farmers").then(setFarmers);
  useEffect(() => { load(); }, []);

  const addFarmer = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/farmers", { method: "POST", body: JSON.stringify(form) });
    setForm({ farmerName: "", phone: "", address: "" });
    setMsg("Farmer added");
    load();
  };

  const addPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/farmers/payments", { method: "POST", body: JSON.stringify({ ...payForm, amount: Number(payForm.amount) }) });
    setPayForm({ ...payForm, amount: "", notes: "" });
    setMsg("Payment recorded");
    load();
  };

  return (
    <div>
      <PageHeader title="Farmers" subtitle="Manage farmers and track balances" />
      {msg && <p className="mb-4 text-sm text-emerald-600">{msg}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h3 className="mb-4 font-semibold">Add Farmer</h3>
          <form onSubmit={addFarmer}>
            <Field label="Farmer Name"><Input value={form.farmerName} onChange={(e) => setForm({ ...form, farmerName: e.target.value })} required /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
            <Button type="submit" size="lg" className="w-full">Add Farmer</Button>
          </form>
        </Card>
        <Card className="lg:col-span-2">
          <h3 className="mb-4 font-semibold">Record Farmer Payment</h3>
          <form onSubmit={addPayment} className="grid gap-4 sm:grid-cols-2">
            <Field label="Farmer">
              <select className="w-full rounded-lg border px-4 py-3" value={payForm.farmerId} onChange={(e) => setPayForm({ ...payForm, farmerId: e.target.value })} required>
                <option value="">Select farmer</option>
                {farmers.map((f) => <option key={f.id as string} value={f.id as string}>{f.farmer_name as string}</option>)}
              </select>
            </Field>
            <Field label="Date"><Input type="date" value={payForm.paymentDate} onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })} required /></Field>
            <Field label="Amount (ETB)"><Input type="number" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} required /></Field>
            <Field label="Notes"><Input value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Button type="submit" size="lg" className="w-full">Record Payment</Button></div>
          </form>
        </Card>
      </div>

      <Card className="mt-6">
        <h3 className="mb-4 font-semibold">Farmer Balances</h3>
        <Table
          headers={["Name", "Phone", "Liters", "Owed", "Paid", "Balance", "Status", ""]}
          rows={farmers.map((f) => [
            f.farmer_name as string,
            (f.phone as string) || "—",
            String(f.totalLiters ?? 0),
            fmtCurrency(Number(f.totalOwed ?? 0)),
            fmtCurrency(Number(f.totalPaid ?? 0)),
            fmtCurrency(Number(f.balance ?? 0)),
            <Badge key={`badge-${f.id as string}`} color={paymentBadge(f.paymentStatus as string)}>{f.paymentStatus as string}</Badge>,
            <Button key={`stmt-${f.id as string}`} size="sm" variant="secondary" onClick={() => setStatementId(f.id as string)}>
              <FileText className="h-4 w-4" /> Statement
            </Button>,
          ])}
        />
      </Card>

      {statementId && <FarmerStatement farmerId={statementId} onClose={() => setStatementId(null)} />}
    </div>
  );
}
