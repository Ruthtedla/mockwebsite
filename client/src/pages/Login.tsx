import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button, Input, Field, Card } from "@/components/ui";
import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";

export function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("owner@maleda.et");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={user.role === "owner" ? "/app" : "/app/milk-collection"} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-stone-100 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <div className="relative hidden w-1/2 lg:block">
        <BrandLogo variant="hero" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        <div className="absolute bottom-8 left-8 right-8 text-white">
          <p className="text-2xl font-bold tracking-wide">Enjoy Every Last Drop</p>
          <p className="mt-1 text-sm text-white/80">Natural &amp; Farm Fresh Milk · Management System</p>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-6 overflow-hidden rounded-xl lg:hidden">
            <BrandLogo variant="hero" className="h-40" />
          </div>

          <Card>
            <div className="mb-6 flex items-center gap-3">
              <BrandLogo variant="sidebar" className="h-14 w-14" />
              <div>
                <h1 className="text-xl font-bold text-emerald-800 dark:text-emerald-400">Maleda Dairy</h1>
                <p className="text-sm text-stone-500 dark:text-stone-400">Management System</p>
              </div>
            </div>
            {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
            <form onSubmit={handleSubmit}>
              <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
              <Field label="Password"><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></Field>
              <Button type="submit" size="lg" className="mt-2 w-full" disabled={loading}>{loading ? "Signing in..." : "Sign In"}</Button>
            </form>
            <p className="mt-4 text-center text-xs text-stone-400 dark:text-stone-500">Demo: owner@maleda.et / password123</p>
            <p className="mt-2 text-center text-sm"><Link to="/" className="text-emerald-600 hover:underline dark:text-emerald-400">← Back to website</Link></p>
          </Card>
        </div>
      </div>
    </div>
  );
}
