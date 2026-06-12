import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { PageHeader, Card, Field, Input, Button, Table, Badge } from "@/components/ui";
import { fmtCurrency, today, paymentBadge } from "@/utils/format";

export function Sales() {
  const [sales, setSales] = useState<Record<string, unknown>[]>([]);
  const [customers, setCustomers] = useState<{ id: string; customer_name: string }[]>([]);
  const [products, setProducts] = useState<{ id: string; product_name: string; selling_price: string }[]>([]);
  const [form, setForm] = useState({
    orderNumber: `ORD-${Date.now().toString(36).toUpperCase()}`,
    saleDate: today(),
    customerId: "",
    productId: "",
    quantity: "",
    sellingPrice: "",
    amountPaid: "0",
  });
  const [payForm, setPayForm] = useState({ customerId: "", saleId: "", paymentDate: today(), amount: "" });
  const [error, setError] = useState("");

  const load = () => api<Record<string, unknown>[]>("/sales").then(setSales);
  useEffect(() => {
    load();
    api<{ id: string; customer_name: string }[]>("/customers").then(setCustomers);
    api<{ id: string; product_name: string; selling_price: string }[]>("/products").then(setProducts);
  }, []);

  const lineTotal = form.quantity && form.sellingPrice ? (Number(form.quantity) * Number(form.sellingPrice)).toFixed(2) : "0";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api("/sales", {
        method: "POST",
        body: JSON.stringify({
          orderNumber: form.orderNumber,
          saleDate: form.saleDate,
          customerId: form.customerId,
          amountPaid: Number(form.amountPaid),
          items: [{ productId: form.productId, quantity: Number(form.quantity), sellingPrice: Number(form.sellingPrice) }],
        }),
      });
      setForm({ ...form, orderNumber: `ORD-${Date.now().toString(36).toUpperCase()}`, quantity: "", amountPaid: "0" });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sale failed");
    }
  };

  const addPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/sales/payments", { method: "POST", body: JSON.stringify({ ...payForm, amount: Number(payForm.amount) }) });
    setPayForm({ ...payForm, amount: "" });
    load();
  };

  return (
    <div>
      <PageHeader title="Sales" subtitle="Record sales — stock reduces automatically" />
      {error && <p className="mb-4 text-red-600">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 font-semibold">New Sale</h3>
          <form onSubmit={submit}>
            <Field label="Order Number"><Input value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })} required /></Field>
            <Field label="Date"><Input type="date" value={form.saleDate} onChange={(e) => setForm({ ...form, saleDate: e.target.value })} required /></Field>
            <Field label="Customer">
              <select className="w-full rounded-lg border px-4 py-3" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} required>
                <option value="">Select customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.customer_name}</option>)}
              </select>
            </Field>
            <Field label="Product">
              <select className="w-full rounded-lg border px-4 py-3" value={form.productId} onChange={(e) => {
                const p = products.find((x) => x.id === e.target.value);
                setForm({ ...form, productId: e.target.value, sellingPrice: p?.selling_price ?? "" });
              }} required>
                <option value="">Select product</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.product_name}</option>)}
              </select>
            </Field>
            <Field label="Quantity"><Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required /></Field>
            <Field label="Selling Price"><Input type="number" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} required /></Field>
            <div className="mb-4 rounded-lg bg-emerald-50 p-3"><p className="text-sm">Total: <strong>{lineTotal} ETB</strong></p></div>
            <Field label="Amount Paid Now"><Input type="number" value={form.amountPaid} onChange={(e) => setForm({ ...form, amountPaid: e.target.value })} /></Field>
            <Button type="submit" size="lg" className="w-full">Save Sale</Button>
          </form>
        </Card>
        <Card>
          <h3 className="mb-4 font-semibold">Record Customer Payment</h3>
          <form onSubmit={addPayment}>
            <Field label="Customer">
              <select className="w-full rounded-lg border px-4 py-3" value={payForm.customerId} onChange={(e) => setPayForm({ ...payForm, customerId: e.target.value })} required>
                <option value="">Select</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.customer_name}</option>)}
              </select>
            </Field>
            <Field label="Amount"><Input type="number" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} required /></Field>
            <Field label="Date"><Input type="date" value={payForm.paymentDate} onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })} /></Field>
            <Button type="submit" size="lg" className="w-full">Record Payment</Button>
          </form>
        </Card>
      </div>

      <Card className="mt-6">
        <Table
          headers={["Order", "Customer", "Date", "Total", "Paid", "Status"]}
          rows={sales.map((s) => [
            <span key={`o-${s.id}`} className="flex items-center gap-2">{s.order_number as string}{(s.order_number as string).startsWith("WEB-") && <Badge color="blue">Online</Badge>}</span>,
            s.customer_name as string,
            s.sale_date as string,
            fmtCurrency(Number(s.total_amount)),
            fmtCurrency(Number(s.amount_paid)),
            <Badge key={s.id as string} color={paymentBadge(s.payment_status as string)}>{s.payment_status as string}</Badge>,
          ])}
        />
      </Card>
    </div>
  );
}
