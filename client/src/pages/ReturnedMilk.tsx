import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table } from "@/components/ui";
import { FileUpload } from "@/components/ui/FileUpload";
import { FileLink } from "@/components/ui/FileLink";
import { today } from "@/utils/format";

export function ReturnedMilk() {
  const [records, setRecords] = useState<Record<string, unknown>[]>([]);
  const [customers, setCustomers] = useState<{ id: string; customer_name: string }[]>([]);
  const [form, setForm] = useState({ customerId: "", customerName: "", returnDate: today(), litersReturned: "", reason: "", notes: "", photoUrl: "" });

  const load = () => api<Record<string, unknown>[]>("/returned-milk").then(setRecords);
  useEffect(() => {
    load();
    api<{ id: string; customer_name: string }[]>("/customers").then(setCustomers);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/returned-milk", { method: "POST", body: JSON.stringify({ ...form, litersReturned: Number(form.litersReturned) }) });
    setForm({ ...form, litersReturned: "", reason: "", notes: "", photoUrl: "" });
    load();
  };

  const totalLiters = records.reduce((s, r) => s + Number(r.liters_returned ?? 0), 0);

  return (
    <div>
      <PageHeader title="Returned Milk" subtitle="Track milk returned during fasting seasons" />
      <p className="mb-4 font-semibold text-amber-700">Total Returned: {totalLiters.toFixed(1)} L</p>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <form onSubmit={submit}>
            <Field label="Customer">
              <select className="w-full rounded-lg border px-4 py-3" value={form.customerId} onChange={(e) => {
                const c = customers.find((x) => x.id === e.target.value);
                setForm({ ...form, customerId: e.target.value, customerName: c?.customer_name ?? "" });
              }}>
                <option value="">Select or type below</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.customer_name}</option>)}
              </select>
            </Field>
            <Field label="Customer Name"><Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required /></Field>
            <Field label="Date"><Input type="date" value={form.returnDate} onChange={(e) => setForm({ ...form, returnDate: e.target.value })} /></Field>
            <Field label="Liters Returned"><Input type="number" step="0.1" value={form.litersReturned} onChange={(e) => setForm({ ...form, litersReturned: e.target.value })} required /></Field>
            <Field label="Reason"><Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
            <Field label="Notes"><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            <Field label="Photo (optional)"><FileUpload label="Upload return photo" onUploaded={(url) => setForm({ ...form, photoUrl: url })} /></Field>
            <Button type="submit" size="lg" className="w-full">Save Return</Button>
          </form>
        </Card>
        <Card className="lg:col-span-2">
          <Table headers={["Date", "Customer", "Liters", "Reason", "Photo"]} rows={records.map((r) => [r.return_date as string, r.customer_name as string, String(r.liters_returned), (r.reason as string) || "—", <FileLink key={`p-${r.id}`} url={r.photo_url as string} />])} />
        </Card>
      </div>
    </div>
  );
}
