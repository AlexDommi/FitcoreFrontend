import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";
import { crearSesion } from "@/lib/session";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.nombreUsuario || !body?.contrasena) {
    return NextResponse.json({ mensaje: "Datos incompletos." }, { status: 400 });
  }

  const res = await backendFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      nombreUsuario: body.nombreUsuario,
      contrasena: body.contrasena,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ mensaje: "Credenciales invalidas." }));
    return NextResponse.json(err, { status: res.status });
  }

  const data = await res.json();
  await crearSesion(
    data.accessToken,
    data.refreshToken,
    {
      nombreUsuario: data.nombreUsuario,
      nombreCompleto: data.nombreCompleto,
      roles: data.roles ?? [],
      permisos: data.permisos ?? [],
    }
  );

  return NextResponse.json({
    nombreUsuario: data.nombreUsuario,
    nombreCompleto: data.nombreCompleto,
    roles: data.roles,
    permisos: data.permisos,
  });
}
