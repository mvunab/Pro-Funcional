import React, { useEffect, useRef, useState } from 'react';
import { LayoutDashboard, Users, Calendar, Menu, X, AlertTriangle, BriefcaseBusiness, CreditCard, MessageSquare, LogOut } from 'lucide-react';
import { Logo } from '../shared/Logo';
import { getAdminThemeTokens, useAdminTheme } from '../admin/adminTheme';

interface AdminSidebarProps {
  currentView: string;
  onNavigate: (view: 'dashboard' | 'members' | 'schedule' | 'risk' | 'staff' | 'payments' | 'reminders') => void;
  onLogout?: () => void;
}

export function AdminSidebar({ currentView, onNavigate, onLogout }: AdminSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false,
  );
  const asideRef = useRef<HTMLElement>(null);
  const { mode } = useAdminTheme();
  const t = getAdminThemeTokens(mode);
  const drawerVisible = isDesktop || isOpen;

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (isDesktop && isOpen) setIsOpen(false);
  }, [isDesktop, isOpen]);

  useEffect(() => {
    const el = asideRef.current;
    if (!el) return;
    if (!drawerVisible) el.setAttribute('inert', '');
    else el.removeAttribute('inert');
  }, [drawerVisible]);

  const menuItems = [
    { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
    { id: 'members', label: 'Miembros', icon: Users },
    { id: 'schedule', label: 'Horarios', icon: Calendar },
    { id: 'risk', label: 'Inasistencias & Cupos', icon: AlertTriangle },
    { id: 'payments', label: 'Pagos & MP', icon: CreditCard },
    { id: 'reminders', label: 'WhatsApp Friendly', icon: MessageSquare },
  ];

  const MenuContent = () => (
    <div className="flex h-full min-w-0 flex-col overflow-hidden">
      <div className={`min-w-0 space-y-2 border-b px-4 py-4 ${t.sidebarBorder}`}>
        <Logo
          size="sm"
          compact
          className="w-full"
          onBackground={mode === 'light' ? 'light' : 'dark'}
        />
        <p className={`text-[11px] font-semibold uppercase tracking-wide ${t.sidebarMuted}`}>Panel administrativo</p>
      </div>

      <nav className="min-w-0 flex-1 overflow-y-auto p-3" aria-hidden={!drawerVisible}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;

          return (
            <button
              key={item.id}
              type="button"
              tabIndex={drawerVisible ? 0 : -1}
              onClick={() => {
                onNavigate(item.id as any);
                setIsOpen(false);
              }}
              className={`interactive-element mb-1.5 flex w-full min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                isActive ? t.sidebarItemActive : t.sidebarItem
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="min-w-0 truncate font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className={`min-w-0 space-y-2 border-t p-3 ${t.sidebarBorder}`}>
        <button
          type="button"
          tabIndex={drawerVisible ? 0 : -1}
          onClick={() => {
            onNavigate('staff');
            setIsOpen(false);
          }}
          className={`interactive-element flex w-full min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${
            currentView === 'staff' ? t.sidebarItemActive : t.sidebarItem
          }`}
        >
          <BriefcaseBusiness className="h-[18px] w-[18px] shrink-0" />
          <span className="min-w-0 truncate font-medium">Personal</span>
        </button>
        {onLogout && (
          <button
            type="button"
            tabIndex={drawerVisible ? 0 : -1}
            onClick={() => {
              setIsOpen(false);
              onLogout();
            }}
            aria-label="Cerrar sesión"
            className={`flex w-full min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium ${t.logoutBtn}`}
          >
            <LogOut className="h-[18px] w-[18px] shrink-0 text-rose-500" />
            <span className="min-w-0 truncate">Cerrar Sesión</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed left-3 top-3 z-50 flex items-center gap-2 rounded-xl border p-2 shadow-xl transition-all active:scale-95 lg:hidden ${
          mode === 'light'
            ? 'border-slate-200 bg-white text-[#021826]'
            : 'border-white/20 bg-[#05111d] text-white'
        }`}
        aria-label="Menú Staff"
        aria-expanded={isOpen}
        aria-controls="admin-sidebar-drawer"
      >
        {isOpen ? <X className="h-5 w-5 text-rose-400" /> : <Menu className="h-5 w-5 text-[#00E676]" />}
        <span className={`text-xs font-bold tracking-wide ${mode === 'light' ? 'text-[#021826]' : 'text-white'}`}>
          Menú Staff
        </span>
      </button>

      {isOpen && !isDesktop && (
        <div
          className="fixed inset-0 z-40 animate-fadeIn bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        ref={asideRef}
        id="admin-sidebar-drawer"
        data-open={drawerVisible ? 'true' : 'false'}
        aria-hidden={!drawerVisible}
        className={`fixed top-0 left-0 z-40 h-full w-56 max-w-[80vw] overflow-hidden border-r transition-[transform,visibility] duration-200 lg:translate-x-0 lg:visible lg:pointer-events-auto ${t.sidebarBg} ${t.sidebarBorder} ${
          drawerVisible
            ? 'translate-x-0 visible pointer-events-auto'
            : '-translate-x-full invisible pointer-events-none'
        }`}
      >
        <MenuContent />
      </aside>
    </>
  );
}
