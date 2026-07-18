"use client";

import * as React from "react";
import { Plus, UserCog, Loader2, Pencil, Ban } from "lucide-react";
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
import { cn } from "@/lib/utils";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { Usuario, UsuarioDetalle, Rol, Permiso } from "@/lib/types";

type Tab = "datos" | "roles" | "permisos";
type Datos = { nombreUsuario: string; correo: string; nombreCompleto: string; contrasena: string; activo: boolean };
const DATOS_VACIO: Datos = { nombreUsuario: "", correo: "", nombreCompleto: "", contrasena: "", activo: true };

export default function UsuariosPage() {
  const { toast } = useToast();
  const [usuarios, setUsuarios] = React.useState<Usuario[] | null>(null);
  const [roles, setRoles] = React.useState<Rol[]>([]);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editando, setEditando] = React.useState<UsuarioDetalle | null>(null);
  const [tab, setTab] = React.useState<Tab>("datos");
  const [guardando, setGuardando] = React.useState(false);

  const [datos, setDatos] = React.useState<Datos>(DATOS_VACIO);
  const [rolesSel, setRolesSel] = React.useState<number[]>([]);
  const [permisosDisp, setPermisosDisp] = React.useState<Permiso[]>([]);
  const [permisosSel, setPermisosSel] = React.useState<number[]>([]);
  const [cargandoPermisos, setCargandoPermisos] = React.useState(false);

  const cargar = React.useCallback(() => {
    api.get<Usuario[]>("/usuarios").then(setUsuarios).catch(() => setUsuarios([]));
  }, []);
  React.useEffect(() => {
    cargar();
    api.get<Rol[]>("/roles").then(setRoles).catch(() => {});
  }, [cargar]);

  // Cargar permisos disponibles a partir de los roles seleccionados (estilo ERP).
  const recargarPermisos = React.useCallback((rolesIds: number[], preseleccion: number[]) => {
    if (rolesIds.length === 0) {
      setPermisosDisp([]);
      setPermisosSel([]);
      return;
    }
    setCargandoPermisos(true);
    api.post<Permiso[]>("/permisos/por-roles", rolesIds)
      .then((disp) => {
        setPermisosDisp(disp);
        const dispIds = new Set(disp.map((p) => p.permisoId));
        setPermisosSel(preseleccion.filter((id) => dispIds.has(id)));
      })
      .catch(() => setPermisosDisp([]))
      .finally(() => setCargandoPermisos(false));
  }, []);

  function abrirNuevo() {
    setEditando(null);
    setDatos(DATOS_VACIO);
    setRolesSel([]);
    setPermisosDisp([]);
    setPermisosSel([]);
    setTab("datos");
    setDialogOpen(true);
  }

  async function abrirEditar(u: Usuario) {
    setTab("datos");
    setDialogOpen(true);
    const det = await api.get<UsuarioDetalle>(`/usuarios/${u.usuarioId}`);
    setEditando(det);
    setDatos({
      nombreUsuario: det.nombreUsuario, correo: det.correo,
      nombreCompleto: det.nombreCompleto, contrasena: "", activo: det.activo,
    });
    setRolesSel(det.rolesIds);
    recargarPermisos(det.rolesIds, det.permisosIds);
  }

  function toggleRol(id: number) {
    const next = rolesSel.includes(id) ? rolesSel.filter((x) => x !== id) : [...rolesSel, id];
    setRolesSel(next);
    // al cambiar roles, recalculamos permisos disponibles conservando lo ya marcado
    recargarPermisos(next, permisosSel);
  }
  function togglePermiso(id: number) {
    setPermisosSel((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function guardar() {
    if (!datos.nombreCompleto || !datos.correo || (!editando && !datos.nombreUsuario)) {
      toast("Completa los datos básicos.", "error");
      setTab("datos");
      return;
    }
    setGuardando(true);
    try {
      if (editando) {
        await api.put(`/usuarios/${editando.usuarioId}`, {
          correo: datos.correo,
          nombreCompleto: datos.nombreCompleto,
          activo: datos.activo,
          rolesIds: rolesSel,
          permisosIds: permisosSel,
          contrasena: datos.contrasena || null,
        });
        toast("Usuario actualizado.", "success");
      } else {
        await api.post("/usuarios", {
          nombreUsuario: datos.nombreUsuario,
          correo: datos.correo,
          nombreCompleto: datos.nombreCompleto,
          contrasena: datos.contrasena,
          rolesIds: rolesSel,
          permisosIds: permisosSel,
        });
        toast("Usuario creado.", "success");
      }
      setDialogOpen(false);
      cargar();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error al guardar.", "error");
    } finally {
      setGuardando(false);
    }
  }

  async function desactivar(u: Usuario) {
    if (!confirm(`¿Desactivar al usuario "${u.nombreUsuario}"?`)) return;
    try {
      await api.delete(`/usuarios/${u.usuarioId}`);
      toast("Usuario desactivado.", "success");
      cargar();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error.", "error");
    }
  }

  // Permisos disponibles agrupados por modulo
  const permisosPorModulo = React.useMemo(() => {
    const g: Record<string, Permiso[]> = {};
    permisosDisp.forEach((p) => (g[p.modulo] ??= []).push(p));
    return g;
  }, [permisosDisp]);

  return (
    <>
      <PageHeader
        title="Usuarios"
        description="Cuentas del personal, sus roles y permisos."
        action={<Button onClick={abrirNuevo}><Plus className="h-4 w-4" /> Nuevo usuario</Button>}
      />

      <Card>
        <CardContent className="p-0">
          {usuarios === null ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : usuarios.length === 0 ? (
            <EmptyState icon={UserCog} title="Sin usuarios" description="Crea el primer usuario." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usuarios.map((u) => (
                  <TableRow key={u.usuarioId}>
                    <TableCell>
                      <div className="font-medium">{u.nombreCompleto}</div>
                      <div className="text-xs text-muted-foreground">@{u.nombreUsuario}</div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{u.correo}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {u.roles.length === 0 ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          u.roles.map((r) => <Badge key={r} variant="secondary">{r}</Badge>)
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.activo ? "success" : "secondary"}>
                        {u.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => abrirEditar(u)} title="Editar">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {u.activo && (
                          <Button variant="ghost" size="icon" onClick={() => desactivar(u)} title="Desactivar">
                            <Ban className="h-4 w-4 text-destructive" />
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editando ? `Editar usuario @${editando.nombreUsuario}` : "Nuevo usuario"}</DialogTitle>
          </DialogHeader>

          {/* Tabs */}
          <div className="flex gap-1 rounded-lg bg-muted p-1 text-sm">
            {(["datos", "roles", "permisos"] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn(
                  "flex-1 rounded-md px-3 py-1.5 font-medium capitalize transition-colors",
                  tab === t ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="min-h-[18rem]">
            {tab === "datos" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="nu">Usuario</Label>
                    <Input id="nu" disabled={!!editando} value={datos.nombreUsuario}
                      onChange={(e) => setDatos({ ...datos, nombreUsuario: e.target.value })} />
                  </div>
                  <div>
                    <Label htmlFor="correo">Correo</Label>
                    <Input id="correo" type="email" value={datos.correo}
                      onChange={(e) => setDatos({ ...datos, correo: e.target.value })} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="nc">Nombre completo</Label>
                  <Input id="nc" value={datos.nombreCompleto}
                    onChange={(e) => setDatos({ ...datos, nombreCompleto: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="pw">{editando ? "Nueva contraseña (opcional)" : "Contraseña"}</Label>
                  <Input id="pw" type="password" value={datos.contrasena}
                    onChange={(e) => setDatos({ ...datos, contrasena: e.target.value })} />
                </div>
                {editando && (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={datos.activo}
                      onChange={(e) => setDatos({ ...datos, activo: e.target.checked })} />
                    Usuario activo
                  </label>
                )}
              </div>
            )}

            {tab === "roles" && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Los permisos disponibles dependen de los roles asignados.</p>
                <div className="rounded-md border divide-y">
                  {roles.map((r) => (
                    <label key={r.rolId} className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer hover:bg-muted/40">
                      <input type="checkbox" checked={rolesSel.includes(r.rolId)} onChange={() => toggleRol(r.rolId)} />
                      <div>
                        <div className="font-medium">{r.nombre}</div>
                        {r.descripcion && <div className="text-xs text-muted-foreground">{r.descripcion}</div>}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {tab === "permisos" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Permisos disponibles según los roles. Marca los que tendrá el usuario.
                  </p>
                  <span className="text-xs text-muted-foreground">{permisosSel.length} seleccionados</span>
                </div>
                {cargandoPermisos ? (
                  <Skeleton className="h-40 w-full" />
                ) : rolesSel.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-10 text-center">
                    Primero asigna al menos un rol en la pestaña <b>Roles</b>.
                  </p>
                ) : permisosDisp.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-10 text-center">
                    Los roles seleccionados no otorgan permisos.
                  </p>
                ) : (
                  <div className="rounded-md border divide-y max-h-72 overflow-y-auto">
                    {Object.entries(permisosPorModulo).map(([modulo, permisos]) => {
                      const ids = permisos.map((p) => p.permisoId);
                      const todos = ids.every((id) => permisosSel.includes(id));
                      return (
                        <div key={modulo} className="p-3">
                          <label className="flex items-center gap-2 text-sm font-semibold mb-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={todos}
                              onChange={(e) =>
                                setPermisosSel((prev) =>
                                  e.target.checked
                                    ? [...new Set([...prev, ...ids])]
                                    : prev.filter((id) => !ids.includes(id))
                                )
                              }
                            />
                            {modulo}
                          </label>
                          <div className="flex flex-wrap gap-x-5 gap-y-1.5 pl-6">
                            {permisos.map((p) => (
                              <label key={p.permisoId} className="flex items-center gap-1.5 text-sm cursor-pointer">
                                <input type="checkbox" checked={permisosSel.includes(p.permisoId)}
                                  onChange={() => togglePermiso(p.permisoId)} />
                                {p.accion}
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button type="button" onClick={guardar} disabled={guardando}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />}
              {editando ? "Guardar" : "Crear"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
