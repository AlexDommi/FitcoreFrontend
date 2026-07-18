import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/session";

/**
 * Protege las rutas del panel. Si no hay sesion (ni access ni refresh),
 * redirige a /login. La validacion real del token la hace el backend.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const tieneSesion =
    req.cookies.has(ACCESS_COOKIE) || req.cookies.has(REFRESH_COOKIE);

  if (!tieneSesion) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/planes/:path*",
    "/socios/:path*",
    "/promociones/:path*",
    "/inscripciones/:path*",
    "/usuarios/:path*",
    "/roles/:path*",
  ],
};
