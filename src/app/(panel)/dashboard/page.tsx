"use client";

import * as React from "react";
import {
  Users,
  Ticket,
  CalendarClock,
  DollarSign,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from "recharts";
import { api } from "@/lib/api-client";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type {
  DashboardResumen,
  ReporteIngresos,
  PlanVendido,
  InscripcionPorVencer,
} from "@/lib/types";

function rango30dias() {
  const hasta = new Date();
  const desde = new Date();
  desde.setDate(desde.getDate() - 29);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { desde: fmt(desde), hasta: fmt(hasta) };
}

export default function DashboardPage() {
  const [resumen, setResumen] = React.useState<DashboardResumen | null>(null);
  const [ingresos, setIngresos] = React.useState<ReporteIngresos | null>(null);
  const [planes, setPlanes] = React.useState<PlanVendido[]>([]);
  const [porVencer, setPorVencer] = React.useState<InscripcionPorVencer[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const { desde, hasta } = rango30dias();
    Promise.all([
      api.get<DashboardResumen>("/reportes/dashboard"),
      api.get<ReporteIngresos>(`/reportes/ingresos?desde=${desde}&hasta=${hasta}`),
      api.get<PlanVendido[]>(`/reportes/planes-mas-vendidos?desde=${desde}&hasta=${hasta}`),
      api.get<InscripcionPorVencer[]>("/reportes/por-vencer?dias=7"),
    ])
      .then(([r, i, p, v]) => {
        setResumen(r);
        setIngresos(i);
        setPlanes(p);
        setPorVencer(v);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <PageHeader title="Dashboard" description="Resumen general de la operación del gimnasio." />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          label="Socios activos"
          value={resumen?.sociosActivos}
          icon={Users}
          loading={loading}
          tone="primary"
        />
        <StatCard
          label="Inscripciones activas"
          value={resumen?.inscripcionesActivas}
          icon={Ticket}
          loading={loading}
          tone="success"
        />
        <StatCard
          label="Por vencer (7 días)"
          value={resumen?.inscripcionesPorVencer7Dias}
          icon={CalendarClock}
          loading={loading}
          tone="warning"
        />
        <StatCard
          label="Ingresos del mes"
          value={resumen ? formatCurrency(resumen.ingresosMesActual) : undefined}
          icon={DollarSign}
          loading={loading}
          tone="primary"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Ingresos */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Ingresos últimos 30 días
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={ingresos?.dias ?? []} margin={{ left: -18, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="fecha"
                    tickFormatter={(v) => formatDate(v).slice(0, 6)}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                    width={60}
                  />
                  <Tooltip
                    formatter={(v) => formatCurrency(Number(v))}
                    labelFormatter={(l) => formatDate(l as string)}
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    fill="url(#fill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Planes más vendidos */}
        <Card>
          <CardHeader>
            <CardTitle>Planes más vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : planes.length === 0 ? (
              <p className="text-sm text-muted-foreground py-12 text-center">Sin datos en el periodo.</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={planes} layout="vertical" margin={{ left: 8, right: 8 }}>
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="plan"
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                    width={80}
                  />
                  <Tooltip
                    formatter={(v) => [`${Number(v)} ventas`, "Cantidad"]}
                    contentStyle={{
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: "var(--card)",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="cantidad" fill="var(--chart-1)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Por vencer */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[color:var(--warning)]" /> Inscripciones por vencer (7 días)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : porVencer.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No hay inscripciones próximas a vencer. 🎉
            </p>
          ) : (
            <div className="divide-y">
              {porVencer.map((v) => (
                <div key={v.inscripcionId} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-medium text-sm">{v.socio}</div>
                    <div className="text-xs text-muted-foreground">{v.plan}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{formatDate(v.fechaFin)}</span>
                    <Badge variant={v.diasRestantes <= 2 ? "destructive" : "warning"}>
                      {v.diasRestantes} día{v.diasRestantes === 1 ? "" : "s"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  loading,
  tone,
}: {
  label: string;
  value: number | string | undefined;
  icon: LucideIcon;
  loading: boolean;
  tone: "primary" | "success" | "warning";
}) {
  const toneClass =
    tone === "success"
      ? "bg-[color:var(--success)]/12 text-[color:var(--success)]"
      : tone === "warning"
      ? "bg-[color:var(--warning)]/15 text-[color:oklch(0.5_0.13_75)]"
      : "bg-primary/10 text-primary";

  return (
    <Card>
      <CardContent className="p-5 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <p className="text-2xl font-bold">{value ?? "—"}</p>
          )}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${toneClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}
