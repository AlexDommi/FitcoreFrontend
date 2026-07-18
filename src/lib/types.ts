export type SessionUser = {
  nombreUsuario: string;
  nombreCompleto: string;
  roles: string[];
  permisos: string[];
};

export type Plan = {
  planId: number;
  nombre: string;
  descripcion: string | null;
  duracionDias: number;
  precio: number;
  activo: boolean;
};

export type Socio = {
  socioId: number;
  folio: string;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  correo: string | null;
  telefono: string | null;
  fechaNacimiento: string | null;
  sexo: string | null;
  activo: boolean;
};

export type TipoDescuento = 1 | 2; // 1=Porcentaje, 2=MontoFijo

export type Promocion = {
  promocionId: number;
  codigo: string | null;
  nombre: string;
  tipoDescuento: TipoDescuento;
  valorDescuento: number;
  fechaInicio: string;
  fechaFin: string;
  maxUsosPorSocio: number | null;
  requiereAutorizacion: boolean;
  activo: boolean;
};

export type PromocionAplicada = {
  promocionId: number;
  nombre: string;
  montoDescontado: number;
};

export type Inscripcion = {
  inscripcionId: number;
  socioId: number;
  socio: string;
  planId: number;
  plan: string;
  fechaInicio: string;
  fechaFin: string;
  precioBase: number;
  totalDescuento: number;
  precioFinal: number;
  estatus: string;
  promociones: PromocionAplicada[];
};

export type Usuario = {
  usuarioId: number;
  nombreUsuario: string;
  correo: string;
  nombreCompleto: string;
  activo: boolean;
  roles: string[];
};

export type Permiso = {
  permisoId: number;
  modulo: string;
  accion: string;
  codigo: string;
  descripcion: string | null;
};

export type Rol = {
  rolId: number;
  nombre: string;
  descripcion: string | null;
  permisos: string[];
  permisosIds: number[];
};

export type UsuarioDetalle = {
  usuarioId: number;
  nombreUsuario: string;
  correo: string;
  nombreCompleto: string;
  activo: boolean;
  roles: string[];
  rolesIds: number[];
  permisosIds: number[];
};

export type DashboardResumen = {
  sociosActivos: number;
  inscripcionesActivas: number;
  inscripcionesPorVencer7Dias: number;
  ingresosMesActual: number;
  inscripcionesMesActual: number;
};

export type IngresoPorDia = { fecha: string; total: number; cantidadPagos: number };
export type ReporteIngresos = {
  desde: string;
  hasta: string;
  totalGeneral: number;
  dias: IngresoPorDia[];
};
export type PlanVendido = { planId: number; plan: string; cantidad: number; ingresoTotal: number };
export type InscripcionPorVencer = {
  inscripcionId: number;
  socioId: number;
  socio: string;
  plan: string;
  fechaFin: string;
  diasRestantes: number;
};
