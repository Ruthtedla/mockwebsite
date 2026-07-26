import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table, Badge } from "@/components/ui";
import { CustomerStatement } from "@/components/CustomerStatement";
import { RowActions } from "@/components/RowActions";
import { fmtCurrency, paymentBadge } from "@/utils/format";
import { FileText } from "lucide-react";

export function Customers() {
  const [customers, setCustomers] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ customerName: "", phone: "", address: "", customerType: "shop" });
  const [statementId, setStatementId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ customerName: "", phone: "", address: "", customerType: "shop" });

  const load = () => api<Record<string, unknown>[]>("/customers").then(setCustomers);
  useEffect(() => { load(); }, []);

  const openEdit = (c: Record<string, unknown>) => {
    setEditId(c.id as string);
    setEditForm({
      customerName: c.customer_name as string,
      phone: (c.phone as string) || "",
      address: (c.address as string) || "",
      customerType: (c.customer_type as string) || "shop",
    });
  };

  const saveEdit = async () => {
    if (!editId) return;
    await api(`/customers/${editId}`, { method: "PATCH", body: JSON.stringify(editForm) });
    setEditId(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Remove this customer?")) return;
    await api(`/customers/${id}`, { method: "DELETE" });
    load();
  };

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
            headers={["Name", "Type", "Purchases", "Paid", "Balance", "Status", "Actions"]}
            rows={customers.map((c) => [
              c.customer_name as string,
              c.customer_type as string,
              fmtCurrency(Number(c.totalPurchases ?? 0)),
              fmtCurrency(Number(c.totalPaid ?? 0)),
              fmtCurrency(Number(c.balance ?? 0)),
              <Badge key={`badge-${c.id}`} color={paymentBadge(c.paymentStatus as string)}>{c.paymentStatus as string}</Badge>,
              <div key={`act-${c.id}`} className="flex flex-wrap items-center gap-1">
                <Button size="sm" variant="secondary" onClick={() => setStatementId(c.id as string)}>
                  <FileText className="h-4 w-4" /> Statement
                </Button>
                <RowActions onEdit={() => openEdit(c)} onDelete={() => remove(c.id as string)} />
              </div>,
            ])}
          />
        </Card>
      </div>

      {editId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <h3 className="mb-4 font-bold">Edit Customer</h3>
            <Field label="Name"><Input value={editForm.customerName} onChange={(e) => setEditForm({ ...editForm, customerName: e.target.value })} /></Field>
            <Field label="Phone"><Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></Field>
            <Field label="Address"><Input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} /></Field>
            <Field label="Type">
              <select className="w-full rounded-lg border px-4 py-3" value={editForm.customerType} onChange={(e) => setEditForm({ ...editForm, customerType: e.target.value })}>
                <option value="shop">Shop</option>
                <option value="distributor">Distributor</option>
              </select>
            </Field>
            <div className="mt-4 flex gap-2">
              <Button onClick={saveEdit}>Save</Button>
              <Button variant="ghost" onClick={() => setEditId(null)}>Cancel</Button>
            </div>
          </Card>
        </div>
      )}

      {statementId && <CustomerStatement customerId={statementId} onClose={() => setStatementId(null)} />}
    </div>
  );
}
