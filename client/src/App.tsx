import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CartProvider } from "@/contexts/CartContext";
import { Layout } from "@/components/layout/Layout";
import { PublicLayout } from "@/components/public/PublicLayout";
import { Login } from "@/pages/Login";
import { Home } from "@/pages/public/Home";
import { Shop } from "@/pages/public/Shop";
import { About } from "@/pages/public/About";
import { Contact } from "@/pages/public/Contact";
import { Dashboard } from "@/pages/Dashboard";
import { Farmers } from "@/pages/Farmers";
import { MilkCollection } from "@/pages/MilkCollection";
import { Products } from "@/pages/Products";
import { Inventory } from "@/pages/Inventory";
import { Customers } from "@/pages/Customers";
import { Sales } from "@/pages/Sales";
import { Expenses } from "@/pages/Expenses";
import { Packaging } from "@/pages/Packaging";
import { Damaged } from "@/pages/Damaged";
import { ReturnedMilk } from "@/pages/ReturnedMilk";
import { Employees } from "@/pages/Employees";
import { Users } from "@/pages/Users";
import { Reports } from "@/pages/Reports";

function OwnerRoute({ children }: { children: React.ReactNode }) {
  const { isOwner } = useAuth();
  return isOwner ? <>{children}</> : <Navigate to="/app/milk-collection" replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <CartProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
              </Route>

              <Route path="/login" element={<Login />} />

              <Route path="/app" element={<Layout />}>
                <Route index element={<OwnerRoute><Dashboard /></OwnerRoute>} />
                <Route path="farmers" element={<Farmers />} />
                <Route path="milk-collection" element={<MilkCollection />} />
                <Route path="products" element={<Products />} />
                <Route path="inventory" element={<Inventory />} />
                <Route path="customers" element={<Customers />} />
                <Route path="sales" element={<Sales />} />
                <Route path="expenses" element={<Expenses />} />
                <Route path="packaging" element={<OwnerRoute><Packaging /></OwnerRoute>} />
                <Route path="damaged" element={<Damaged />} />
                <Route path="returned-milk" element={<ReturnedMilk />} />
                <Route path="employees" element={<OwnerRoute><Employees /></OwnerRoute>} />
                <Route path="users" element={<OwnerRoute><Users /></OwnerRoute>} />
                <Route path="reports" element={<OwnerRoute><Reports /></OwnerRoute>} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </CartProvider>
    </ThemeProvider>
  );
}
