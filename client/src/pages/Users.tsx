import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table, Badge } from "@/components/ui";

const MODULES = [
  { id: "farmers", label: "Farmers" },
  { id: "milk-collection", label: "Milk Collection" },
  { id: "products", label: "Products" },
  { id: "inventory", label: "Inventory" },
  { id: "customers", label: "Customers" },
  { id: "sales", label: "Sales" },
  { id: "expenses", label: "Expenses" },
  { id: "damaged", label: "Damaged" },
  { id: "returned-milk", label: "Returned Milk" },
];

export function Users() {
  const [users, setUsers] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "", role: "employee", allowedModules: MODULES.map((m) => m.id) });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editModules, setEditModules] = useState<string[]>([]);
  const [resetId, setResetId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const load = () => api<Record<string, unknown>[]>("/users").then(setUsers);
  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/users", { method: "POST", body: JSON.stringify(form) });
    setForm({ fullName: "", email: "", phone: "", password: "", role: "employee", allowedModules: MODULES.map((m) => m.id) });
    load();
  };

  const toggleStatus = async (id: string, status: string) => {
    await api(`/users/${id}/status`, { method: "PATCH", body: JSON.stringify({ status: status === "active" ? "inactive" : "active" }) });
    load();
  };

  const saveModules = async (id: string) => {
    await api(`/users/${id}/modules`, { method: "PATCH", body: JSON.stringify({ allowedModules: editModules }) });
    setEditingId(null);
    load();
  };

  const resetPassword = async () => {
    if (!resetId || !newPassword) return;
    await api(`/users/${resetId}/reset-password`, { method: "POST", body: JSON.stringify({ password: newPassword }) });
    setResetId(null);
    setNewPassword("");
    alert("Password reset successfully");
  };

  const toggleModule = (mod: string, list: string[], setter: (v: string[]) => void) => {
    setter(list.includes(mod) ? list.filter((m) => m !== mod) : [...list, mod]);
  };

  const ModuleCheckboxes = ({ selected, onChange }: { selected: string[]; onChange: (v: string[]) => void }) => (
    <div className="grid grid-cols-2 gap-2">
      {MODULES.map((m) => (
        <label key={m.id} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={selected.includes(m.id)} onChange={() => toggleModule(m.id, selected, onChange)} />
          {m.label}
        </label>
      ))}
    </div>
  );

  return (
    <div>
      <PageHeader title="User Management" subtitle="Add, deactivate, and manage employee access" />
      <Card className="mb-6 max-w-lg">
        <form onSubmit={submit}>
          <Field label="Full Name"><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
          <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Password"><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>
          <Field label="Role">
            <select className="w-full rounded-lg border px-4 py-3" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="employee">Employee</option>
              <option value="owner">Owner</option>
            </select>
          </Field>
          {form.role === "employee" && (
            <Field label="Allowed Modules"><ModuleCheckboxes selected={form.allowedModules} onChange={(v) => setForm({ ...form, allowedModules: v })} /></Field>
          )}
          <Button type="submit" size="lg" className="w-full">Add User</Button>
        </form>
      </Card>

      {resetId && (
        <Card className="mb-6 max-w-md">
          <h3 className="mb-3 font-semibold">Reset Password</h3>
          <Field label="New Password"><Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={6} /></Field>
          <div className="flex gap-2">
            <Button onClick={resetPassword}>Save</Button>
            <Button variant="ghost" onClick={() => setResetId(null)}>Cancel</Button>
          </div>
        </Card>
      )}

      <Card>
        <Table
          headers={["Name", "Email", "Role", "Status", "Actions"]}
          rows={users.map((u) => [
            u.full_name as string,
            u.email as string,
            u.role as string,
            <Badge key={`s-${u.id}`} color={u.status === "active" ? "green" : "red"}>{u.status as string}</Badge>,
            u.role !== "owner" ? (
              <div key={`a-${u.id}`} className="flex flex-wrap gap-1">
                <Button size="sm" variant="secondary" onClick={() => { setEditingId(u.id as string); setEditModules((u.allowed_modules as string[]) || []); }}>Modules</Button>
                <Button size="sm" variant="secondary" onClick={() => setResetId(u.id as string)}>Reset PW</Button>
                <Button size="sm" variant="danger" onClick={() => toggleStatus(u.id as string, u.status as string)}>{u.status === "active" ? "Deactivate" : "Activate"}</Button>
              </div>
            ) : "—",
          ])}
        />
      </Card>

      {editingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <h3 className="mb-4 font-semibold">Edit Module Access</h3>
            <ModuleCheckboxes selected={editModules} onChange={setEditModules} />
            <div className="mt-4 flex gap-2">
              <Button onClick={() => saveModules(editingId)}>Save</Button>
              <Button variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
