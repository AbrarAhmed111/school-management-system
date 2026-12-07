"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronsLeft, ChevronsRight, Globe, LogOut, Menu as MenuIcon, Moon, Repeat, Search, Sun, X, CheckCheck } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { setCommand, setLanguage, setMobileNav, setTheme, toggleSidebar } from "@/store/slices/uiSlice";
import { signOut, switchRole } from "@/store/slices/authSlice";
import { adminNavFor, PARENT_NAV, PLATFORM_NAV, STUDENT_NAV, TEACHER_NAV, type NavGroup, type NavItem } from "@/lib/nav";
import { homeForRole, portalForRole, ROLE_LABEL } from "@/lib/auth/demo-users";
import type { Portal, Role } from "@/lib/data/types";
import { Crest } from "@/components/site/site-chrome";
import { Avatar, Badge, Kbd } from "@/components/ui/primitives";
import { Menu, MenuItem } from "@/components/ui/overlays";
import { CommandBar } from "./command-bar";
import { MaintenanceBanner } from "./maintenance-banner";
import { ThemeScope } from "@/components/site/theme-scope";
import { cn } from "@/lib/utils";
import { SCHOOL } from "@/lib/data/seed";

const NOTIFICATIONS = [
  { t: "3 leave requests need approval", m: "HR · 10 min ago", unread: true },
  { t: "Receipt C2-003871 reversal requested", m: "Finance · 1 h ago", unread: true },
  { t: "7-B attendance not yet marked", m: "Attendance · 9:00 AM", unread: true },
  { t: "December challans generated (1,489)", m: "Bulk job · yesterday", unread: false },
  { t: "Mid-term date sheet published", m: "Exams · 2 days ago", unread: false },
];

export function AppShell({ portal, children }: { portal: Portal; children: ReactNode }) {
  const { user, hydrated } = useAppSelector((s) => s.auth);
  const ui = useAppSelector((s) => s.ui);
  const enabled = useAppSelector((s) => s.config.enabled);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (hydrated && !user) router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (hydrated && user && portalForRole(user.activeRole) !== portal) router.replace(homeForRole(user.activeRole));
  }, [hydrated, user, portal, path, router]);

  useEffect(() => {
    dispatch(setMobileNav(false));
  }, [path, dispatch]);

  const groups: NavGroup[] = useMemo(() => {
    if (!user) return [];
    if (portal === "admin") return adminNavFor(user.activeRole, enabled);
    const list = portal === "teacher" ? TEACHER_NAV : portal === "parent" ? PARENT_NAV : portal === "student" ? STUDENT_NAV : PLATFORM_NAV;
    return [{ label: portal === "platform" ? "Platform console" : "Menu", items: list.filter((i) => !i.feature || enabled[i.feature] !== false) }];
  }, [user, portal, enabled]);

  if (!hydrated || !user)
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Crest className="h-12 w-11 animate-pulse" />
      </div>
    );

  const collapsed = ui.sidebarCollapsed && portal === "admin";
  const mobileTabs = portal !== "admin" && portal !== "platform";

  const doSignOut = () => {
    dispatch(signOut());
    document.cookie = "smis_role=; path=/; max-age=0";
    router.replace("/login");
  };

  const changeRole = (r: Role) => {
    dispatch(switchRole(r));
    document.cookie = `smis_role=${r}; path=/; max-age=${60 * 60 * 12}; samesite=lax`;
    router.push(homeForRole(r));
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar — desktop */}
      <aside className={cn("no-print fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-white/5 bg-ink-900 text-white transition-[width] duration-300 lg:flex", collapsed ? "w-[76px]" : "w-[264px]")}>
        <SidebarBody groups={groups} collapsed={collapsed} portal={portal} path={path} />
        {portal === "admin" && (
          <button onClick={() => dispatch(toggleSidebar())} className="mx-3 mb-3 flex items-center justify-center gap-2 rounded-xl py-2 text-xs text-white/50 transition hover:bg-white/5 hover:text-white" aria-label="Toggle sidebar">
            {collapsed ? <ChevronsRight className="size-4" /> : (<><ChevronsLeft className="size-4" /> Collapse</>)}
          </button>
        )}
      </aside>

      {/* Sidebar — mobile drawer */}
      <AnimatePresence>
        {ui.mobileNavOpen && (
          <div className="fixed inset-0 z-[70] lg:hidden">
            <motion.div className="absolute inset-0 bg-ink-900/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => dispatch(setMobileNav(false))} />
            <motion.aside initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: "spring", stiffness: 380, damping: 38 }} className="absolute inset-y-0 left-0 flex w-[280px] flex-col bg-ink-900 text-white">
              <button onClick={() => dispatch(setMobileNav(false))} className="absolute right-3 top-4 grid size-8 place-items-center rounded-lg bg-white/10" aria-label="Close menu">
                <X className="size-4" />
              </button>
              <SidebarBody groups={groups} collapsed={false} portal={portal} path={path} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div data-shell-content className={cn("transition-[padding] duration-300", collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]")}>
        <header className="no-print sticky top-0 z-30 border-b border-line/80 bg-background/80 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button onClick={() => dispatch(setMobileNav(true))} className={cn("grid size-9 place-items-center rounded-lg border border-line bg-surface lg:hidden", mobileTabs && "hidden")} aria-label="Open menu">
              <MenuIcon className="size-4" />
            </button>
            <Link href={homeForRole(user.activeRole)} className="flex items-center gap-2 lg:hidden">
              <Crest className="h-8 w-7" />
            </Link>
            <button onClick={() => dispatch(setCommand(true))} className="group flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface px-3 text-left text-sm text-subtle shadow-[inset_0_1px_1px_rgb(0_0_0/.03)] transition hover:border-brand/30 sm:max-w-md">
              <Search className="size-4 shrink-0" />
              <span className="truncate">{portal === "admin" || portal === "teacher" ? "Search students by roll, name, father, phone…" : "Search…"}</span>
              <span className="ml-auto hidden items-center gap-1 sm:flex">
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </span>
            </button>
            <div className="ml-auto flex items-center gap-1">
              <button onClick={() => dispatch(setLanguage(ui.language === "en" ? "ur" : "en"))} className="hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-muted transition hover:bg-surface-2 hover:text-foreground sm:flex" aria-label="Switch language">
                <Globe className="size-4" />
                {ui.language === "en" ? "اردو" : "English"}
              </button>
              <button onClick={() => dispatch(setTheme(ui.theme === "dark" ? "light" : "dark"))} className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground" aria-label="Toggle theme">
                {ui.theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>
              <Menu
                width={340}
                trigger={({ toggle }) => (
                  <button onClick={toggle} className="relative grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-foreground" aria-label="Notifications">
                    <Bell className="size-4" />
                    <span className="absolute right-2 top-2 size-2 rounded-full bg-brand ring-2 ring-background" />
                  </button>
                )}
              >
                {(close) => (
                  <div>
                    <div className="flex items-center justify-between px-2.5 pb-2 pt-1.5">
                      <p className="text-sm font-semibold">Notifications</p>
                      <button onClick={close} className="flex items-center gap-1 text-xs text-brand">
                        <CheckCheck className="size-3.5" /> Mark all read
                      </button>
                    </div>
                    {NOTIFICATIONS.map((n) => (
                      <div key={n.t} className="flex gap-3 rounded-lg px-2.5 py-2 hover:bg-surface-2">
                        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.unread ? "bg-brand" : "bg-line")} />
                        <div>
                          <p className="text-[13px] font-medium leading-snug">{n.t}</p>
                          <p className="text-xs text-muted">{n.m}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Menu>
              <Menu
                width={260}
                trigger={({ toggle }) => (
                  <button onClick={toggle} className="ml-1 flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition hover:bg-surface-2">
                    <Avatar name={user.name} src={user.photo} size={32} />
                    <span className="hidden text-left leading-tight md:block">
                      <span className="block max-w-[140px] truncate text-[13px] font-semibold">{user.name}</span>
                      <span className="block text-[11px] text-muted">{ROLE_LABEL[user.activeRole]}</span>
                    </span>
                  </button>
                )}
              >
                {(close) => (
                  <div>
                    <div className="px-2.5 py-2">
                      <p className="text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                    {user.roles.length > 1 && (
                      <div className="border-y border-line py-1">
                        <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">Switch view</p>
                        {user.roles.map((r) => (
                          <MenuItem key={r} icon={<Repeat />} onClick={() => (close(), changeRole(r))} hint={r === user.activeRole ? "current" : undefined}>
                            {ROLE_LABEL[r]}
                          </MenuItem>
                        ))}
                      </div>
                    )}
                    <MenuItem icon={<Globe />} onClick={() => (close(), router.push("/"))}>
                      Public website
                    </MenuItem>
                    <MenuItem icon={<LogOut />} tone="danger" onClick={() => (close(), doSignOut())}>
                      Sign out
                    </MenuItem>
                  </div>
                )}
              </Menu>
            </div>
          </div>
        </header>
        <MaintenanceBanner />
        <main className={cn("px-4 py-6 sm:px-6 lg:px-8 lg:py-8", mobileTabs && "pb-28 lg:pb-8")}>
          <div key={path} className="mx-auto max-w-[1480px] animate-fade-in">
            {children}
          </div>
        </main>
      </div>

      {/* Bottom tab bar for phone portals (one-hand use, 44px+ targets) */}
      {mobileTabs && (
        <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${Math.min(5, groups[0]?.items.length ?? 1)}, 1fr)` }}>
            {groups[0]?.items.slice(0, 5).map((i) => {
              const active = i.href === `/${portal}` ? path === i.href : path.startsWith(i.href);
              return (
                <Link key={i.href} href={i.href} className={cn("relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", active ? "text-brand" : "text-muted")}>
                  {active && <motion.span layoutId="tab-ind" className="absolute top-0 h-0.5 w-10 rounded-full bg-brand" />}
                  <i.icon className="size-5" />
                  {i.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
      <CommandBar />
      <ThemeScope mode="portal" />
    </div>
  );
}

function SidebarBody({ groups, collapsed, portal, path }: { groups: NavGroup[]; collapsed: boolean; portal: Portal; path: string }) {
  const isActive = (i: NavItem) => {
    const root = `/${portal}`;
    if (i.href === root) return path === root;
    // longest-prefix wins so /admin/exams doesn't light up on /admin/exams/marks
    const all = groups.flatMap((g) => g.items.map((x) => x.href));
    const best = all.filter((h) => path === h || path.startsWith(h + "/")).sort((a, b) => b.length - a.length)[0];
    return best === i.href;
  };
  return (
    <>
      <div className={cn("flex h-16 shrink-0 items-center gap-2.5 border-b border-white/5", collapsed ? "justify-center px-0" : "px-5")}>
        <Crest className="h-9 w-8 shrink-0" />
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate font-display text-[16px]">{portal === "platform" ? "SMIS Platform" : SCHOOL.name}</p>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-marigold">{portal === "admin" ? `Session ${SCHOOL.session}` : portal === "platform" ? "Owner console" : `${portal} portal`}</p>
          </div>
        )}
      </div>
      <nav className="no-scroll flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {groups.map((g) => (
          <div key={g.label}>
            {!collapsed && <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/35">{g.label}</p>}
            <ul className="space-y-0.5">
              {g.items.map((i) => {
                const active = isActive(i);
                return (
                  <li key={i.href}>
                    <Link href={i.href} prefetch title={collapsed ? i.label : undefined} className={cn("group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors", active ? "text-white" : "text-white/60 hover:bg-white/[0.04] hover:text-white", collapsed && "justify-center px-0")}>
                      {active && <motion.span layoutId="side-active" className="absolute inset-0 rounded-xl bg-white/[0.08] ring-1 ring-inset ring-white/10" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                      {active && <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-marigold" />}
                      <i.icon className={cn("relative size-[18px] shrink-0", active ? "text-marigold" : "")} />
                      {!collapsed && <span className="relative truncate">{i.label}</span>}
                      {!collapsed && i.badge && (
                        <Badge tone="brand" className="relative ml-auto">
                          {i.badge}
                        </Badge>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}
