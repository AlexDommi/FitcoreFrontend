# Fitcore — Frontend

Panel administrativo para la gestión de gimnasios. Consume el backend .NET (Fitcore Backend)
a través de un **BFF** (Backend for Frontend) implementado con *route handlers* de Next.js.

## Stack

- **Next.js 16** (App Router) + **TypeScript**
- **Tailwind CSS v4** + componentes estilo **shadcn/ui** (Radix + CVA)
- **Recharts** para gráficas
- **BFF** en route handlers → se despliega como **Lambda** en **AWS Amplify Hosting**

## Arquitectura (BFF)

El JWT del backend **nunca llega al navegador**. El flujo es:

```
Navegador ──► /api/auth/login (BFF) ──► Backend .NET /api/auth/login
                     │
                     └── guarda accessToken + refreshToken en cookies httpOnly

Navegador ──► /api/backend/<ruta> (proxy BFF) ──► Backend .NET /api/<ruta>
                     │                                   ▲
                     └── adjunta Bearer desde la cookie ─┘
                         (si 401, refresca el token y reintenta)
```

- `src/app/api/auth/*` — login, logout, me
- `src/app/api/backend/[...path]` — proxy genérico con refresh automático
- `src/lib/session.ts` — manejo de cookies httpOnly
- `src/middleware.ts` — protege las rutas del panel

## Desarrollo local

1. Levanta el backend .NET (`dotnet run` en `Fitcore.API`, escucha en `http://localhost:5217`).
2. Configura el frontend:

```bash
cp .env.example .env.local   # BACKEND_URL=http://localhost:5217
npm install
npm run dev                  # http://localhost:3000
```

Usuario inicial: **admin / Admin123\***

## Despliegue en AWS Amplify

1. Conecta el repositorio a una app de Amplify Hosting.
2. Amplify detecta `amplify.yml` (build de Next.js con SSR/Lambda).
3. En **App settings → Environment variables** define:
   - `BACKEND_URL` = URL pública del backend .NET (p. ej. `https://api.tudominio.com`)
4. Deploy. Los route handlers del BFF corren como funciones Lambda gestionadas por Amplify.

## Estructura

```
src/
├── app/
│   ├── (panel)/            # rutas protegidas (layout con sidebar)
│   │   ├── dashboard/
│   │   ├── socios/
│   │   ├── planes/
│   │   ├── promociones/
│   │   └── inscripciones/
│   ├── api/                # BFF (auth + proxy)
│   ├── login/
│   └── layout.tsx
├── components/
│   ├── ui/                 # componentes base (button, card, table, dialog, ...)
│   └── layout/             # sidebar, topbar, shell
└── lib/                    # session, backend, api-client, types, auth-context
```

## Permisos

Los enlaces y acciones se muestran según los permisos del usuario (claims del JWT):
`dashboard.ver`, `reportes.ver`, `planes.crear/editar/eliminar`, `socios.crear/editar`,
`inscripciones.crear/ver`, `promociones.crear/autorizar`, etc.
