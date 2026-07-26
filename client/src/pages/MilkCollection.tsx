import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table } from "@/components/ui";
import { RowActions } from "@/components/RowActions";
import { fmtCurrency, today } from "@/utils/format";

export function MilkCollection() {
  const [farmers, setFarmers] = useState<{ id: string; farmer_name: string }[]>([]);
  const [collections, setCollections] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ farmerId: "", collectionDate: today(), liters: "", pricePerLiter: "55" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ collectionDate: today(), liters: "", pricePerLiter: "" });

  const loadCollections = () => api<Record<string, unknown>[]>("/milk-collections").then(setCollections);
  useEffect(() => {
    api<{ id: string; farmer_name: string }[]>("/farmers").then(setFarmers);
    loadCollections();
  }, []);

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
      loadCollections();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  };

  const openEdit = (c: Record<string, unknown>) => {
    setEditId(c.id as string);
    setEditForm({
      collectionDate: c.collection_date as string,
      liters: String(c.liters),
      pricePerLiter: String(c.price_per_liter),
    });
  };

  const saveEdit = async () => {
    if (!editId) return;
    try {
      await api(`/milk-collections/${editId}`, {
        method: "PATCH",
        body: JSON.stringify({
          collectionDate: editForm.collectionDate,
          liters: Number(editForm.liters),
          pricePerLiter: Number(editForm.pricePerLiter),
        }),
      });
      setEditId(null);
      setMsg("Collection updated");
      loadCollections();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Remove this milk collection? Stock will be adjusted.")) return;
    try {
      await api(`/milk-collections/${id}`, { method: "DELETE" });
      setMsg("Collection removed");
      loadCollections();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  return (
    <div>
      <PageHeader title="Milk Collection" subtitle="Record daily farmer milk delivery — one entry per farmer per day" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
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
        <Card>
          <h3 className="mb-4 font-semibold">Recent Collections</h3>
          <Table
            headers={["Date", "Farmer", "Liters", "Price/L", "Total", "Actions"]}
            rows={collections.map((c) => [
              c.collection_date as string,
              c.farmer_name as string,
              String(c.liters),
              fmtCurrency(Number(c.price_per_liter)),
              fmtCurrency(Number(c.total_amount)),
              <RowActions key={`act-${c.id}`} onEdit={() => openEdit(c)} onDelete={() => remove(c.id as string)} />,
            ])}
          />
        </Card>
      </div>

      {editId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <h3 className="mb-4 font-bold">Edit Milk Collection</h3>
            <Field label="Date"><Input type="date" value={editForm.collectionDate} onChange={(e) => setEditForm({ ...editForm, collectionDate: e.target.value })} /></Field>
            <Field label="Liters"><Input type="number" step="0.1" value={editForm.liters} onChange={(e) => setEditForm({ ...editForm, liters: e.target.value })} /></Field>
            <Field label="Price Per Liter"><Input type="number" step="0.01" value={editForm.pricePerLiter} onChange={(e) => setEditForm({ ...editForm, pricePerLiter: e.target.value })} /></Field>
            <div className="mt-4 flex gap-2">
              <Button onClick={saveEdit}>Save</Button>
              <Button variant="ghost" onClick={() => setEditId(null)}>Cancel</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
