"use client";

import { createContext, useContext, useRef, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileCheck2, FileText, LayoutDashboard, LogOut, PanelLeftClose, PanelLeftOpen, UserRound, UsersRound } from "lucide-react";
import { ActionTooltip } from "@/components/ui/action-tooltip";
import { Button } from "@/components/ui/button";
import { PendingSkeleton, Skeleton } from "@/components/ui/skeleton";
import { hasPermission, type AppRole } from "@/lib/auth/authorization";
import { createLogoutRequest, isLogoutSuccessful, LOGOUT_ENDPOINT } from "@/lib/auth/logout-contract";

const navItems = [
  { label: "Inicio", href: "/", icon: LayoutDashboard },
  { label: "Nombramientos", href: "/nombramientos", icon: UsersRound },
  { label: "Declaraciones", href: "/declaraciones", icon: FileCheck2 },
  { label: "Reportes", href: "/reportes", icon: FileText },
];

const RoleContext = createContext<AppRole | null>(null);

export function useAppRole() {
  return useContext(RoleContext);
}

type SessionUser = {
  id: string;
  isAdmin: boolean;
  role: AppRole | null;
  profile?: {
    displayName: string | null;
    curpMasked: string | null;
  };
};

function formatUserId(value: string): string {
  if (value.length <= 12) return value;
  return value.slice(0, 8) + "…" + value.slice(-4);
}

export function AppShell({ children, role, user }: { children: ReactNode; role: AppRole | null; user?: SessionUser }) {
  const router = useRouter();
  const pathname = usePathname();
  const logoutSubmittingRef = useRef(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const sidebarLabel = sidebarCollapsed ? "Expandir menú lateral" : "Contraer menú lateral";
  const SidebarIcon = sidebarCollapsed ? PanelLeftOpen : PanelLeftClose;
  const itemAlignment = sidebarCollapsed ? "justify-center px-0" : "justify-start gap-3 px-3";

  async function handleLogout(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (logoutSubmittingRef.current) return;
    logoutSubmittingRef.current = true;
    setIsLoggingOut(true);
    setLogoutError("");
    try {
      const response = await fetch(LOGOUT_ENDPOINT, createLogoutRequest());
      let payload: { success?: unknown } | null = null;
      try { payload = (await response.json()) as { success?: unknown }; } catch { payload = null; }
      if (!isLogoutSuccessful(response.ok, payload)) {
        setLogoutError("No se pudo cerrar la sesión. Intenta de nuevo.");
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setLogoutError("No se pudo conectar con el servicio. Intenta de nuevo.");
    } finally {
      logoutSubmittingRef.current = false;
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f8fa] text-slate-900 lg:flex-row">
      <aside className={`flex w-full shrink-0 flex-col bg-[#202833] text-white lg:min-h-screen ${sidebarCollapsed ? "lg:w-[76px]" : "lg:w-[252px]"}`}>
        <div className={`flex items-center gap-3 border-b border-white/10 px-5 py-4 ${sidebarCollapsed ? "lg:flex-col lg:px-3" : "lg:px-4 lg:py-6"}`}>
          <div aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#a82732] text-sm font-bold tracking-wide">CN</div>
          <div className={sidebarCollapsed ? "lg:sr-only" : ""}><p className="text-sm font-semibold leading-tight">Control de</p><p className="text-sm font-semibold leading-tight">Nombramientos</p></div>
          <ActionTooltip label={sidebarLabel} side="right">
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              aria-expanded={!sidebarCollapsed}
              aria-controls="workspace-sidebar-content"
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
              className={`ml-auto rounded-md text-slate-200 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white ${sidebarCollapsed ? "lg:ml-0" : ""}`}
            >
              <SidebarIcon aria-hidden="true" className="size-5" />
            </Button>
          </ActionTooltip>
        </div>
        <div id="workspace-sidebar-content" className={`flex-1 flex-col ${sidebarCollapsed ? "hidden lg:flex" : "flex"}`}>
          <nav aria-label="Navegación principal" className={`flex gap-1 overflow-x-auto px-3 py-3 lg:flex-col lg:overflow-visible lg:py-6 ${sidebarCollapsed ? "lg:px-3" : "lg:px-4"}`}>
            {!sidebarCollapsed && <p className="hidden px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 lg:block">Menú principal</p>}
            {navItems.map(({ label, href, icon: Icon }) => {
              const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
              return (
                <ActionTooltip key={href} label={label} side="right" disabled={!sidebarCollapsed}>
                  <Link href={href} aria-current={active ? "page" : undefined} className={`flex min-h-10 shrink-0 items-center rounded-md text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${itemAlignment} ${active ? "bg-white/10 font-medium text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>
                    <Icon aria-hidden="true" className={`size-[18px] shrink-0 ${active ? "text-red-300" : "text-slate-400"}`} />
                    <span className={sidebarCollapsed ? "sr-only" : ""}>{label}</span>
                  </Link>
                </ActionTooltip>
              );
            })}
          </nav>
          <div className={`px-3 pb-3 ${sidebarCollapsed ? "lg:px-3" : "lg:px-4"}`}>
            {hasPermission(role ?? "auditor", "nombramientos", "create") && (
              <ActionTooltip label="Registrar nombramiento" side="right" disabled={!sidebarCollapsed}>
                <Link href="/captura-nombramiento" className={`mb-2 flex min-h-10 items-center rounded-md bg-[#a82732] text-sm font-medium text-white hover:bg-[#8e202a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${itemAlignment}`}>
                  <UsersRound aria-hidden="true" className="size-4 shrink-0" /><span className={sidebarCollapsed ? "sr-only" : ""}>Registrar nombramiento</span>
                </Link>
              </ActionTooltip>
            )}
            {hasPermission(role ?? "auditor", "declaraciones", "create") && (
              <ActionTooltip label="Registrar declaración" side="right" disabled={!sidebarCollapsed}>
                <Link href="/captura-declaracion" className={`mb-2 flex min-h-10 items-center rounded-md bg-white/5 text-sm text-slate-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${itemAlignment}`}>
                  <FileCheck2 aria-hidden="true" className="size-4 shrink-0" /><span className={sidebarCollapsed ? "sr-only" : ""}>Registrar declaración</span>
                </Link>
              </ActionTooltip>
            )}
            <ActionTooltip label={isLoggingOut ? "Cerrando sesión…" : "Cerrar sesión"} side="right" disabled={!sidebarCollapsed || isLoggingOut}>
              <Button type="button" onClick={handleLogout} disabled={isLoggingOut} aria-busy={isLoggingOut} className={`h-10 w-full rounded-md bg-white/5 text-sm text-slate-200 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white ${itemAlignment}`}>
                {isLoggingOut ? (
                  sidebarCollapsed ? <><Skeleton className="size-4 bg-white/30" /><span className="sr-only">Cerrando sesión…</span></> : <PendingSkeleton message="Cerrando sesión…" />
                ) : (
                  <><LogOut aria-hidden="true" className="size-4" /><span className={sidebarCollapsed ? "sr-only" : ""}>Cerrar sesión</span></>
                )}
              </Button>
            </ActionTooltip>
            {logoutError && <p role="alert" aria-live="polite" className="mt-2 px-2 text-xs text-red-200">{logoutError}</p>}
          </div>

          {user && !sidebarCollapsed && <div className="px-3 pb-4 lg:px-4">
            <section aria-label="Información de usuario" className="rounded-md bg-white/5 p-3 ring-1 ring-white/10">
              <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                <UserRound aria-hidden="true" className="size-3 text-slate-400" />Usuario
              </p>
              <p className="mt-2 text-sm font-medium text-white">{user.profile?.displayName ?? "Sin nombre"}</p>
              <p className="mt-1 text-xs text-slate-300">Rol: {user.role ?? "Sin rol"}</p>
              {user.profile?.curpMasked && <p className="mt-1 text-xs text-slate-300">CURP: {user.profile.curpMasked}</p>}
              <p className="mt-1 text-xs text-slate-500">ID: {formatUserId(user.id)}</p>
            </section>
          </div>}
          {!sidebarCollapsed && <div className="mt-auto hidden border-t border-white/10 px-6 py-5 lg:block"><p className="text-xs text-slate-400">Sistema de gestión institucional</p><p className="mt-1 text-xs text-slate-500">Versión 1.0</p></div>}
        </div>
      </aside>
      <RoleContext.Provider value={role}><main className="min-w-0 flex-1">{children}</main></RoleContext.Provider>
    </div>
  );
}
