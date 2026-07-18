import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";
import {
  crearSesion,
  destruirSesion,
  obtenerAccessToken,
  obtenerRefreshToken,
  obtenerUsuario,
} from "@/lib/session";

/**
 * Proxy BFF: reenvia /api/backend/<ruta> hacia el backend .NET (/api/<ruta>)
 * adjuntando el JWT desde la cookie httpOnly. Si el backend responde 401,
 * intenta refrescar el token una vez y reintenta.
 */

async function intentarRefresh(): Promise<string | null> {
  const refreshToken = await obtenerRefreshToken();
  if (!refreshToken) return null;

  const res = await backendFetch("/api/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) return null;

  const data = await res.json();
  const usuario = (await obtenerUsuario()) ?? {
    nombreUsuario: data.nombreUsuario,
    nombreCompleto: data.nombreCompleto,
    roles: data.roles ?? [],
    permisos: data.permisos ?? [],
  };
  await crearSesion(data.accessToken, data.refreshToken, {
    ...usuario,
    roles: data.roles ?? usuario.roles,
    permisos: data.permisos ?? usuario.permisos,
  });
  return data.accessToken as string;
}

async function proxy(req: NextRequest, path: string[]) {
  const search = req.nextUrl.search;
  const target = `/api/${path.join("/")}${search}`;

  const method = req.method;
  const cuerpo =
    method === "GET" || method === "HEAD" ? undefined : await req.text();

  let accessToken = await obtenerAccessToken();
  let res = await backendFetch(target, { method, body: cuerpo }, accessToken);

  if (res.status === 401) {
    const nuevo = await intentarRefresh();
    if (nuevo) {
      accessToken = nuevo;
      res = await backendFetch(target, { method, body: cuerpo }, accessToken);
    } else {
      await destruirSesion();
      return NextResponse.json({ mensaje: "Sesion expirada." }, { status: 401 });
    }
  }

  const contentType = res.headers.get("content-type") ?? "";
  const status = res.status;

  if (status === 204) return new NextResponse(null, { status });

  if (contentType.includes("application/json")) {
    const data = await res.json().catch(() => null);
    return NextResponse.json(data, { status });
  }
  const texto = await res.text();
  return new NextResponse(texto, { status, headers: { "content-type": contentType } });
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  return proxy(req, (await ctx.params).path);
}
export async function POST(req: NextRequest, ctx: Ctx) {
  return proxy(req, (await ctx.params).path);
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  return proxy(req, (await ctx.params).path);
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  return proxy(req, (await ctx.params).path);
}
