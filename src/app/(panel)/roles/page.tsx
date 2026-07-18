"use client";

import * as React from "react";
import { Plus, ShieldCheck, Loader2, KeyRound } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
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
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { Rol, Permiso } from "@/lib/types";

export default function RolesPage() {
  const { toast } = useToast();
  const [roles, setRoles] = React.useState<Rol[] | null>(null);
  const [permisos, setPermisos] = React.useState<Permiso[]>([]);
  const [guardando, setGuardando] = React.useState(false);

  // Alta
  const [nuevoOpen, setNuevoOpen] = React.useState(false);
  const [form, setForm] = React.useState({ nombre: "", descripcion: "", permisosIds: [] as number[] });

  // Editar permisos
  const [editando, setEditando] = React.useState<Rol | null>(null);
  const [permisosEdit, setPermisosEdit] = React.useState<number[]>([]);

  const cargar = React.useCallback(() => {
    api.get<Rol[]>("/roles").then(setRoles).catch(() => setRoles([]));
  }, []);
  React.useEffect(() => {
    cargar();
    api.get<Permiso[]>("/roles/permisos").then(setPermisos).catch(() => {});
  }, [cargar]);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    try {
      await api.post("/roles", {
        nombre: form.nombre,
        descripcion: form.descripcion || null,
        permisosIds: form.permisosIds,
      });
      toast("Rol creado.", "success");
      setNuevoOpen(false);
      setForm({ nombre: "", descripcion: "", permisosIds: [] });
      cargar();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error al crear.", "error");
    } finally {
      setGuardando(false);
    }
  }

  function abrirPermisos(r: Rol) {
    setEditando(r);
    setPermisosEdit([...r.permisosIds]);
  }

  async function guardarPermisos(e: React.FormEvent) {
    e.preventDefault();
    if (!editando) return;
    setGuardando(true);
    try {
      await api.put(`/roles/${editando.rolId}/permisos`, { permisosIds: permisosEdit });
      toast("Permisos actualizados.", "success");
      setEditando(null);
      cargar();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error.", "error");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Roles y permisos"
        description="Define qué puede ver y hacer cada rol."
        action={<Button onClick={() => setNuevoOpen(true)}><Plus className="h-4 w-4" /> Nuevo rol</Button>}
      />

      {roles === null ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
        </div>
      ) : roles.length === 0 ? (
        <Card><CardContent><EmptyState icon={ShieldCheck} title="Sin roles" /></CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((r) => (
            <Card key={r.rolId}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-primary" /> {r.nombre}
                    </div>
                    {r.descripcion && <p className="text-xs text-muted-foreground mt-1">{r.descripcion}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => abrirPermisos(r)} title="Editar permisos">
                    <KeyRound className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {r.permisos.length === 0 ? (
                    <span className="text-xs text-muted-foreground">Sin permisos</span>
                  ) : (
                    <>
                      {r.permisos.slice(0, 6).map((p) => (
                        <Badge key={p} variant="outline" className="text-[10px]">{p}</Badge>
                      ))}
                      {r.permisos.length > 6 && (
                        <Badge variant="secondary" className="text-[10px]">+{r.permisos.length - 6}</Badge>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Alta */}
      <Dialog open={nuevoOpen} onOpenChange={setNuevoOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Nuevo rol</DialogTitle></DialogHeader>
          <form onSubmit={crear} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nombre">Nombre</Label>
                <Input id="nombre" required value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="desc">Descripción</Label>
                <Input id="desc" value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
              </div>
            </div>
            <PermisosMatrix permisos={permisos} seleccion={form.permisosIds}
              setSeleccion={(v) => setForm({ ...form, permisosIds: v })} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNuevoOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={guardando}>
                {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Crear
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Editar permisos */}
      <Dialog open={!!editando} onOpenChange={(o) => !o && setEditando(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Permisos de {editando?.nombre}</DialogTitle></DialogHeader>
          <form onSubmit={guardarPermisos} className="space-y-4">
            <PermisosMatrix permisos={permisos} seleccion={permisosEdit}
              setSeleccion={setPermisosEdit} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditando(null)}>Cancelar</Button>
              <Button type="submit" disabled={guardando}>
                {guardando && <Loader2 className="h-4 w-4 animate-spin" />} Guardar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Etiquetas amigables para las acciones (sufijo del código de permiso). */
const ACCION_LABEL: Record<string, string> = {
  ver: "Ver",
  crear: "Agregar",
  editar: "Editar",
  eliminar: "Eliminar",
  generar: "Generar",
  autorizar: "Autorizar",
  registrar: "Registrar",
  gestionar: "Gestionar",
};
/** Orden preferido de columnas; las acciones no listadas van al final. */
const ACCION_ORDER = ["ver", "crear", "editar", "eliminar", "generar", "autorizar", "registrar", "gestionar"];

/** Etiquetas amigables para los recursos (prefijo del código de permiso). */
const RECURSO_LABEL: Record<string, string> = {
  dashboard: "Dashboard",
  reportes: "Reportes",
  planes: "Planes",
  inscripciones: "Inscripciones",
  socios: "Socios",
  promociones: "Promociones",
  pagos: "Pagos",
  usuarios: "Usuarios",
  roles: "Roles",
};

function etiquetaAccion(a: string) {
  return ACCION_LABEL[a] ?? a.charAt(0).toUpperCase() + a.slice(1);
}
function etiquetaRecurso(r: string) {
  return RECURSO_LABEL[r] ?? r.charAt(0).toUpperCase() + r.slice(1);
}

/**
 * Matriz dinámica de permisos: filas = recurso, columnas = acción.
 * Se construye a partir del catálogo, con checkboxes por celda y
 * seleccionar-todo por fila y por columna.
 */
function PermisosMatrix({
  permisos,
  seleccion,
  setSeleccion,
}: {
  permisos: Permiso[];
  seleccion: number[];
  setSeleccion: (v: number[]) => void;
}) {
  const { recursos, acciones, celda } = React.useMemo(() => {
    const celda = new Map<string, number>(); // "modulo|accion" -> permisoId
    const recursosSet = new Set<string>();
    const accionesSet = new Set<string>();
    for (const p of permisos) {
      celda.set(`${p.modulo}|${p.accion}`, p.permisoId);
      recursosSet.add(p.modulo);
      accionesSet.add(p.accion);
    }
    const acciones = [...accionesSet].sort(
      (a, b) => (ACCION_ORDER.indexOf(a.toLowerCase()) + 1 || 99) - (ACCION_ORDER.indexOf(b.toLowerCase()) + 1 || 99)
    );
    const recursos = [...recursosSet].sort((a, b) => a.localeCompare(b));
    return { recursos, acciones, celda };
  }, [permisos]);

  const set = new Set(seleccion);

  function toggle(id: number, value: boolean) {
    const next = new Set(seleccion);
    if (value) next.add(id);
    else next.delete(id);
    setSeleccion([...next]);
  }
  function toggleMany(ids: number[], value: boolean) {
    const next = new Set(seleccion);
    ids.forEach((id) => (value ? next.add(id) : next.delete(id)));
    setSeleccion([...next]);
  }

  const idsFila = (recurso: string) =>
    acciones.map((a) => celda.get(`${recurso}|${a}`)).filter((x): x is number => x !== undefined);
  const idsColumna = (accion: string) =>
    recursos.map((r) => celda.get(`${r}|${accion}`)).filter((x): x is number => x !== undefined);
  const todosMarcados = (ids: number[]) => ids.length > 0 && ids.every((id) => set.has(id));

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <Label className="mb-0">Permisos</Label>
        <span className="text-xs text-muted-foreground">{seleccion.length} seleccionados</span>
      </div>
      <div className="rounded-md border overflow-x-auto max-h-80 overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-muted/60 backdrop-blur">
            <tr className="border-b">
              <th className="text-left font-medium px-3 py-2">Recurso</th>
              {acciones.map((a) => {
                const ids = idsColumna(a);
                return (
                  <th key={a} className="px-3 py-2 text-center font-medium whitespace-nowrap">
                    <label className="flex items-center justify-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={todosMarcados(ids)}
                        onChange={(e) => toggleMany(ids, e.target.checked)}
                      />
                      {etiquetaAccion(a)}
                    </label>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {recursos.map((r) => {
              const idsR = idsFila(r);
              return (
                <tr key={r} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-3 py-2 font-medium whitespace-nowrap">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={todosMarcados(idsR)}
                        onChange={(e) => toggleMany(idsR, e.target.checked)}
                      />
                      {etiquetaRecurso(r)}
                    </label>
                  </td>
                  {acciones.map((a) => {
                    const id = celda.get(`${r}|${a}`);
                    return (
                      <td key={a} className="px-3 py-2 text-center">
                        {id === undefined ? (
                          <span className="text-muted-foreground/40">—</span>
                        ) : (
                          <input
                            type="checkbox"
                            checked={set.has(id)}
                            onChange={(e) => toggle(id, e.target.checked)}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
