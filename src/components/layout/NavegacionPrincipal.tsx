import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Archive,
  Building,
  Calendar,
  ChevronDown,
  Compass,
  History,
  Home,
  Hammer,
  Mail,
  Menu,
  Settings,
  Shield,
  Sparkles,
  UserRound,
  LogOut,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import ThemeToggle from "@/components/ThemeToggle";
import PublicLanguageSwitcher from "@/components/layout/PublicLanguageSwitcher";
import { cn } from "@/lib/utils";
import { useScrolledHeader } from "@/hooks/useScrolledHeader";
import logoImage from "@/assets/grupo-scout-logo.png";
import { useSupabaseUser } from "@/providers/AppProviders";
import { apiFetch, isLocalBackend, resetLocalBackendAuth } from "@/lib/backend";
import { supabase } from "@/integrations/supabase/client";
import { clearMemberSession } from "@/lib/member-auth";

interface NavLink {
  name: string;
  path: string;
  icon: React.ElementType;
  description?: string;
}

interface NavSection {
  label: string;
  links: NavLink[];
}

const mainLinks: NavLink[] = [
  { name: "Inicio", path: "/", icon: Home },
  { name: "Historia", path: "/historia", icon: History },
  { name: "BAUEN", path: "/bauen", icon: Hammer },
  { name: "Unidades", path: "/#unidades", icon: Compass },
  { name: "Eventos", path: "/eventos", icon: Calendar },
  { name: "Contacto", path: "/contacto", icon: Mail },
];

const exploreSections: NavSection[] = [
  {
    label: "Archivo y memoria",
    links: [
      { name: "Movimiento Scout", path: "/movimiento-scout", icon: Shield, description: "Nuestro método educativo" },
      { name: "Archivo", path: "/archivo", icon: Archive, description: "Historia documentada del grupo" },
      { name: "Scoutpedia", path: "/archivo/scoutpedia", icon: Compass, description: "Conocimiento y método scout" },
      { name: "Locales", path: "/archivo/locales", icon: Building, description: "Los espacios que habitamos" },
    ],
  },
  {
    label: "Comunidad",
    links: [
      { name: "Plataforma interna", path: "/interno", icon: Settings, description: "Acceso para miembros" },
    ],
  },
];

const mobileSections: NavSection[] = [
  { label: "Conocer el grupo", links: mainLinks },
  { label: "Explorar", links: exploreSections[0]!.links },
];

export default function Navigation() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useSupabaseUser();
  const isScrolled = useScrolledHeader();

  const logout = async () => {
    if (isLocalBackend()) {
      try { await apiFetch("/v1/auth/logout", { method: "POST" }); }
      catch { /* Local session may already be expired. */ }
      finally { resetLocalBackendAuth(); }
    } else await supabase.auth.signOut();
    clearMemberSession();
    navigate("/");
  };

  useEffect(() => setIsMobileMenuOpen(false), [location.pathname, location.hash]);

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    if (path === "/historia" && location.pathname === "/linea-temporal") return true;
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const exploreActive = exploreSections.some((section) =>
    section.links.some((link) => isActive(link.path)),
  );

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50">
        <nav
          aria-label="Navegación principal"
          className={cn("ng-nav pointer-events-auto mx-auto max-w-[1480px] overflow-visible", isScrolled && "ng-nav-scrolled")}
        >
          <div className="ng-nav-inner relative flex h-14 items-center gap-3 px-3 sm:h-16 sm:px-4 lg:px-5">

            <Link
              to="/"
              className="ng-nav-brand group flex min-w-0 shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Grupo Scout Séptimo, ir al inicio"
            >
              <span className="ng-nav-mark relative grid h-10 w-10 shrink-0 place-items-center sm:h-11 sm:w-11">
                <img
                  src={logoImage}
                  alt=""
                  className="ng-nav-logo h-9 w-9 object-contain sm:h-10 sm:w-10"
                  width={48}
                  height={48}
                  loading="eager"
                  decoding="async"
                />
              </span>
              <span className="ng-nav-brand-copy hidden min-w-0 min-[1180px]:block">
                <span className="ng-nav-name block truncate font-bold leading-tight text-foreground">Grupo Scout Séptimo</span>
                <span className="ng-nav-place mt-0.5 block text-[10px] font-semibold text-muted-foreground">
                  Montevideo, desde 1964
                </span>
              </span>
            </Link>

            <div className="ng-nav-links hidden min-w-0 flex-1 items-center justify-center min-[1180px]:flex">
              <div className="ng-nav-links-track flex items-center gap-0.5">
                {mainLinks.map((link) => {
                  const Icon = link.icon;
                  const active = isActive(link.path);
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "ng-nav-link relative inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                        active && "bg-background text-foreground shadow-sm",
                      )}
                    >
                      <Icon className={cn("h-3.5 w-3.5", active && "text-primary")} />
                      <span>{link.name}</span>
                      {active ? <span className="absolute inset-x-3 -bottom-1 h-0.5 rounded-full bg-primary" aria-hidden="true" /> : null}
                    </Link>
                  );
                })}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn(
                        "ng-nav-link h-9 rounded-xl px-3 text-xs text-muted-foreground hover:bg-background/80 hover:text-foreground",
                        exploreActive && "bg-background text-foreground",
                      )}
                    >
                      <Sparkles className={cn("h-3.5 w-3.5", exploreActive && "text-secondary")} />
                      Explorar
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" sideOffset={12} className="ng-explore-menu w-72 p-2">
                    {exploreSections.map((section, sectionIndex) => (
                      <div key={section.label}>
                        {sectionIndex > 0 ? <DropdownMenuSeparator /> : null}
                        <DropdownMenuLabel className="ng-explore-label px-2 pb-1 pt-2 text-xs text-muted-foreground">
                          {section.label}
                        </DropdownMenuLabel>
                        {section.links.map((link) => {
                          const Icon = link.icon;
                          return (
                            <DropdownMenuItem key={link.path} asChild>
                              <Link
                                to={link.path}
                                className={cn(
                                  "ng-explore-link flex cursor-pointer items-start gap-3 px-3 py-2.5",
                                  isActive(link.path) && "bg-primary/10 text-primary",
                                )}
                              >
                                <span className="mt-0.5 rounded-lg bg-muted p-1.5 text-foreground"><Icon className="h-4 w-4" /></span>
                                <span><span className="block text-sm font-semibold">{link.name}</span><span className="block text-xs text-muted-foreground">{link.description}</span></span>
                              </Link>
                            </DropdownMenuItem>
                          );
                        })}
                      </div>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className="ng-nav-actions ml-auto hidden shrink-0 items-center gap-2 min-[1180px]:flex">
              <PublicLanguageSwitcher />
              {user ? <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="h-10 rounded-xl"><UserRound className="h-4 w-4" />Mi perfil</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl">
                  <DropdownMenuItem asChild><Link to="/mi-perfil">Editar perfil</Link></DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void logout()}><LogOut className="mr-2 h-4 w-4" />Cerrar sesión</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu> : <Button asChild size="sm" variant="outline" className="h-10 rounded-xl"><Link to={{ pathname: location.pathname, search: "?auth=login" }}><UserRound className="h-4 w-4" />Ingresar</Link></Button>}
              <Button asChild size="sm" className="h-10 rounded-xl px-4 shadow-[0_8px_24px_-10px_hsl(var(--primary))]">
                <Link to="/interno"><Shield className="h-4 w-4" />Plataforma interna</Link>
              </Button>
              <span className="ng-nav-theme-toggle grid h-10 w-10 place-items-center">
                <ThemeToggle />
              </span>
            </div>

            <div className="ng-nav-mobile-actions ml-auto flex items-center gap-1.5 min-[1180px]:hidden">
              <PublicLanguageSwitcher />
              <span className="ng-nav-theme-toggle grid h-10 w-10 place-items-center">
                <ThemeToggle />
              </span>
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="ng-nav-menu-button h-10 w-10"
                    aria-label="Abrir menú"
                    aria-expanded={isMobileMenuOpen}
                    aria-controls="public-mobile-navigation"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="ng-mobile-panel flex h-[100dvh] w-[90vw] max-w-sm flex-col overflow-x-clip border-l-border/60 p-0">
                  <div className="ng-mobile-panel__head shrink-0 px-6 pb-6 pt-7">
                    <SheetHeader className="text-left">
                      <div className="ng-mobile-panel__brand mb-3 flex items-center gap-3">
                        <img src={logoImage} alt="" className="h-11 w-11 object-contain" />
                        <span className="text-sm font-semibold text-secondary">Siempre listos</span>
                      </div>
                      <SheetTitle className="ng-mobile-panel__title text-left text-2xl">Explorá el Séptimo</SheetTitle>
                      <SheetDescription className="ng-mobile-panel__description text-left">Historia, actividades y comunidad scout en un solo lugar.</SheetDescription>
                    </SheetHeader>
                  </div>
                  <div id="public-mobile-navigation" className="ng-mobile-panel__links min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5">
                    {mobileSections.map((section) => (
                      <section key={section.label} className="mb-6 last:mb-0">
                        <p className="mb-2 px-3 text-xs font-semibold text-muted-foreground">{section.label}</p>
                        <div className="space-y-1">
                          {section.links.map((link) => {
                            const Icon = link.icon;
                            const active = isActive(link.path);
                            return (
                              <Link
                                key={link.path}
                                to={link.path}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                  "ng-mobile-link",
                                  "flex min-h-12 items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-sm font-semibold text-foreground",
                                  "hover:border-border/70 hover:bg-muted/60",
                                  active && "border-primary/20 bg-primary/10 text-primary",
                                )}
                              >
                                <span className={cn("grid h-8 w-8 place-items-center rounded-lg bg-muted", active && "bg-primary text-primary-foreground")}><Icon className="h-4 w-4" /></span>
                                <span>{link.name}</span>
                              </Link>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                  <div className="ng-mobile-panel__foot shrink-0 border-t bg-background/95 p-4">
                    {user ? <div className="mb-3 grid grid-cols-2 gap-2">
                      <Button asChild variant="outline"><Link to="/mi-perfil" onClick={() => setIsMobileMenuOpen(false)}>Mi perfil</Link></Button>
                      <Button variant="outline" onClick={() => { setIsMobileMenuOpen(false); void logout(); }}>Salir</Button>
                    </div> : <Button asChild variant="outline" className="mb-3 h-12 w-full rounded-xl"><Link to={{ pathname: location.pathname, search: "?auth=login" }} onClick={() => setIsMobileMenuOpen(false)}>Ingresar / Crear cuenta</Link></Button>}
                    <Button asChild className="h-12 w-full rounded-xl"><Link to="/interno"><Shield className="h-4 w-4" />Entrar a la plataforma</Link></Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </nav>
      </div>
      <div className="h-[4.5rem] sm:h-[5.25rem]" aria-hidden="true" />
    </>
  );
}
