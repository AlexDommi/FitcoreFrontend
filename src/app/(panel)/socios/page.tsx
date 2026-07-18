"use client";

import * as React from "react";
import { Plus, Pencil, Users, Loader2, Search } from "lucide-react";
import { api, ApiError } from "@/lib/api-client";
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
import type { Socio } from "@/lib/types";

type FormState = {
  folio: string; nombre: string; apellidoPaterno: string; apellidoMaterno: string;
  correo: string; telefono: string; sexo: string; activo: boolean;
};
const VACIO: FormState = {
  folio: "", nombre: "", apellidoPaterno: "", apellidoMaterno: "",
  correo: "", telefono: "", sexo: "", activo: true,
};

export default function SociosPage() {
  const { tienePermiso } = useAuth();
  const { toast } = useToast();
  const [socios, setSocios] = React.useState<Socio[] | null>(null);
  const [busqueda, setBusqueda] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editando, setEditando] = React.useState<Socio | null>(null);
  const [form, setForm] = React.useState<FormState>(VACIO);
  const [guardando, setGuardando] = React.useState(false);

  const puedeCrear = tienePermiso("Socios.Agregar");
  const puedeEditar = tienePermiso("Socios.Editar");

  const cargar = React.useCallback(() => {
    api.get<Socio[]>("/socios").then(setSocios).catch(() => setSocios([]));
  }, []);
  React.useEffect(() => cargar(), [cargar]);

  const filtrados = React.useMemo(() => {
    if (!socios) return null;
    const q = busqueda.toLowerCase().trim();
    if (!q) return socios;
    return socios.filter((s) =>
      `${s.folio} ${s.nombre} ${s.apellidoPaterno} ${s.apellidoMaterno ?? ""}`.toLowerCase().includes(q)
    );
  }, [socios, busqueda]);

  function abrirNuevo() { setEditando(null); setForm(VACIO); setDialogOpen(true); }
  function abrirEditar(s: Socio) {
    setEditando(s);
    setForm({
      folio: s.folio, nombre: s.nombre, apellidoPaterno: s.apellidoPaterno,
      apellidoMaterno: s.apellidoMaterno ?? "", correo: s.correo ?? "",
      telefono: s.telefono ?? "", sexo: s.sexo ?? "", activo: s.activo,
    });
    setDialogOpen(true);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    try {
      const base = {
        nombre: form.nombre, apellidoPaterno: form.apellidoPaterno,
        apellidoMaterno: form.apellidoMaterno || null, correo: form.correo || null,
        telefono: form.telefono || null, fechaNacimiento: null, sexo: form.sexo || null,
        direccion: null, contactoEmergenciaNombre: null, contactoEmergenciaTelefono: null,
      };
      if (editando) {
        await api.put(`/socios/${editando.socioId}`, { ...base, activo: form.activo });
        toast("Socio actualizado.", "success");
      } else {
        await api.post("/socios", { folio: form.folio, ...base });
        toast("Socio registrado.", "success");
      }
      setDialogOpen(false);
      cargar();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Error al guardar.", "error");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Socios"
        description="Miembros registrados del gimnasio."
        action={puedeCrear && <Button onClick={abrirNuevo}><Plus className="h-4 w-4" /> Nuevo socio</Button>}
      />

      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Buscar por folio o nombre..."
          value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </div>

      <Card>
        <CardContent className="p-0">
          {filtrados === null ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : filtrados.length === 0 ? (
            <EmptyState icon={Users} title="Sin socios" description="Registra el primer socio." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Folio</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Contacto</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtrados.map((s) => (
                  <TableRow key={s.socioId}>
                    <TableCell className="font-mono text-xs">{s.folio}</TableCell>
                    <TableCell className="font-medium">
                      {s.nombre} {s.apellidoPaterno} {s.apellidoMaterno ?? ""}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {s.telefono ?? "—"}{s.correo ? ` · ${s.correo}` : ""}
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.activo ? "success" : "secondary"}>
                        {s.activo ? "Activo" : "Inactivo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {puedeEditar && (
                        <Button variant="ghost" size="icon" onClick={() => abrirEditar(s)}>
                          <Pencil className="h-4 w-4" />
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
          <DialogHeader>
            <DialogTitle>{editando ? "Editar socio" : "Nuevo socio"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={guardar} className="space-y-4">
            {!editando && (
              <div>
                <Label htmlFor="folio">Folio</Label>
                <Input id="folio" required value={form.folio}
                  onChange={(e) => setForm({ ...form, folio: e.target.value })} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nombre">Nombre</Label>
                <Input id="nombre" required value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="apPat">Apellido paterno</Label>
                <Input id="apPat" required value={form.apellidoPaterno}
                  onChange={(e) => setForm({ ...form, apellidoPaterno: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="apMat">Apellido materno</Label>
                <Input id="apMat" value={form.apellidoMaterno}
                  onChange={(e) => setForm({ ...form, apellidoMaterno: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="tel">Teléfono</Label>
                <Input id="tel" value={form.telefono}
                  onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
              </div>
            </div>
            <div>
              <Label htmlFor="correo">Correo</Label>
              <Input id="correo" type="email" value={form.correo}
                onChange={(e) => setForm({ ...form, correo: e.target.value })} />
            </div>
            {editando && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.activo}
                  onChange={(e) => setForm({ ...form, activo: e.target.checked })} />
                Socio activo
              </label>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={guardando}>
                {guardando && <Loader2 className="h-4 w-4 animate-spin" />}
                {editando ? "Guardar" : "Registrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
