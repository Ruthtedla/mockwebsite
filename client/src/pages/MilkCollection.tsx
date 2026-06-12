import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button } from "@/components/ui";
import { today } from "@/utils/format";

export function MilkCollection() {
  const [farmers, setFarmers] = useState<{ id: string; farmer_name: string }[]>([]);
  const [form, setForm] = useState({ farmerId: "", collectionDate: today(), liters: "", pricePerLiter: "55" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { api<{ id: string; farmer_name: string }[]>("/farmers").then(setFarmers); }, []);

  const total = form.liters && form.pricePerLiter ? (Number(form.liters) * Number(form.pricePerLiter)).toFixed(2) : "0";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api("/farmers/collections", {
        method: "POST",
        body: JSON.stringify({ ...form, liters: Number(form.liters), pricePerLiter: Number(form.pricePerLiter) }),
      });
      setMsg(`Collection recorded. Total: ${total} ETB. Milk stock updated automatically.`);
      setForm({ ...form, liters: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div>
      <PageHeader title="Milk Collection" subtitle="Record daily farmer milk delivery — one entry per farmer per day" />
      <Card className="max-w-xl">
        {msg && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}
        {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <form onSubmit={submit}>
          <Field label="Date"><Input type="date" value={form.collectionDate} onChange={(e) => setForm({ ...form, collectionDate: e.target.value })} required /></Field>
          <Field label="Farmer">
            <select className="w-full rounded-lg border px-4 py-3 text-base" value={form.farmerId} onChange={(e) => setForm({ ...form, farmerId: e.target.value })} required>
              <option value="">Select farmer</option>
              {farmers.map((f) => <option key={f.id} value={f.id}>{f.farmer_name}</option>)}
            </select>
          </Field>
          <Field label="Liters Delivered"><Input type="number" step="0.1" value={form.liters} onChange={(e) => setForm({ ...form, liters: e.target.value })} required /></Field>
          <Field label="Price Per Liter (ETB)"><Input type="number" step="0.01" value={form.pricePerLiter} onChange={(e) => setForm({ ...form, pricePerLiter: e.target.value })} required /></Field>
          <div className="mb-6 rounded-lg bg-amber-50 p-4 dark:bg-amber-950">
            <p className="text-sm text-stone-500">Total Amount Owed (auto-calculated)</p>
            <p className="text-2xl font-bold text-amber-800 dark:text-amber-200">{total} ETB</p>
            <p className="mt-1 text-xs text-stone-400">Milk units added to stock: {form.liters ? (Number(form.liters) / 0.5).toFixed(0) : 0} × 500ml</p>
          </div>
          <Button type="submit" size="lg" className="w-full">Save Milk Collection</Button>
        </form>
      </Card>
    </div>
  );
}
