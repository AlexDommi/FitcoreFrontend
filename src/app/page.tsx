import { redirect } from "next/navigation";
import { obtenerUsuario } from "@/lib/session";

export default async function Home() {
  const usuario = await obtenerUsuario();
  redirect(usuario ? "/dashboard" : "/login");
}
