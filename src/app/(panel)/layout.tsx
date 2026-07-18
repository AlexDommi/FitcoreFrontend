import { redirect } from "next/navigation";
import { obtenerUsuario } from "@/lib/session";
import { AuthProvider } from "@/lib/auth-context";
import { AppShell } from "@/components/layout/app-shell";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/login");

  return (
    <AuthProvider initialUser={usuario}>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}
