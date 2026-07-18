"use client";

import * as React from "react";
import { Plus, Pencil, Trash2, ClipboardList, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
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
import type { Plan } from "@/lib/types";

type FormState = {
  nombre: string;
  descripcion: string;
  duracionDias: string;
  precio: string;
  activo: boolean;
};

const VACIO: FormState = { nombre: "", descripcion: "", duracionDias: "30", precio: "", activo: true };

export default function PlanesPage() {
  const { tienePermiso } = useAuth();
  const { toast } = useToast();
  const [planes, setPlanes] = React.useState<Plan[] | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editando, setEditando] = React.useState<Plan | null>(null);
  const [form, setForm] = React.useState<FormState>(VACIO);
  const [guardando, setGuardando] = React.useState(false);

  const puedeCrear = tienePermiso("Planes.Agregar");
  const puedeEditar = tienePermiso("Planes.Editar");
  const puedeEliminar = tienePermiso("Planes.Eliminar");

  const cargar = React.useCallback(() => {
    api.get<Plan[]>("/planes").then(setPlanes).catch(() => setPlanes([]));
  }, []);
  React.useEffect(() => cargar(), [cargar]);

  function abrirNuevo() {
    setEditando(null);
    setForm(VACIO);
    setDialogOpen(true);
  }
  function abrirEditar(p: Plan) {
    setEditando(p);
    setForm({
      nombre: p.nombre,
      descripcion: p.descripcion ?? "",
      duracionDias: String(p.duracionDias),
      precio: String(p.precio),
      activo: p.activo,
    });
    setDialogOpen(true);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    try {
      const payload = {
        nombre: form.nombre,
        descripcion: form.descripcion || null,
        duracionDias: Number(form.duracionDias),
        precio: Number(form.precio),
      };
      if (editando) {
        await api.put(`/planes/${editando.planId}`, { ...payload, activo: form.activo });
        toast("Plan actualizado.", "success");
      } else {
        await api.post("/planes", payload);
        toast("Plan creado.", "success");
      }
      setDialogOpen(false);
      cargar();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error al guardar.", "error");
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(p: Plan) {
    if (!confirm(`¿Eliminar el plan "${p.nombre}"?`)) return;
    try {
      await api.delete(`/planes/${p.planId}`);
      toast("Plan eliminado.", "success");
      cargar();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error al eliminar.", "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Planes"
        description="Membresías disponibles y su duración."
        action={
          puedeCrear && (
            <Button onClick={abrirNuevo}>
              <Plus className="h-4 w-4" /> Nuevo plan
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="p-0">
          {planes === null ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : planes.length === 0 ? (
            <EmptyState icon={ClipboardList} title="Sin planes" description="Crea el primer plan de membresía." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Duración</TableHead>
                  <TableHead>Precio</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {planes.map((p) => (
                  <TableRow key={p.planId}>
                    <TableCell>
                      <div className="font-medium">{p.nombre}</div>
                      {p.descripcion && <div className="text-xs text-muted-foreground">{p.descripcion}</div>}
                    </TableCell>
                    <TableCell>{p.duracionDias} días</TableCell>
                    <TableCell className="font-medium">{formatCurrency(p.precio)}</TableCell>
                    <TableCell>
                      <Badge variant={p.activo ? "success" : "secondary"}>
                        {p.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {puedeEditar && (
                          <Button variant="ghost" size="icon" onClick={() => abrirEditar(p)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {puedeEliminar && (
                          <Button variant="ghost" size="icon" onClick={() => eliminar(p)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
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
          <DialogHeader>
            <DialogTitle>{editando ? "Editar plan" : "Nuevo plan"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={guardar} className="space-y-4">
            <div>
              <Label htmlFor="nombre">Nombre</Label>
              <Input id="nombre" required value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="descripcion">Descripción</Label>
              <Input id="descripcion" value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="duracion">Duración (días)</Label>
                <Input id="duracion" type="number" min={1} required value={form.duracionDias}
                  onChange={(e) => setForm({ ...form, duracionDias: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="precio">Precio</Label>
                <Input id="precio" type="number" min={0} step="0.01" required value={form.precio}
                  onChange={(e) => setForm({ ...form, precio: e.target.value })} />
              </div>
            </div>
            {editando && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.activo}
                  onChange={(e) => setForm({ ...form, activo: e.target.checked })} />
                Plan activo
              </label>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={guardando}>
                {guardando && <Loader2 className="h-4 w-4 animate-spin" />}
                {editando ? "Guardar" : "Crear"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
