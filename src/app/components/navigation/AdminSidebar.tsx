import React, { useState } from 'react';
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
  const { mode } = useAdminTheme();
  const t = getAdminThemeTokens(mode);

  const menuItems = [
    { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
    { id: 'members', label: 'Miembros', icon: Users },
    { id: 'schedule', label: 'Horarios', icon: Calendar },
    { id: 'risk', label: 'Inasistencias & Cupos', icon: AlertTriangle },
    { id: 'payments', label: 'Pagos & MP', icon: CreditCard },
    { id: 'reminders', label: 'WhatsApp Friendly', icon: MessageSquare },
  ];

  const MenuContent = () => (
    <div className="flex h-full flex-col">
      <div className={`space-y-2 border-b p-5 ${t.sidebarBorder}`}>
        <Logo size="md" onBackground={mode === 'light' ? 'light' : 'dark'} />
        <p className={`text-[11px] font-semibold uppercase tracking-wide ${t.sidebarMuted}`}>Panel administrativo</p>
      </div>

      <nav className="flex-1 p-3">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;

          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id as any);
                setIsOpen(false);
              }}
              className={`interactive-element mb-1.5 flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                isActive ? t.sidebarItemActive : t.sidebarItem
              }`}
            >
              <Icon className="h-4.5 w-4.5 h-[18px] w-[18px]" />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className={`space-y-2 border-t p-3 ${t.sidebarBorder}`}>
        <button
          type="button"
          onClick={() => {
            onNavigate('staff');
            setIsOpen(false);
          }}
          className={`interactive-element flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${
            currentView === 'staff' ? t.sidebarItemActive : t.sidebarItem
          }`}
        >
          <BriefcaseBusiness className="h-[18px] w-[18px]" />
          <span className="font-medium">Personal</span>
        </button>
        {onLogout && (
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onLogout();
            }}
            aria-label="Cerrar sesión"
            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium ${t.logoutBtn}`}
          >
            <LogOut className="h-[18px] w-[18px] text-rose-500" />
            <span>Cerrar Sesión</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed left-3 top-3 z-50 flex items-center gap-2 rounded-xl border p-2 shadow-xl transition-all active:scale-95 lg:hidden ${
          mode === 'light'
            ? 'border-slate-200 bg-white text-[#021826]'
            : 'border-white/20 bg-[#05111d] text-white'
        }`}
        aria-label="Menú Staff"
      >
        {isOpen ? <X className="h-5 w-5 text-rose-400" /> : <Menu className="h-5 w-5 text-[#00E676]" />}
        <span className={`text-xs font-bold tracking-wide ${mode === 'light' ? 'text-[#021826]' : 'text-white'}`}>
          Menú Staff
        </span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-40 animate-fadeIn bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 h-full w-56 max-w-[80vw] border-r transition-transform lg:translate-x-0 ${t.sidebarBg} ${t.sidebarBorder} ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <MenuContent />
      </aside>
    </>
  );
}
