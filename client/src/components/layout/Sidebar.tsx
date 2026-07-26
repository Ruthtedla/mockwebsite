import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import {
  LayoutDashboard, Users, Tractor, Droplets, Package, Warehouse,
  Building2, ShoppingCart, Receipt, Box, AlertTriangle, RotateCcw,
  UserCog, FileText, Moon, Sun, LogOut, KeyRound,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ChangePassword } from "@/components/ChangePassword";

const navItems = [
  { to: "/app", icon: LayoutDashboard, label: "Dashboard", module: "dashboard", ownerOnly: true },
  { to: "/app/farmers", icon: Tractor, label: "Farmers", module: "farmers" },
  { to: "/app/milk-collection", icon: Droplets, label: "Milk Collection", module: "milk-collection" },
  { to: "/app/products", icon: Package, label: "Products", module: "products" },
  { to: "/app/inventory", icon: Warehouse, label: "Inventory", module: "inventory" },
  { to: "/app/customers", icon: Building2, label: "Customers", module: "customers" },
  { to: "/app/sales", icon: ShoppingCart, label: "Sales", module: "sales" },
  { to: "/app/expenses", icon: Receipt, label: "Expenses", module: "expenses" },
  { to: "/app/packaging", icon: Box, label: "Packaging", module: "packaging", ownerOnly: true },
  { to: "/app/damaged", icon: AlertTriangle, label: "Damaged", module: "damaged" },
  { to: "/app/returned-milk", icon: RotateCcw, label: "Returned Milk", module: "returned-milk" },
  { to: "/app/employees", icon: UserCog, label: "Employees", module: "employees", ownerOnly: true },
  { to: "/app/users", icon: Users, label: "Users", module: "users", ownerOnly: true },
  { to: "/app/reports", icon: FileText, label: "Reports", module: "reports", ownerOnly: true },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout, isOwner, canAccess } = useAuth();
  const { theme, toggle } = useTheme();
  const [showPassword, setShowPassword] = useState(false);

  const visible = navItems.filter((item) => {
    if (item.ownerOnly && !isOwner) return false;
    if (item.module === "dashboard" || item.module === "reports" || item.module === "packaging" || item.module === "employees" || item.module === "users") return isOwner;
    return canAccess(item.module);
  });

  return (
    <aside className="flex h-full w-64 flex-col border-r border-stone-200 bg-stone-50 dark:border-stone-700 dark:bg-stone-900">
      <div className="border-b border-stone-200 p-4 dark:border-stone-700">
        <div className="flex items-center gap-3">
          <BrandLogo variant="sidebar" />
          <div className="min-w-0">
            <p className="truncate font-bold text-stone-900 dark:text-white">Maleda Dairy</p>
            <p className="truncate text-xs text-stone-500 dark:text-stone-400">{user?.fullName}</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {visible.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/app"}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive ? "bg-emerald-700 text-white" : "text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-stone-200 p-3 dark:border-stone-700">
        <button onClick={() => setShowPassword(true)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800">
          <KeyRound className="h-4 w-4" /> Change Password
        </button>
        <button onClick={toggle} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800">
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {theme === "dark" ? "Light Mode" : "Dark Mode"}
        </button>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800">
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
      {showPassword && <ChangePassword onClose={() => setShowPassword(false)} />}
    </aside>
  );
}
