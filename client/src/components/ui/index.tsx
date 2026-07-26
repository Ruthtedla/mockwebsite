import { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-stone-200 bg-white p-6 text-stone-900 shadow-sm dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 ${className}`}>
      {children}
    </div>
  );
}

export function Button({ children, variant = "primary", size = "md", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost"; size?: "sm" | "md" | "lg" }) {
  const variants = {
    primary: "bg-emerald-700 text-white hover:bg-emerald-800",
    secondary: "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-900/60 dark:text-amber-100 dark:hover:bg-amber-900",
    danger: "bg-red-600 text-white hover:bg-red-700",
    ghost: "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800",
  };
  const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-5 py-2.5 text-base", lg: "px-8 py-4 text-lg font-semibold" };
  return (
    <button className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className="w-full rounded-lg border border-stone-300 bg-white px-4 py-3 text-base text-stone-900 placeholder:text-stone-400 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-500"
      {...props}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className="w-full rounded-lg border border-stone-300 bg-white px-4 py-3 text-base text-stone-900 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100"
      {...props}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <label className="mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300">{children}</label>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="mb-4"><Label>{label}</Label>{children}</div>;
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-bold text-stone-900 dark:text-white">{title}</h1>
      {subtitle && <p className="mt-1 text-stone-500 dark:text-stone-400">{subtitle}</p>}
    </div>
  );
}

export function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <Card>
      <p className="text-sm text-stone-500 dark:text-stone-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent || "text-stone-900 dark:text-white"}`}>{value}</p>
    </Card>
  );
}

export function Badge({ children, color = "gray" }: { children: ReactNode; color?: "green" | "yellow" | "red" | "blue" | "gray" }) {
  const colors = {
    green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
    yellow: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200",
    red: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200",
    blue: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
    gray: "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200",
  };
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${colors[color]}`}>{children}</span>;
}

export function Table({ headers, rows }: { headers: string[]; rows: (string | ReactNode)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-stone-800 dark:text-stone-200">
        <thead>
          <tr className="border-b border-stone-200 dark:border-stone-700">
            {headers.map((h) => <th key={h} className="px-4 py-3 text-left font-semibold text-stone-500 dark:text-stone-400">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-stone-100 dark:border-stone-800">
              {row.map((cell, j) => <td key={j} className="px-4 py-3">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Alert({ children, type = "info" }: { children: ReactNode; type?: "info" | "warning" | "success" }) {
  const styles = {
    info: "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-200 dark:border-sky-800",
    warning: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800",
    success: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800",
  };
  return <div className={`mb-4 rounded-lg border px-4 py-3 text-sm ${styles[type]}`}>{children}</div>;
}
