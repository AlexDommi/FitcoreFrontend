"use client";

import * as React from "react";
import { Plus, Ticket, Loader2, XCircle } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import type { Inscripcion, Plan, Promocion, Socio } from "@/lib/types";

function estatusVariant(e: string) {
  if (e === "Activa") return "success" as const;
  if (e === "Vencida") return "warning" as const;
  return "destructive" as const;
}

export default function InscripcionesPage() {
  const { tienePermiso } = useAuth();
  const { toast } = useToast();

  const [socios, setSocios] = React.useState<Socio[]>([]);
  const [planes, setPlanes] = React.useState<Plan[]>([]);
  const [promos, setPromos] = React.useState<Promocion[]>([]);
  const [socioSel, setSocioSel] = React.useState<string>("");
  const [inscripciones, setInscripciones] = React.useState<Inscripcion[] | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [guardando, setGuardando] = React.useState(false);

  const puedeCrear = tienePermiso("Inscripciones.Agregar");

  // Formulario de alta
  const [fPlan, setFPlan] = React.useState<string>("");
  const [fFecha, setFFecha] = React.useState<string>(new Date().toISOString().slice(0, 10));
  const [fPromos, setFPromos] = React.useState<number[]>([]);
  const [fPago, setFPago] = React.useState<string>("");

  React.useEffect(() => {
    api.get<Socio[]>("/socios?soloActivos=true").then(setSocios).catch(() => {});
    api.get<Plan[]>("/planes?soloActivos=true").then(setPlanes).catch(() => {});
    api.get<Promocion[]>("/promociones?soloActivas=true").then(setPromos).catch(() => {});
  }, []);

  const cargarInscripciones = React.useCallback((socioId: string) => {
    if (!socioId) { setInscripciones(null); return; }
    api.get<Inscripcion[]>(`/inscripciones/socio/${socioId}`)
      .then(setInscripciones).catch(() => setInscripciones([]));
  }, []);

  React.useEffect(() => cargarInscripciones(socioSel), [socioSel, cargarInscripciones]);

  const planSel = planes.find((p) => String(p.planId) === fPlan);

  function togglePromo(id: number) {
    setFPromos((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    if (!socioSel || !fPlan) { toast("Selecciona socio y plan.", "error"); return; }
    setGuardando(true);
    try {
      await api.post("/inscripciones", {
        socioId: Number(socioSel),
        planId: Number(fPlan),
        fechaInicio: fFecha,
        promociones: fPromos.map((id) => ({ promocionId: id, autorizadoPorUsuarioId: null })),
        pago: fPago ? { monto: Number(fPago), metodoPago: 1, referencia: null } : null,
      });
      toast("Inscripción registrada.", "success");
      setDialogOpen(false);
      setFPlan(""); setFPromos([]); setFPago("");
      cargarInscripciones(socioSel);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error al registrar.", "error");
    } finally {
      setGuardando(false);
    }
  }

  async function cancelar(i: Inscripcion) {
    if (!confirm(`¿Cancelar la inscripción #${i.inscripcionId}?`)) return;
    try {
      await api.post(`/inscripciones/${i.inscripcionId}/cancelar`);
      toast("Inscripción cancelada.", "success");
      cargarInscripciones(socioSel);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error.", "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Inscripciones"
        description="Registra y consulta las membresías de cada socio."
        action={puedeCrear && (
          <Button onClick={() => setDialogOpen(true)} disabled={!socioSel}>
            <Plus className="h-4 w-4" /> Nueva inscripción
          </Button>
        )}
      />

      <Card className="mb-4">
        <CardContent className="p-4">
          <Label>Socio</Label>
          <Select value={socioSel} onValueChange={setSocioSel}>
            <SelectTrigger className="max-w-md">
              <SelectValue placeholder="Selecciona un socio para ver sus inscripciones" />
            </SelectTrigger>
            <SelectContent>
              {socios.map((s) => (
                <SelectItem key={s.socioId} value={String(s.socioId)}>
                  {s.folio} — {s.nombre} {s.apellidoPaterno}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {!socioSel ? (
            <EmptyState icon={Ticket} title="Selecciona un socio" description="Elige un socio arriba para ver sus inscripciones." />
          ) : inscripciones === null ? (
            <EmptyState icon={Loader2} title="Cargando..." />
          ) : inscripciones.length === 0 ? (
            <EmptyState icon={Ticket} title="Sin inscripciones" description="Este socio aún no tiene inscripciones." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Vigencia</TableHead>
                  <TableHead>Precio</TableHead>
                  <TableHead>Estatus</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inscripciones.map((i) => (
                  <TableRow key={i.inscripcionId}>
                    <TableCell className="font-mono text-xs">{i.inscripcionId}</TableCell>
                    <TableCell className="font-medium">{i.plan}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(i.fechaInicio)} – {formatDate(i.fechaFin)}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{formatCurrency(i.precioFinal)}</div>
                      {i.totalDescuento > 0 && (
                        <div className="text-xs text-[color:var(--success)]">
                          -{formatCurrency(i.totalDescuento)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={estatusVariant(i.estatus)}>{i.estatus}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {puedeCrear && i.estatus === "Activa" && (
                        <Button variant="ghost" size="icon" onClick={() => cancelar(i)}>
                          <XCircle className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nueva inscripción</DialogTitle></DialogHeader>
          <form onSubmit={crear} className="space-y-4">
            <div>
              <Label>Plan</Label>
              <Select value={fPlan} onValueChange={setFPlan}>
                <SelectTrigger><SelectValue placeholder="Selecciona un plan" /></SelectTrigger>
                <SelectContent>
                  {planes.map((p) => (
                    <SelectItem key={p.planId} value={String(p.planId)}>
                      {p.nombre} — {formatCurrency(p.precio)} ({p.duracionDias} días)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="fecha">Fecha de inicio</Label>
              <Input id="fecha" type="date" value={fFecha} onChange={(e) => setFFecha(e.target.value)} />
            </div>

            {promos.length > 0 && (
              <div>
                <Label>Promociones</Label>
                <div className="space-y-2 rounded-md border p-3 max-h-40 overflow-y-auto">
                  {promos.map((p) => (
                    <label key={p.promocionId} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={fPromos.includes(p.promocionId)}
                        onChange={() => togglePromo(p.promocionId)} />
                      {p.nombre} ({p.tipoDescuento === 1 ? `${p.valorDescuento}%` : formatCurrency(p.valorDescuento)})
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="pago">Pago inicial (opcional)</Label>
              <Input id="pago" type="number" min={0} step="0.01" placeholder="0.00"
                value={fPago} onChange={(e) => setFPago(e.target.value)} />
            </div>

            {planSel && (
              <div className="rounded-md bg-muted/50 p-3 text-sm">
                Precio base: <span className="font-medium">{formatCurrency(planSel.precio)}</span>
                <span className="text-muted-foreground"> · duración {planSel.duracionDias} días</span>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={guardando}>
                {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Registrar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
