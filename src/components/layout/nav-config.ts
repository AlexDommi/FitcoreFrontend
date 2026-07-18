import {
  LayoutDashboard,
  Users,
  ClipboardList,
  Tag,
  Ticket,
  UserCog,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Permiso requerido para ver el enlace (undefined = visible para todos los autenticados). */
  permiso?: string;
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, permiso: "Dashboard.Ver" },
  { label: "Socios", href: "/socios", icon: Users },
  { label: "Planes", href: "/planes", icon: ClipboardList },
  { label: "Promociones", href: "/promociones", icon: Tag },
  { label: "Inscripciones", href: "/inscripciones", icon: Ticket, permiso: "Inscripciones.Ver" },
  { label: "Usuarios", href: "/usuarios", icon: UserCog, permiso: "Usuarios.Ver" },
  { label: "Roles", href: "/roles", icon: ShieldCheck, permiso: "Roles.Ver" },
];
