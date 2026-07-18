import { NextResponse } from "next/server";
import { obtenerUsuario } from "@/lib/session";

export async function GET() {
  const usuario = await obtenerUsuario();
  if (!usuario) return NextResponse.json({ mensaje: "No autenticado." }, { status: 401 });
  return NextResponse.json(usuario);
}
