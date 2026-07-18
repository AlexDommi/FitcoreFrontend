import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";
import { destruirSesion, obtenerAccessToken, obtenerRefreshToken } from "@/lib/session";

export async function POST() {
  const [accessToken, refreshToken] = await Promise.all([
    obtenerAccessToken(),
    obtenerRefreshToken(),
  ]);

  if (refreshToken) {
    await backendFetch(
      "/api/auth/logout",
      { method: "POST", body: JSON.stringify({ refreshToken }) },
      accessToken
    ).catch(() => {});
  }

  await destruirSesion();
  return NextResponse.json({ ok: true });
}
