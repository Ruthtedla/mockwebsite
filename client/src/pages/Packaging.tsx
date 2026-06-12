import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table } from "@/components/ui";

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

  const load = () => api<Record<string, unknown>[]>("/packaging").then(setRecords);
  useEffect(() => { load(); }, []);

  const total = Number(form.plasticWrapCost || 0) + Number(form.yogurtCupCost || 0);
  const perUnit = form.totalMilkUnitsProduced ? (total / Number(form.totalMilkUnitsProduced)).toFixed(4) : "0";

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
        <Table headers={["Month/Year", "Plastic Wrap", "Yogurt Cups", "Milk Units", "Cost/Unit"]} rows={records.map((r) => [`${r.month}/${r.year}`, String(r.plastic_wrap_cost), String(r.yogurt_cup_cost), String(r.total_milk_units_produced), Number(r.packaging_cost_per_unit).toFixed(4)])} />
      </Card>
    </div>
  );
}
