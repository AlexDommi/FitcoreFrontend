"use client";

import * as React from "react";
import { Plus, Tag, Loader2, Ban } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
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
import type { Promocion } from "@/lib/types";

type FormState = {
  codigo: string; nombre: string; tipoDescuento: "1" | "2"; valorDescuento: string;
  fechaInicio: string; fechaFin: string; maxUsosPorSocio: string; requiereAutorizacion: boolean;
};
const hoy = new Date().toISOString().slice(0, 10);
const VACIO: FormState = {
  codigo: "", nombre: "", tipoDescuento: "1", valorDescuento: "",
  fechaInicio: hoy, fechaFin: hoy, maxUsosPorSocio: "1", requiereAutorizacion: false,
};

export default function PromocionesPage() {
  const { tienePermiso } = useAuth();
  const { toast } = useToast();
  const [promos, setPromos] = React.useState<Promocion[] | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [form, setForm] = React.useState<FormState>(VACIO);
  const [guardando, setGuardando] = React.useState(false);

  const puedeCrear = tienePermiso("Promociones.Agregar");

  const cargar = React.useCallback(() => {
    api.get<Promocion[]>("/promociones").then(setPromos).catch(() => setPromos([]));
  }, []);
  React.useEffect(() => cargar(), [cargar]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    try {
      await api.post("/promociones", {
        codigo: form.codigo || null,
        nombre: form.nombre,
        tipoDescuento: Number(form.tipoDescuento),
        valorDescuento: Number(form.valorDescuento),
        fechaInicio: form.fechaInicio,
        fechaFin: form.fechaFin,
        maxUsosPorSocio: form.maxUsosPorSocio === "" ? null : Number(form.maxUsosPorSocio),
        requiereAutorizacion: form.requiereAutorizacion,
      });
      toast("Promoción creada.", "success");
      setDialogOpen(false);
      setForm(VACIO);
      cargar();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error al guardar.", "error");
    } finally {
      setGuardando(false);
    }
  }

  async function desactivar(p: Promocion) {
    if (!confirm(`¿Desactivar la promoción "${p.nombre}"?`)) return;
    try {
      await api.post(`/promociones/${p.promocionId}/desactivar`);
      toast("Promoción desactivada.", "success");
      cargar();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error.", "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Promociones"
        description="Descuentos aplicables a las inscripciones."
        action={puedeCrear && <Button onClick={() => { setForm(VACIO); setDialogOpen(true); }}>
          <Plus className="h-4 w-4" /> Nueva promoción</Button>}
      />

      <Card>
        <CardContent className="p-0">
          {promos === null ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : promos.length === 0 ? (
            <EmptyState icon={Tag} title="Sin promociones" description="Crea la primera promoción." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Promoción</TableHead>
                  <TableHead>Descuento</TableHead>
                  <TableHead>Vigencia</TableHead>
                  <TableHead>Usos</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promos.map((p) => (
                  <TableRow key={p.promocionId}>
                    <TableCell>
                      <div className="font-medium">{p.nombre}</div>
                      {p.codigo && <div className="text-xs font-mono text-muted-foreground">{p.codigo}</div>}
                    </TableCell>
                    <TableCell>
                      {p.tipoDescuento === 1 ? `${p.valorDescuento}%` : formatCurrency(p.valorDescuento)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(p.fechaInicio)} – {formatDate(p.fechaFin)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {p.maxUsosPorSocio === null ? "Ilimitado" : `${p.maxUsosPorSocio} / socio`}
                      {p.requiereAutorizacion && (
                        <Badge variant="warning" className="ml-2">Autorizable</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.activo ? "success" : "secondary"}>
                        {p.activo ? "Activa" : "Inactiva"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {puedeCrear && p.activo && (
                        <Button variant="ghost" size="icon" onClick={() => desactivar(p)}>
                          <Ban className="h-4 w-4 text-destructive" />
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
          <DialogHeader><DialogTitle>Nueva promoción</DialogTitle></DialogHeader>
          <form onSubmit={guardar} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nombre">Nombre</Label>
                <Input id="nombre" required value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="codigo">Código (opcional)</Label>
                <Input id="codigo" value={form.codigo}
                  onChange={(e) => setForm({ ...form, codigo: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Tipo de descuento</Label>
                <Select value={form.tipoDescuento}
                  onValueChange={(v) => setForm({ ...form, tipoDescuento: v as "1" | "2" })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Porcentaje (%)</SelectItem>
                    <SelectItem value="2">Monto fijo ($)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="valor">Valor</Label>
                <Input id="valor" type="number" min={0} step="0.01" required value={form.valorDescuento}
                  onChange={(e) => setForm({ ...form, valorDescuento: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="fi">Vigencia desde</Label>
                <Input id="fi" type="date" required value={form.fechaInicio}
                  onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="ff">Vigencia hasta</Label>
                <Input id="ff" type="date" required value={form.fechaFin}
                  onChange={(e) => setForm({ ...form, fechaFin: e.target.value })} />
              </div>
            </div>
            <div>
              <Label htmlFor="usos">Usos máx. por socio (vacío = ilimitado)</Label>
              <Input id="usos" type="number" min={1} value={form.maxUsosPorSocio}
                onChange={(e) => setForm({ ...form, maxUsosPorSocio: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.requiereAutorizacion}
                onChange={(e) => setForm({ ...form, requiereAutorizacion: e.target.checked })} />
              Permitir reuso con autorización
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={guardando}>
                {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Crear
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
