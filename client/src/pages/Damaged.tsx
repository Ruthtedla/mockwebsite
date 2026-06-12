import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table } from "@/components/ui";
import { FileUpload } from "@/components/ui/FileUpload";
import { FileLink } from "@/components/ui/FileLink";
import { fmtCurrency, today } from "@/utils/format";

export function Damaged() {
  const [records, setRecords] = useState<Record<string, unknown>[]>([]);
  const [products, setProducts] = useState<{ id: string; product_name: string }[]>([]);
  const [form, setForm] = useState({ productId: "", quantity: "", damageDate: today(), reason: "", photoUrl: "" });
  const [error, setError] = useState("");

  const load = () => api<Record<string, unknown>[]>("/damaged").then(setRecords);
  useEffect(() => {
    load();
    api<{ id: string; product_name: string }[]>("/products").then(setProducts);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api("/damaged", { method: "POST", body: JSON.stringify({ ...form, quantity: Number(form.quantity) }) });
      setForm({ ...form, quantity: "", reason: "", photoUrl: "" });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  };

  const totalLoss = records.reduce((s, r) => s + Number(r.loss_value ?? 0), 0);

  return (
    <div>
      <PageHeader title="Damaged Products" subtitle="Track product damage and automatic loss value" />
      <p className="mb-4 text-lg font-semibold text-red-600">Total Loss Value: {fmtCurrency(totalLoss)}</p>
      {error && <p className="mb-4 text-red-600">{error}</p>}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <form onSubmit={submit}>
            <Field label="Product">
              <select className="w-full rounded-lg border px-4 py-3" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required>
                <option value="">Select</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.product_name}</option>)}
              </select>
            </Field>
            <Field label="Quantity"><Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required /></Field>
            <Field label="Date"><Input type="date" value={form.damageDate} onChange={(e) => setForm({ ...form, damageDate: e.target.value })} /></Field>
            <Field label="Reason"><Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
            <Field label="Photo (optional)"><FileUpload label="Upload damage photo" onUploaded={(url) => setForm({ ...form, photoUrl: url })} /></Field>
            <Button type="submit" size="lg" className="w-full">Record Damage</Button>
          </form>
        </Card>
        <Card className="lg:col-span-2">
          <Table headers={["Product", "Qty", "Date", "Reason", "Photo", "Loss"]} rows={records.map((r) => [r.product_name as string, String(r.quantity), r.damage_date as string, (r.reason as string) || "—", <FileLink key={`p-${r.id}`} url={r.photo_url as string} />, fmtCurrency(Number(r.loss_value))])} />
        </Card>
      </div>
    </div>
  );
}
