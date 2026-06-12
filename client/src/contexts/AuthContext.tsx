import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { api } from "@/api/client";
import type { User } from "@/types";

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isOwner: boolean;
  canAccess: (module: string) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem("maleda_user");
    return stored ? JSON.parse(stored) : null;
  });

  useEffect(() => {
    const token = localStorage.getItem("maleda_token");
    if (token && !user) {
      api<{ user: User }>("/auth/me").then((r) => {
        setUser(r.user);
        localStorage.setItem("maleda_user", JSON.stringify(r.user));
      }).catch(() => logout());
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("maleda_token", res.token);
    localStorage.setItem("maleda_user", JSON.stringify(res.user));
    setUser(res.user);
  };

  const logout = () => {
    localStorage.removeItem("maleda_token");
    localStorage.removeItem("maleda_user");
    setUser(null);
  };

  const isOwner = user?.role === "owner";
  const canAccess = (module: string) => isOwner || (user?.allowedModules?.includes(module) ?? false);

  return (
    <AuthContext.Provider value={{ user, login, logout, isOwner, canAccess }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
