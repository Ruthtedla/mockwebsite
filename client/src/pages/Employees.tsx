import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table, Badge } from "@/components/ui";
import { RowActions } from "@/components/RowActions";
import { fmtCurrency, today } from "@/utils/format";

type Activity = {
  auditLogs: { action: string; entity_type: string; created_at: string }[];
  loginHistory: { success: boolean; created_at: string; ip_address: string }[];
};

export function Employees() {
  const [employees, setEmployees] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ fullName: "", phone: "", salary: "", email: "", position: "", hireDate: "" });
  const [activityId, setActivityId] = useState<string | null>(null);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [payId, setPayId] = useState<string | null>(null);
  const [payForm, setPayForm] = useState({ salaryPaymentStatus: "unpaid" as "paid" | "unpaid", salaryPaidDate: today(), salary: "" });
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ fullName: "", phone: "", salary: "", email: "", position: "", hireDate: "" });

  const load = () => api<Record<string, unknown>[]>("/employees").then(setEmployees);
  useEffect(() => { load(); }, []);

  const viewActivity = async (id: string) => {
    setActivityId(id);
    const data = await api<Activity>(`/employees/${id}/activity`);
    setActivity(data);
  };

  const openEdit = (e: Record<string, unknown>) => {
    setEditId(e.id as string);
    setEditForm({
      fullName: e.full_name as string,
      phone: (e.phone as string) || "",
      salary: e.salary != null ? String(e.salary) : "",
      email: (e.email as string) || "",
      position: (e.position as string) || "",
      hireDate: (e.hire_date as string) || "",
    });
  };

  const saveEdit = async () => {
    if (!editId) return;
    await api(`/employees/${editId}`, {
      method: "PATCH",
      body: JSON.stringify({
        ...editForm,
        salary: editForm.salary ? Number(editForm.salary) : undefined,
      }),
    });
    setEditId(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Remove this employee?")) return;
    await api(`/employees/${id}`, { method: "DELETE" });
    load();
  };

  const openPay = (e: Record<string, unknown>) => {
    setPayId(e.id as string);
    setPayForm({
      salary: e.salary != null ? String(e.salary) : "",
      salaryPaymentStatus: (e.salary_payment_status as "paid" | "unpaid") || "unpaid",
      salaryPaidDate: (e.salary_paid_date as string) || today(),
    });
  };

  const savePay = async () => {
    if (!payId) return;
    await api(`/employees/${payId}`, {
      method: "PATCH",
      body: JSON.stringify({
        salary: payForm.salary ? Number(payForm.salary) : 0,
        salaryPaymentStatus: payForm.salaryPaymentStatus,
        salaryPaidDate: payForm.salaryPaymentStatus === "paid" ? payForm.salaryPaidDate : null,
      }),
    });
    setPayId(null);
    load();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/employees", {
      method: "POST",
      body: JSON.stringify({
        ...form,
        salary: form.salary ? Number(form.salary) : undefined,
      }),
    });
    setForm({ fullName: "", phone: "", salary: "", email: "", position: "", hireDate: "" });
    load();
  };

  const salaryBadge = (status: string) => (status === "paid" ? "green" : "red") as "green" | "red";

  return (
    <div>
      <PageHeader title="Employees" subtitle="HR records, salaries, and activity tracking" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <form onSubmit={submit}>
            <Field label="Full Name"><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
              <Field label="Salary (ETB)"><Input type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} placeholder="Monthly" /></Field>
            </div>
            <Field label="Email"><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Position"><Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></Field>
            <Field label="Hire Date"><Input type="date" value={form.hireDate} onChange={(e) => setForm({ ...form, hireDate: e.target.value })} /></Field>
            <Button type="submit" size="lg" className="w-full">Add Employee</Button>
          </form>
        </Card>
        <Card className="lg:col-span-2">
          <Table
            headers={["Name", "Phone", "Salary", "Pay Status", "Paid On", "Position", "Actions"]}
            rows={employees.filter((e) => e.status !== "inactive").map((e) => [
              e.full_name as string,
              (e.phone as string) || "—",
              e.salary != null ? fmtCurrency(Number(e.salary)) : "—",
              <Badge key={`pay-${e.id}`} color={salaryBadge(e.salary_payment_status as string)}>{(e.salary_payment_status as string) || "unpaid"}</Badge>,
              (e.salary_paid_date as string) || "—",
              (e.position as string) || "—",
              <div key={`act-${e.id}`} className="flex flex-wrap items-center gap-1">
                <Button size="sm" variant="secondary" onClick={() => openPay(e)}>Salary</Button>
                <Button size="sm" variant="ghost" onClick={() => viewActivity(e.id as string)}>Activity</Button>
                <RowActions onEdit={() => openEdit(e)} onDelete={() => remove(e.id as string)} />
              </div>,
            ])}
          />
        </Card>
      </div>

      {editId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <h3 className="mb-4 font-bold">Edit Employee</h3>
            <Field label="Full Name"><Input value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} /></Field>
            <Field label="Phone"><Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></Field>
            <Field label="Salary (ETB)"><Input type="number" value={editForm.salary} onChange={(e) => setEditForm({ ...editForm, salary: e.target.value })} /></Field>
            <Field label="Email"><Input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /></Field>
            <Field label="Position"><Input value={editForm.position} onChange={(e) => setEditForm({ ...editForm, position: e.target.value })} /></Field>
            <Field label="Hire Date"><Input type="date" value={editForm.hireDate} onChange={(e) => setEditForm({ ...editForm, hireDate: e.target.value })} /></Field>
            <div className="mt-4 flex gap-2">
              <Button onClick={saveEdit}>Save</Button>
              <Button variant="ghost" onClick={() => setEditId(null)}>Cancel</Button>
            </div>
          </Card>
        </div>
      )}

      {payId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md">
            <h3 className="mb-4 font-bold">Update Salary &amp; Payment</h3>
            <Field label="Salary (ETB)"><Input type="number" value={payForm.salary} onChange={(e) => setPayForm({ ...payForm, salary: e.target.value })} /></Field>
            <Field label="Payment Status">
              <select className="w-full rounded-lg border px-4 py-3" value={payForm.salaryPaymentStatus} onChange={(e) => setPayForm({ ...payForm, salaryPaymentStatus: e.target.value as "paid" | "unpaid" })}>
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
              </select>
            </Field>
            {payForm.salaryPaymentStatus === "paid" && (
              <Field label="Date Paid"><Input type="date" value={payForm.salaryPaidDate} onChange={(e) => setPayForm({ ...payForm, salaryPaidDate: e.target.value })} /></Field>
            )}
            <div className="mt-4 flex gap-2">
              <Button onClick={savePay}>Save</Button>
              <Button variant="ghost" onClick={() => setPayId(null)}>Cancel</Button>
            </div>
          </Card>
        </div>
      )}

      {activityId && activity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-auto">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">Employee Activity</h3>
              <Button variant="ghost" onClick={() => { setActivityId(null); setActivity(null); }}>Close</Button>
            </div>
            <h4 className="mb-2 font-semibold">Recent Actions</h4>
            <Table
              headers={["Action", "Entity", "Date"]}
              rows={activity.auditLogs.length ? activity.auditLogs.map((a) => [a.action, a.entity_type || "—", new Date(a.created_at).toLocaleString()]) : [["—", "—", "No activity linked to user account"]]}
            />
            <h4 className="mb-2 mt-6 font-semibold">Login History</h4>
            <Table
              headers={["Date", "Success", "IP"]}
              rows={activity.loginHistory.length ? activity.loginHistory.map((l) => [new Date(l.created_at).toLocaleString(), l.success ? "Yes" : "No", l.ip_address || "—"]) : [["—", "—", "No logins"]]}
            />
          </Card>
        </div>
      )}
    </div>
  );
}
