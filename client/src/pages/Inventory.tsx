import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Button, Table, Alert } from "@/components/ui";

export function Inventory() {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ productId: "", action: "add" as "add" | "remove", quantity: "" });
  const [error, setError] = useState("");

  const load = () => api<Record<string, unknown>[]>("/inventory").then(setItems);
  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api("/inventory/adjust", { method: "POST", body: JSON.stringify({ ...form, quantity: Number(form.quantity) }) });
      setForm({ ...form, quantity: "" });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  };

  const lowStock = items.filter((i) => Number(i.current_stock) <= Number(i.low_stock_threshold));

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Current stock levels" />
      {lowStock.length > 0 && <Alert type="warning">Low stock: {lowStock.map((i) => i.product_name as string).join(", ")}</Alert>}
      {error && <Alert type="warning">{error}</Alert>}

      <Card className="mb-6 max-w-md">
        <h3 className="mb-4 font-semibold">Adjust Stock</h3>
        <form onSubmit={submit}>
          <Field label="Product">
            <select className="w-full rounded-lg border px-4 py-3" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required>
              <option value="">Select product</option>
              {items.map((i) => <option key={i.product_id as string} value={i.product_id as string}>{i.product_name as string}</option>)}
            </select>
          </Field>
          <Field label="Action">
            <select className="w-full rounded-lg border px-4 py-3" value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value as "add" | "remove" })}>
              <option value="add">Add Stock</option>
              <option value="remove">Remove Stock</option>
            </select>
          </Field>
          <Field label="Quantity"><input className="w-full rounded-lg border px-4 py-3" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required /></Field>
          <Button type="submit" size="lg" className="w-full">{form.action === "add" ? "Add Stock" : "Remove Stock"}</Button>
        </form>
      </Card>

      <Card>
        <Table headers={["Product", "Current Stock", "Unit", "Low Alert At"]} rows={items.map((i) => [i.product_name as string, String(i.current_stock), i.unit as string, String(i.low_stock_threshold)])} />
      </Card>
    </div>
  );
}
