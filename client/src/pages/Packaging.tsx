import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table } from "@/components/ui";
import { RowActions } from "@/components/RowActions";

export function Packaging() {
  const now = new Date();
  const [records, setRecords] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    plasticWrapCost: "",
    yogurtCupCost: "",
    totalMilkUnitsProduced: "",
  });
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    month: 1,
    year: now.getFullYear(),
    plasticWrapCost: "",
    yogurtCupCost: "",
    totalMilkUnitsProduced: "",
  });

  const load = () => api<Record<string, unknown>[]>("/packaging").then(setRecords);
  useEffect(() => { load(); }, []);

  const total = Number(form.plasticWrapCost || 0) + Number(form.yogurtCupCost || 0);
  const perUnit = form.totalMilkUnitsProduced ? (total / Number(form.totalMilkUnitsProduced)).toFixed(4) : "0";

  const openEdit = (r: Record<string, unknown>) => {
    setEditId(r.id as string);
    setEditForm({
      month: Number(r.month),
      year: Number(r.year),
      plasticWrapCost: String(r.plastic_wrap_cost),
      yogurtCupCost: String(r.yogurt_cup_cost),
      totalMilkUnitsProduced: String(r.total_milk_units_produced),
    });
  };

  const saveEdit = async () => {
    if (!editId) return;
    await api(`/packaging/${editId}`, {
      method: "PATCH",
      body: JSON.stringify({
        month: Number(editForm.month),
        year: Number(editForm.year),
        plasticWrapCost: Number(editForm.plasticWrapCost),
        yogurtCupCost: Number(editForm.yogurtCupCost),
        totalMilkUnitsProduced: Number(editForm.totalMilkUnitsProduced),
      }),
    });
    setEditId(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Remove this packaging record?")) return;
    await api(`/packaging/${id}`, { method: "DELETE" });
    load();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/packaging", {
      method: "POST",
      body: JSON.stringify({
        month: Number(form.month),
        year: Number(form.year),
        plasticWrapCost: Number(form.plasticWrapCost),
        yogurtCupCost: Number(form.yogurtCupCost),
        totalMilkUnitsProduced: Number(form.totalMilkUnitsProduced),
      }),
    });
    load();
  };

  const editTotal = Number(editForm.plasticWrapCost || 0) + Number(editForm.yogurtCupCost || 0);
  const editPerUnit = editForm.totalMilkUnitsProduced ? (editTotal / Number(editForm.totalMilkUnitsProduced)).toFixed(4) : "0";

  return (
    <div>
      <PageHeader title="Packaging Costs" subtitle="Enter once per month — system calculates cost per milk unit" />
      <Card className="mb-6 max-w-lg">
        <form onSubmit={submit}>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Month"><Input type="number" min={1} max={12} value={form.month} onChange={(e) => setForm({ ...form, month: Number(e.target.value) })} /></Field>
            <Field label="Year"><Input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Total Plastic Wrap Cost (ETB)"><Input type="number" value={form.plasticWrapCost} onChange={(e) => setForm({ ...form, plasticWrapCost: e.target.value })} required /></Field>
          <Field label="Total Yogurt Cup Cost (ETB)"><Input type="number" value={form.yogurtCupCost} onChange={(e) => setForm({ ...form, yogurtCupCost: e.target.value })} /></Field>
          <Field label="Total Milk Units Produced"><Input type="number" value={form.totalMilkUnitsProduced} onChange={(e) => setForm({ ...form, totalMilkUnitsProduced: e.target.value })} required /></Field>
          <div className="mb-4 rounded-lg bg-emerald-50 p-4 dark:bg-emerald-950">
            <p className="text-sm text-stone-500">Packaging Cost Per Milk Unit (auto)</p>
            <p className="text-xl font-bold text-emerald-700">{perUnit} ETB</p>
          </div>
          <Button type="submit" size="lg" className="w-full">Save Monthly Packaging</Button>
        </form>
      </Card>
      <Card>
        <Table
          headers={["Month/Year", "Plastic Wrap", "Yogurt Cups", "Milk Units", "Cost/Unit", "Actions"]}
          rows={records.map((r) => [
            `${r.month}/${r.year}`,
            String(r.plastic_wrap_cost),
            String(r.yogurt_cup_cost),
            String(r.total_milk_units_produced),
            Number(r.packaging_cost_per_unit).toFixed(4),
            <RowActions key={`act-${r.id}`} onEdit={() => openEdit(r)} onDelete={() => remove(r.id as string)} />,
          ])}
        />
      </Card>

      {editId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <h3 className="mb-4 font-bold">Edit Packaging Record</h3>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Month"><Input type="number" min={1} max={12} value={editForm.month} onChange={(e) => setEditForm({ ...editForm, month: Number(e.target.value) })} /></Field>
              <Field label="Year"><Input type="number" value={editForm.year} onChange={(e) => setEditForm({ ...editForm, year: Number(e.target.value) })} /></Field>
            </div>
            <Field label="Plastic Wrap Cost"><Input type="number" value={editForm.plasticWrapCost} onChange={(e) => setEditForm({ ...editForm, plasticWrapCost: e.target.value })} /></Field>
            <Field label="Yogurt Cup Cost"><Input type="number" value={editForm.yogurtCupCost} onChange={(e) => setEditForm({ ...editForm, yogurtCupCost: e.target.value })} /></Field>
            <Field label="Milk Units"><Input type="number" value={editForm.totalMilkUnitsProduced} onChange={(e) => setEditForm({ ...editForm, totalMilkUnitsProduced: e.target.value })} /></Field>
            <p className="mb-4 text-sm text-stone-500">Cost per unit: {editPerUnit} ETB</p>
            <div className="flex gap-2">
              <Button onClick={saveEdit}>Save</Button>
              <Button variant="ghost" onClick={() => setEditId(null)}>Cancel</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
