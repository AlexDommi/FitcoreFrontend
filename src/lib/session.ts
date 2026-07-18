import "server-only";
import { cookies } from "next/headers";

/**
 * Manejo de sesion del BFF.
 * El JWT del backend nunca llega al navegador: se guarda en cookies httpOnly
 * y el proxy del BFF lo adjunta a cada llamada al backend .NET.
 */

export const ACCESS_COOKIE = "fc_access";
export const REFRESH_COOKIE = "fc_refresh";
export const USER_COOKIE = "fc_user";

export type SessionUser = {
  nombreUsuario: string;
  nombreCompleto: string;
  roles: string[];
  permisos: string[];
};

const secure = process.env.NODE_ENV === "production";

export async function crearSesion(
  accessToken: string,
  refreshToken: string,
  user: SessionUser,
  minutosAccess = 60
) {
  const store = await cookies();
  const base = { httpOnly: true, secure, sameSite: "lax" as const, path: "/" };

  store.set(ACCESS_COOKIE, accessToken, { ...base, maxAge: minutosAccess * 60 });
  store.set(REFRESH_COOKIE, refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 });
  // El perfil se puede leer desde el cliente (no es secreto), pero lo dejamos httpOnly
  // y lo exponemos via /api/auth/me para mantener una sola fuente de verdad.
  store.set(USER_COOKIE, JSON.stringify(user), { ...base, maxAge: 7 * 24 * 60 * 60 });
}

export async function destruirSesion() {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
  store.delete(USER_COOKIE);
}

export async function obtenerAccessToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(ACCESS_COOKIE)?.value;
}

export async function obtenerRefreshToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(REFRESH_COOKIE)?.value;
}

export async function obtenerUsuario(): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(USER_COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}
