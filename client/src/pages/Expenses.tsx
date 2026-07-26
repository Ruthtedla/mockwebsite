import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader, Card, Field, Input, Button, Table } from "@/components/ui";
import { FileUpload } from "@/components/ui/FileUpload";
import { FileLink } from "@/components/ui/FileLink";
import { RowActions } from "@/components/RowActions";
import { fmtCurrency, today } from "@/utils/format";

export function Expenses() {
  const { isOwner } = useAuth();
  const [expenses, setExpenses] = useState<Record<string, unknown>[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState({ expenseDate: today(), categoryId: "", description: "", amount: "", receiptUrl: "" });
  const [newCat, setNewCat] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ expenseDate: today(), categoryId: "", description: "", amount: "", receiptUrl: "" });

  const load = () => {
    api<Record<string, unknown>[]>("/expenses").then(setExpenses);
    api<{ id: string; name: string }[]>("/expenses/categories").then(setCategories);
  };
  useEffect(() => { load(); }, []);

  const openEdit = (e: Record<string, unknown>) => {
    setEditId(e.id as string);
    setEditForm({
      expenseDate: e.expense_date as string,
      categoryId: e.category_id as string,
      description: (e.description as string) || "",
      amount: String(e.amount),
      receiptUrl: (e.receipt_url as string) || "",
    });
  };

  const saveEdit = async () => {
    if (!editId) return;
    await api(`/expenses/${editId}`, {
      method: "PATCH",
      body: JSON.stringify({
        expenseDate: editForm.expenseDate,
        categoryId: editForm.categoryId,
        description: editForm.description,
        amount: Number(editForm.amount),
        receiptUrl: editForm.receiptUrl || undefined,
      }),
    });
    setEditId(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Remove this expense?")) return;
    await api(`/expenses/${id}`, { method: "DELETE" });
    load();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/expenses", { method: "POST", body: JSON.stringify({ ...form, amount: Number(form.amount) }) });
    setForm({ ...form, description: "", amount: "", receiptUrl: "" });
    load();
  };

  const addCategory = async () => {
    if (!newCat) return;
    await api("/expenses/categories", { method: "POST", body: JSON.stringify({ name: newCat }) });
    setNewCat("");
    load();
  };

  return (
    <div>
      <PageHeader title="Expenses" subtitle="Track all business expenses" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h3 className="mb-4 font-semibold">Add Expense</h3>
          <form onSubmit={submit}>
            <Field label="Date"><Input type="date" value={form.expenseDate} onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} required /></Field>
            <Field label="Category">
              <select className="w-full rounded-lg border px-4 py-3" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
                <option value="">Select</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Description"><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <Field label="Amount (ETB)"><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></Field>
            <Field label="Receipt (optional)"><FileUpload label="Upload receipt" onUploaded={(url) => setForm({ ...form, receiptUrl: url })} /></Field>
            <Button type="submit" size="lg" className="w-full">Save Expense</Button>
          </form>
          {isOwner && (
            <div className="mt-4 border-t pt-4">
              <Field label="New Category"><Input value={newCat} onChange={(e) => setNewCat(e.target.value)} /></Field>
              <Button onClick={addCategory} variant="secondary" className="w-full">Add Category</Button>
            </div>
          )}
        </Card>
        <Card className="lg:col-span-2">
          <Table
            headers={["Date", "Category", "Description", "Receipt", "Amount", "Actions"]}
            rows={expenses.map((e) => [
              e.expense_date as string,
              e.category_name as string,
              (e.description as string) || "—",
              <FileLink key={`r-${e.id}`} url={e.receipt_url as string} />,
              fmtCurrency(Number(e.amount)),
              <RowActions key={`act-${e.id}`} onEdit={() => openEdit(e)} onDelete={() => remove(e.id as string)} />,
            ])}
          />
        </Card>
      </div>

      {editId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <h3 className="mb-4 font-bold">Edit Expense</h3>
            <Field label="Date"><Input type="date" value={editForm.expenseDate} onChange={(e) => setEditForm({ ...editForm, expenseDate: e.target.value })} /></Field>
            <Field label="Category">
              <select className="w-full rounded-lg border px-4 py-3" value={editForm.categoryId} onChange={(e) => setEditForm({ ...editForm, categoryId: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Description"><Input value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></Field>
            <Field label="Amount"><Input type="number" value={editForm.amount} onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })} /></Field>
            <Field label="Receipt"><FileUpload label="Upload receipt" onUploaded={(url) => setEditForm({ ...editForm, receiptUrl: url })} /></Field>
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
