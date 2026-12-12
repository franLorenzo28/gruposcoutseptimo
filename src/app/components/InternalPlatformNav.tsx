import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  BellRing,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  FolderOpen,
  Images,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  Shield,
  Upload,
  User2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import ThemeToggle from "@/components/ThemeToggle";
import UserAvatar from "@/components/UserAvatar";
import { cn } from "@/lib/utils";
import { useMemberAuth } from "@/context/MemberAuthContext";
import { useNotifications } from "@/context/Notifications";
import { NotificationsPopover } from "@/components/layout/NotificationsPanel";
import { useScrolledHeader } from "@/hooks/useScrolledHeader";
import { supabase } from "@/integrations/supabase/client";
import { isLocalBackend, resetLocalBackendAuth } from "@/lib/backend";
import logoImage from "@/assets/grupo-scout-logo.png";

interface InternalNavLink {
  to: string;
  label: string;
  icon: React.ElementType;
  description?: string;
}

interface InternalNavSection {
  label: string;
  links: InternalNavLink[];
}

const primaryLinks: InternalNavLink[] = [
  { to: "/interno/dashboard", label: "Inicio", icon: LayoutDashboard },
  { to: "/interno/usuarios", label: "Comunidad", icon: User2 },
  { to: "/interno/mensajes", label: "Mensajes", icon: MessageCircle },
  { to: "/interno/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/interno/anuncios", label: "Anuncios", icon: BellRing },
];

const resourceLinks: InternalNavLink[] = [
  { to: "/interno/documentos", label: "Documentos", icon: FolderOpen, description: "Material institucional" },
  { to: "/interno/galeria", label: "Galería", icon: Images, description: "Fotos de la comunidad" },
  { to: "/interno/subidas", label: "Progresión personal", icon: Upload, description: "Archivos de Pioneros y Rovers" },
  { to: "/interno/narrativas", label: "Narrativas", icon: BookOpen, description: "Memoria e identidad" },
  { to: "/interno/planificacion", label: "Planificación", icon: CalendarCheck, description: "Ciclo de programa" },
  { to: "/interno/biblioteca", label: "Biblioteca", icon: Library, description: "Recursos pedagógicos" },
  { to: "/interno/formularios", label: "Formularios", icon: ClipboardList, description: "Fichas y autorizaciones" },
  { to: "/interno/configuracion", label: "Configuración", icon: Settings, description: "Perfil y preferencias" },
];

const mobileSections: InternalNavSection[] = [
  { label: "Comunidad", links: primaryLinks },
  { label: "Recursos y gestión", links: resourceLinks },
];

const allLinks = [...primaryLinks, ...resourceLinks];

export function InternalPlatformNav() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const isScrolled = useScrolledHeader();
  const { isAuthenticated, session, logout } = useMemberAuth();
  const {
    notifications,
    unreadCount,
    markAllRead,
    markRead,
    removeNotification,
    loadMore,
    hasMore,
    loadingMore,
    resolvedActions,
    resolveFollowRequest,
  } = useNotifications();

  const handleLogout = useCallback(async () => {
    if (isLocalBackend()) {
      await fetch(`${import.meta.env.VITE_API_BASE || "http://localhost:4000"}/v1/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("grupo7_local_access_token") || ""}`,
        },
      }).catch(() => undefined);
      resetLocalBackendAuth();
    } else {
      await supabase.auth.signOut();
    }
    logout();
  }, [logout]);

  useEffect(() => setIsMobileMenuOpen(false), [location.pathname]);

  const isActive = useCallback(
    (path: string) => location.pathname === path || location.pathname.startsWith(`${path}/`),
    [location.pathname],
  );

  const currentLabel = useMemo(
    () => allLinks.find((link) => isActive(link.to))?.label ?? "Plataforma interna",
    [isActive],
  );

  return (
    <>
      <nav aria-label="Navegación de la plataforma interna" className={cn("ng-internal-nav", isScrolled && "ng-internal-nav-scrolled")}>
        <aside className="ng-internal-rail">
          <Link to="/interno/dashboard" className="ng-internal-brand" aria-label="Plataforma interna, ir al dashboard">
            <span className="ng-internal-brand-mark"><img src={logoImage} alt="" loading="eager" decoding="async" /></span>
            <span><strong>Grupo Scout Séptimo</strong><small>Espacio de miembros</small></span>
          </Link>
          <div className="ng-internal-rail-scroll">
            <p className="ng-internal-nav-heading">Comunidad</p>
            <div className="ng-internal-nav-list">
              {primaryLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.to);
                return <Link key={link.to} to={link.to} aria-current={active ? "page" : undefined} className={cn("ng-internal-nav-link", active && "is-active")}><Icon aria-hidden="true" /><span>{link.label}</span></Link>;
              })}
            </div>
            <p className="ng-internal-nav-heading ng-internal-nav-heading-spaced">Herramientas</p>
            <div className="ng-internal-nav-list">
              {resourceLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.to);
                return <Link key={link.to} to={link.to} aria-current={active ? "page" : undefined} className={cn("ng-internal-nav-link ng-internal-resource-link", active && "is-active")}><Icon aria-hidden="true" /><span>{link.label}{link.description ? <small>{link.description}</small> : null}</span></Link>;
              })}
            </div>
          </div>
          <div className="ng-internal-rail-bottom">
            <div className="ng-internal-rail-shortcuts">
              <Link to="/" aria-label="Volver al sitio público"><ArrowLeft aria-hidden="true" /><span>Sitio público</span></Link>
              <Link to="/admin" aria-label="Abrir panel administrativo"><Shield aria-hidden="true" /><span>Administración</span></Link>
            </div>
            <div className="ng-internal-rail-account">
              <span className="ng-internal-theme-control"><ThemeToggle /></span>
              {isAuthenticated ? <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><button className="ng-internal-account-trigger" aria-label={`Cuenta de ${session?.nombre || "Usuario"}`}><UserAvatar userName={session?.nombre} size="sm" /><span className="ng-internal-account-name">{session?.nombre || "Usuario"}</span><ChevronDown aria-hidden="true" /></button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end" sideOffset={12} collisionPadding={16} className="w-64 rounded-2xl p-2">
                    <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3"><UserAvatar userName={session?.nombre} size="sm" /><div className="min-w-0"><p className="truncate text-sm font-bold">{session?.nombre || "Usuario"}</p><p className="truncate text-xs text-muted-foreground">{session?.rama ? `Rama: ${session.rama}` : "Miembro"}</p></div></div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild><Link to="/interno/perfil" className="cursor-pointer rounded-xl"><User2 className="mr-2 h-4 w-4" />Ver perfil</Link></DropdownMenuItem>
                    <DropdownMenuItem asChild><Link to="/interno/configuracion" className="cursor-pointer rounded-xl"><Settings className="mr-2 h-4 w-4" />Configuración</Link></DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="cursor-pointer rounded-xl text-destructive focus:text-destructive"><LogOut className="mr-2 h-4 w-4" />Cerrar sesión</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </> : null}
            </div>
          </div>
        </aside>
        <div className="ng-internal-topbar">
          <div className="ng-internal-topbar-context"><span>Plataforma interna</span><strong>{currentLabel}</strong></div>
          <div className="ng-internal-topbar-actions">
            {isAuthenticated ? <NotificationsPopover notifications={notifications} unreadCount={unreadCount} hasMore={hasMore} loadingMore={loadingMore} onMarkAllRead={markAllRead} onMarkRead={markRead} onRemove={removeNotification} onLoadMore={loadMore} resolvedActions={resolvedActions} onResolveRequest={resolveFollowRequest} align="end"><Button variant="ghost" size="icon" className="ng-internal-icon-button relative" aria-label="Notificaciones"><BellRing aria-hidden="true" />{unreadCount > 0 ? <span className="ng-internal-notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span> : null}</Button></NotificationsPopover> : null}
            <span className="ng-internal-mobile-theme"><ThemeToggle /></span>
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild><Button variant="ghost" size="icon" className="ng-internal-menu-trigger" aria-label="Abrir menú" aria-expanded={isMobileMenuOpen} aria-controls="internal-mobile-navigation"><Menu aria-hidden="true" /></Button></SheetTrigger>
              <SheetContent side="right" className="ng-internal-mobile-sheet">
                <div className="ng-internal-sheet-heading"><SheetHeader className="text-left"><div className="mb-4 flex items-center gap-3"><img src={logoImage} alt="" /><div><p>Área de miembros</p><span>{session?.nombre || "Grupo Scout Séptimo"}</span></div></div><SheetTitle className="text-left text-2xl">{currentLabel}</SheetTitle><SheetDescription className="text-left">Organizá la vida del grupo desde cualquier dispositivo.</SheetDescription></SheetHeader></div>
                <div id="internal-mobile-navigation" className="ng-internal-mobile-links">
                  {mobileSections.map((section) => <section key={section.label} className="ng-internal-mobile-section"><h2>{section.label}</h2><div>{section.links.map((link) => { const Icon = link.icon; const active = isActive(link.to); return <Link key={link.to} to={link.to} aria-current={active ? "page" : undefined} className={cn("ng-internal-mobile-link", active && "is-active")}><Icon aria-hidden="true" /><span>{link.label}</span><ArrowLeft className="ng-internal-mobile-link-mark" aria-hidden="true" /></Link>; })}</div></section>)}
                  {isAuthenticated ? <section className="ng-internal-mobile-section"><h2>Mi cuenta</h2><div><Link to="/interno/perfil" className="ng-internal-mobile-link"><User2 aria-hidden="true" /><span>Ver perfil</span></Link><Link to="/interno/configuracion" className="ng-internal-mobile-link"><Settings aria-hidden="true" /><span>Configuración</span></Link></div></section> : null}
                </div>
                <div className="ng-internal-mobile-footer"><Button asChild variant="outline"><Link to="/"><ArrowLeft aria-hidden="true" />Sitio</Link></Button><Button asChild variant="outline"><Link to="/admin"><Shield aria-hidden="true" />Admin</Link></Button><Button variant="outline" className="text-destructive" onClick={handleLogout}><LogOut aria-hidden="true" />Salir</Button></div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>
      <div className="ng-internal-nav-spacer" aria-hidden="true" />
    </>
  );
}
