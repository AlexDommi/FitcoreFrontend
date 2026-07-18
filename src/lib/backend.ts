import "server-only";

/** URL base del backend .NET. En Amplify/Lambda se define como variable de entorno. */
export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:5217";

/** Realiza una llamada al backend .NET adjuntando el token (si se provee). */
export async function backendFetch(
  path: string,
  init: RequestInit = {},
  accessToken?: string
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${BACKEND_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
}
