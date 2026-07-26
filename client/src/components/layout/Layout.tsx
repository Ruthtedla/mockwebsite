import { useState } from "react";
import { Outlet, Navigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { Menu, X, ExternalLink } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "./Sidebar";
import { NotificationBell } from "@/components/NotificationBell";

export function Layout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen bg-stone-100 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <button onClick={() => setOpen(true)} className="fixed left-4 top-4 z-40 rounded-lg border border-stone-200 bg-white p-2 text-stone-700 shadow md:hidden dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200" aria-label="Menu">
        <Menu className="h-5 w-5" />
      </button>
      {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}
      <div className={`fixed inset-y-0 left-0 z-50 transition-transform md:static md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="relative h-full">
          <button onClick={() => setOpen(false)} className="absolute right-2 top-2 z-10 rounded p-1 text-stone-700 dark:text-stone-200 md:hidden"><X className="h-5 w-5" /></button>
          <Sidebar onNavigate={() => setOpen(false)} />
        </div>
      </div>
      <main className="flex-1 overflow-auto p-6 pt-16 md:p-8 md:pt-8">
        <div className="mb-4 flex items-center justify-between md:mb-6">
          <Link to="/" className="flex items-center gap-1 text-sm text-stone-500 hover:text-emerald-700 dark:text-stone-400 dark:hover:text-emerald-400">
            <ExternalLink className="h-4 w-4" /> Public Website
          </Link>
          <NotificationBell />
        </div>
        <Outlet />
      </main>
    </div>
  );
}
