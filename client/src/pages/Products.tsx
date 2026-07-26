import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader, Card, Field, Input, Button, Table } from "@/components/ui";
import { RowActions } from "@/components/RowActions";
import { fmtCurrency } from "@/utils/format";

export function Products() {
  const { isOwner } = useAuth();
  const [products, setProducts] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ productName: "", sellingPrice: "", unit: "unit", isMilk: false });
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ productName: "", sellingPrice: "", unit: "unit" });

  const load = () => api<Record<string, unknown>[]>("/products").then(setProducts);
  useEffect(() => { load(); }, []);

  const openEdit = (p: Record<string, unknown>) => {
    setEditId(p.id as string);
    setEditForm({
      productName: p.product_name as string,
      sellingPrice: String(p.selling_price),
      unit: (p.unit as string) || "unit",
    });
  };

  const saveEdit = async () => {
    if (!editId) return;
    await api(`/products/${editId}`, {
      method: "PATCH",
      body: JSON.stringify({
        productName: editForm.productName,
        sellingPrice: Number(editForm.sellingPrice),
        unit: editForm.unit,
      }),
    });
    setEditId(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Remove this product?")) return;
    await api(`/products/${id}`, { method: "DELETE" });
    load();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/products", { method: "POST", body: JSON.stringify({ ...form, sellingPrice: Number(form.sellingPrice), isMilk: form.isMilk }) });
    setForm({ productName: "", sellingPrice: "", unit: "unit", isMilk: false });
    load();
  };

  return (
    <div>
      <PageHeader title="Products" subtitle="Milk, Butter, Ayib and more" />
      {isOwner && (
        <Card className="mb-6 max-w-md">
          <h3 className="mb-4 font-semibold">Add Product</h3>
          <form onSubmit={submit}>
            <Field label="Product Name"><Input value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} required /></Field>
            <Field label="Selling Price"><Input type="number" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} required /></Field>
            <Field label="Unit"><Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></Field>
            <label className="mb-4 flex items-center gap-2"><input type="checkbox" checked={form.isMilk} onChange={(e) => setForm({ ...form, isMilk: e.target.checked })} /> This is milk (500ml unit)</label>
            <Button type="submit" size="lg" className="w-full">Add Product</Button>
          </form>
        </Card>
      )}
      <Card>
        <Table
          headers={["Product", "Price", "Unit", "Stock", ...(isOwner ? ["Actions"] : [])]}
          rows={products.map((p) => [
            p.product_name as string,
            fmtCurrency(Number(p.selling_price)),
            p.unit as string,
            String(p.current_stock ?? 0),
            ...(isOwner ? [<RowActions key={`act-${p.id}`} onEdit={() => openEdit(p)} onDelete={() => remove(p.id as string)} />] : []),
          ])}
        />
      </Card>

      {editId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <h3 className="mb-4 font-bold">Edit Product</h3>
            <Field label="Product Name"><Input value={editForm.productName} onChange={(e) => setEditForm({ ...editForm, productName: e.target.value })} /></Field>
            <Field label="Selling Price"><Input type="number" value={editForm.sellingPrice} onChange={(e) => setEditForm({ ...editForm, sellingPrice: e.target.value })} /></Field>
            <Field label="Unit"><Input value={editForm.unit} onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })} /></Field>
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
