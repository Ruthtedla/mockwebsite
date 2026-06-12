import { useEffect, useState } from "react";
import { publicApi } from "@/api/public";
import { useCart } from "@/contexts/CartContext";
import { Button, Card, Field, Input } from "@/components/ui";
import { fmtCurrency } from "@/utils/format";
import { Minus, Plus, ShoppingCart, CheckCircle } from "lucide-react";

type Product = { id: string; product_name: string; selling_price: string; unit: string; current_stock: string };

export function Shop() {
  const [products, setProducts] = useState<Product[]>([]);
  const { items, addItem, updateQty, removeItem, clearCart, total, count } = useCart();
  const [form, setForm] = useState({ customerName: "", phone: "", address: "", notes: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    publicApi<Product[]>("/products").then(setProducts).catch(() => setError("Could not load products"));
  }, []);

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!items.length) return setError("Your cart is empty");
    setLoading(true);
    setError("");
    try {
      const res = await publicApi<{ orderNumber: string; message: string }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });
      setSuccess(`${res.message} Order #${res.orderNumber}`);
      clearCart();
      setForm({ customerName: "", phone: "", address: "", notes: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-emerald-900">Order Fresh Products</h1>
      <p className="mt-2 text-stone-600">Select items, fill in your details, and we&apos;ll confirm your delivery.</p>

      {success && (
        <div className="mt-6 flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-800">
          <CheckCircle className="h-6 w-6 shrink-0" />
          <p>{success}</p>
        </div>
      )}
      {error && <p className="mt-4 text-red-600">{error}</p>}

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            {products.map((p) => {
              const inCart = items.find((i) => i.productId === p.id);
              return (
                <Card key={p.id}>
                  <div className="flex h-24 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-50 to-amber-50 text-4xl">
                    {p.product_name.includes("Mango") ? "🥭" : p.product_name.includes("Strawberry") ? "🍓" : p.product_name.includes("Blueberry") ? "🫐" : "🥛"}
                  </div>
                  <h3 className="mt-3 font-semibold">{p.product_name}</h3>
                  <p className="text-lg font-bold text-emerald-700">{fmtCurrency(Number(p.selling_price))} <span className="text-sm font-normal text-stone-500">/ {p.unit}</span></p>
                  <p className="text-xs text-stone-500">{Number(p.current_stock)} in stock</p>
                  {inCart ? (
                    <div className="mt-3 flex items-center gap-3">
                      <button onClick={() => updateQty(p.id, inCart.quantity - 1)} className="rounded-lg border p-2"><Minus className="h-4 w-4" /></button>
                      <span className="font-semibold">{inCart.quantity}</span>
                      <button onClick={() => updateQty(p.id, Math.min(inCart.quantity + 1, Number(p.current_stock)))} className="rounded-lg border p-2"><Plus className="h-4 w-4" /></button>
                      <button onClick={() => removeItem(p.id)} className="ml-auto text-sm text-red-600">Remove</button>
                    </div>
                  ) : (
                    <Button className="mt-3 w-full" onClick={() => addItem({ productId: p.id, productName: p.product_name, price: Number(p.selling_price), unit: p.unit })}>
                      Add to Cart
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
          {products.length === 0 && !error && <p className="text-stone-400">Loading products...</p>}
        </div>

        <Card className="h-fit lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 text-lg font-bold"><ShoppingCart className="h-5 w-5" /> Cart ({count})</h2>
          {items.length === 0 ? (
            <p className="mt-4 text-sm text-stone-400">Your cart is empty</p>
          ) : (
            <>
              <ul className="mt-4 space-y-2 border-b border-stone-200 pb-4">
                {items.map((i) => (
                  <li key={i.productId} className="flex justify-between text-sm">
                    <span>{i.productName} × {i.quantity}</span>
                    <span className="font-medium">{fmtCurrency(i.price * i.quantity)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex justify-between font-bold">
                <span>Total</span>
                <span className="text-emerald-700">{fmtCurrency(total)}</span>
              </p>

              <form onSubmit={placeOrder} className="mt-6 space-y-3">
                <Field label="Your Name"><Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required /></Field>
                <Field label="Phone"><Input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+251..." required /></Field>
                <Field label="Delivery Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
                <Field label="Notes"><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional" /></Field>
                <Button type="submit" size="lg" className="w-full" disabled={loading}>{loading ? "Placing order..." : "Place Order"}</Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
