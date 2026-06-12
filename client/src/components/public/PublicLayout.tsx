import { Link, Outlet, useLocation } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { useCart } from "@/contexts/CartContext";
import { ShoppingCart, Menu, X } from "lucide-react";
import { useState } from "react";

const links = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Order Milk" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function PublicLayout() {
  const { count } = useCart();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo variant="sidebar" className="h-11 w-11" />
            <div>
              <p className="font-bold text-emerald-800">Maleda Dairy</p>
              <p className="text-xs text-stone-500">Natural &amp; Farm Fresh Milk</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={`text-sm font-medium ${location.pathname === l.to ? "text-emerald-700" : "text-stone-600 hover:text-emerald-700"}`}
              >
                {l.label}
              </Link>
            ))}
            <Link to="/shop" className="relative rounded-full bg-emerald-700 p-2 text-white hover:bg-emerald-800">
              <ShoppingCart className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-xs font-bold">
                  {count}
                </span>
              )}
            </Link>
            <Link to="/login" className="rounded-lg border border-emerald-700 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50">
              Staff Login
            </Link>
          </nav>

          <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-stone-200 bg-white px-4 py-3 md:hidden">
            {links.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setMenuOpen(false)} className="block py-2 text-stone-700">{l.label}</Link>
            ))}
            <Link to="/shop" onClick={() => setMenuOpen(false)} className="block py-2 text-stone-700">Cart ({count})</Link>
            <Link to="/login" onClick={() => setMenuOpen(false)} className="block py-2 font-medium text-emerald-700">Staff Login</Link>
          </div>
        )}
      </header>

      <Outlet />

      <footer className="mt-16 border-t border-stone-200 bg-emerald-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
          <div>
            <p className="text-lg font-bold">Maleda Dairy</p>
            <p className="mt-2 text-sm text-emerald-100">Enjoy Every Last Drop</p>
            <p className="text-sm text-emerald-200">እስከ መጨረሻው ጠብታ ይለድዱ</p>
          </div>
          <div>
            <p className="font-semibold">Contact</p>
            <p className="mt-2 text-sm text-emerald-100">maledamilk@gmail.com</p>
            <p className="text-sm text-emerald-100">+251 921 261 683</p>
            <p className="text-sm text-emerald-100">+251 911 529 767</p>
          </div>
          <div>
            <p className="font-semibold">Quick Links</p>
            <div className="mt-2 flex flex-col gap-1 text-sm text-emerald-100">
              <Link to="/shop" className="hover:text-white">Order Online</Link>
              <Link to="/about" className="hover:text-white">About Us</Link>
              <Link to="/login" className="hover:text-white">Staff Portal</Link>
            </div>
          </div>
        </div>
        <p className="border-t border-emerald-800 py-4 text-center text-xs text-emerald-300">© {new Date().getFullYear()} Maleda Dairy. All rights reserved.</p>
      </footer>
    </div>
  );
}
