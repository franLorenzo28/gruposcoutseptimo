import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const adminLinks = [
  ["Resumen", "/admin"],
  ["Usuarios", "/admin/usuarios"],
  ["Solicitudes", "/admin/solicitudes"],
  ["Grupos", "/admin/grupos"],
  ["Eventos", "/admin/eventos"],
  ["Mensajes", "/admin/mensajes"],
  ["Páginas", "/admin/paginas"],
] as const;

export function AdminPlatformNav() {
  const location = useLocation();

  return (
    <header className="ng-admin-nav sticky top-0 z-50 border-b border-border bg-scout-black text-white">
      <div className="mx-auto flex w-full max-w-[1520px] items-center justify-between gap-4 px-4 py-3 sm:px-8 lg:px-12">
        <div className="flex items-center gap-2 min-w-0">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-sm bg-scout-red text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold uppercase leading-tight tracking-[.16em] text-white/65">
              Séptimo · Operaciones
            </p>
            <p className="truncate font-display text-lg font-bold leading-tight text-white sm:text-xl">
              Administración
            </p>
          </div>
        </div>

        <Button asChild variant="outline" size="sm" className="shrink-0 border-white/35 text-white hover:border-scout-yellow hover:bg-white/10 hover:text-white">
          <Link to="/interno">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Volver al interno</span>
          </Link>
        </Button>
      </div>
      <nav aria-label="Secciones administrativas" className="ng-admin-nav__chapters mx-auto flex w-full max-w-[1520px] gap-0 overflow-x-auto px-4 sm:px-8 lg:px-12">
        {adminLinks.map(([label, path], index) => {
          const active = path === "/admin"
            ? location.pathname === path
            : location.pathname.startsWith(path);
          return (
            <Link
              key={path}
              to={path}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 shrink-0 items-center gap-2 border-b-2 border-transparent px-4 text-xs font-bold text-white/65 transition-colors hover:text-white",
                active && "border-scout-yellow text-white",
              )}
            >
              <span className="font-mono text-[10px] text-scout-yellow/80">{String(index + 1).padStart(2, "0")}</span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
