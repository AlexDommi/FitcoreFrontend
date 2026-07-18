"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { SessionUser } from "@/lib/types";

type AuthContextValue = {
  user: SessionUser | null;
  loading: boolean;
  tienePermiso: (codigo: string) => boolean;
  logout: () => Promise<void>;
  setUser: (u: SessionUser | null) => void;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}

export function AuthProvider({
  initialUser,
  children,
}: {
  initialUser: SessionUser | null;
  children: React.ReactNode;
}) {
  const [user, setUser] = React.useState<SessionUser | null>(initialUser);
  const [loading] = React.useState(false);
  const router = useRouter();

  const tienePermiso = React.useCallback(
    (codigo: string) => !!user?.permisos?.includes(codigo),
    [user]
  );

  const logout = React.useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  }, [router]);

  return (
    <AuthContext.Provider value={{ user, loading, tienePermiso, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}
