import { useState } from "react";
import { api } from "@/api/client";
import { Button, Card, Field, Input } from "@/components/ui";
import { KeyRound, X } from "lucide-react";

export function ChangePassword({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.newPassword !== form.confirm) {
      setError("New passwords do not match");
      return;
    }
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      });
      setMsg("Password updated successfully");
      setTimeout(onClose, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card className="w-full max-w-md">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-bold"><KeyRound className="h-5 w-5" /> Change Password</h3>
          <button onClick={onClose}><X className="h-5 w-5" /></button>
        </div>
        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
        {msg && <p className="mb-3 text-sm text-emerald-600">{msg}</p>}
        <form onSubmit={submit}>
          <Field label="Current Password"><Input type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required /></Field>
          <Field label="New Password"><Input type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required minLength={6} /></Field>
          <Field label="Confirm New Password"><Input type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required /></Field>
          <Button type="submit" className="w-full">Update Password</Button>
        </form>
      </Card>
    </div>
  );
}
