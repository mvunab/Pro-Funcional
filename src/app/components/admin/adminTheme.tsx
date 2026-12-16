import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type AdminColorMode = 'dark' | 'light';

const STORAGE_KEY = 'profuncional-admin-color-mode';

interface AdminThemeContextValue {
  mode: AdminColorMode;
  setMode: (mode: AdminColorMode) => void;
  toggleMode: () => void;
}

const AdminThemeContext = createContext<AdminThemeContextValue | null>(null);

function readStoredMode(): AdminColorMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function AdminThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<AdminColorMode>(() => readStoredMode());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore quota / private mode
    }
  }, [mode]);

  const value = useMemo<AdminThemeContextValue>(
    () => ({
      mode,
      setMode: setModeState,
      toggleMode: () => setModeState((current) => (current === 'light' ? 'dark' : 'light')),
    }),
    [mode],
  );

  return <AdminThemeContext.Provider value={value}>{children}</AdminThemeContext.Provider>;
}

export function useAdminTheme(): AdminThemeContextValue {
  const ctx = useContext(AdminThemeContext);
  if (!ctx) {
    return {
      mode: 'dark',
      setMode: () => undefined,
      toggleMode: () => undefined,
    };
  }
  return ctx;
}

/** Tokens visuales del shell admin (dashboard + menú), con verde de marca Pro Funcional. */
export function getAdminThemeTokens(mode: AdminColorMode) {
  if (mode === 'light') {
    return {
      mode,
      shellBg: 'bg-[#F5F0E7]',
      shellText: 'text-[#021826]',
      sidebarBg: 'bg-[#FFFAF1]',
      sidebarBorder: 'border-[#E8DFD0]',
      sidebarMuted: 'text-[#6B6358]',
      sidebarItem: 'text-[#4A433A] hover:bg-[#F5F0E7] hover:text-[#021826] border-transparent',
      sidebarItemActive: 'bg-[#00E676]/18 text-[#021826] font-bold border-[#00E676]/50',
      panel: 'bg-[#FFFAF1] border-[#E8DFD0] shadow-sm shadow-[#E4D8C4]/50',
      panelSoft: 'bg-[#F5F0E7]/90',
      title: 'text-[#021826]',
      muted: 'text-[#6B6358]',
      faint: 'text-[#8A8174]',
      divider: 'border-[#E8DFD0]',
      controlBorder: 'border-[#E0D5C4]',
      controlBg: 'bg-[#F5F0E7]',
      controlIdle: 'text-[#4A433A] hover:bg-[#FFFAF1] hover:text-[#021826]',
      controlActive: 'bg-[#00E676] text-[#021826]',
      chip: 'border-amber-600/25 bg-[#F8EBD8] text-amber-900',
      emptyBorder: 'border-[#D9CEBE]',
      emptyBg: 'bg-[#F5F0E7]',
      emptyText: 'text-[#6B6358]',
      tableHead: 'bg-[#F5F0E7] text-[#6B6358]',
      tableRow: 'border-[#EDE4D6] text-[#3D372F]',
      gridStroke: 'rgba(2, 24, 38, 0.08)',
      axisTick: { fill: 'rgba(2, 24, 38, 0.55)', fontSize: 11 },
      axisLine: 'rgba(2, 24, 38, 0.15)',
      axisLabel: 'rgba(2, 24, 38, 0.45)',
      legend: 'rgba(2, 24, 38, 0.7)',
      tooltip: {
        backgroundColor: 'rgba(255, 250, 241, 0.98)',
        border: '1px solid rgba(0, 230, 118, 0.45)',
        borderRadius: '8px',
        color: '#021826',
        fontSize: '12px',
      },
      cursorFill: 'rgba(0, 230, 118, 0.08)',
      logoutBtn: 'bg-[#FFFAF1] border-[#E0D5C4] text-[#4A433A] hover:bg-[#F5F0E7] hover:text-[#021826]',
      brand: '#00E676',
      brandText: '#047857',
      danger: '#E11D48',
      pending: '#64748B',
      kine: '#1D4ED8',
    } as const;
  }

  return {
    mode,
    shellBg: 'bg-[#010A01]',
    shellText: 'text-white',
    sidebarBg: 'bg-[#05111d]',
    sidebarBorder: 'border-white/10',
    sidebarMuted: 'text-[#F7F7F7]/60',
    sidebarItem: 'text-white/80 hover:bg-white/10 border-transparent hover:border-white/10',
    sidebarItemActive: 'bg-[#00E676] text-[#021826] font-bold shadow-md shadow-[#00E676]/20 border-[#00E676]/60',
    panel: 'bg-[#041018] border-white/10',
    panelSoft: 'bg-black/25',
    title: 'text-[#F7F7F7]',
    muted: 'text-white/55',
    faint: 'text-white/40',
    divider: 'border-white/10',
    controlBorder: 'border-white/10',
    controlBg: 'bg-white/5',
    controlIdle: 'text-white/70 hover:bg-white/10 hover:text-white',
    controlActive: 'bg-[#00E676] text-[#021826]',
    chip: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
    emptyBorder: 'border-white/15',
    emptyBg: 'bg-black/20',
    emptyText: 'text-white/55',
    tableHead: 'bg-white/5 text-white/45',
    tableRow: 'border-white/5 text-white/80',
    gridStroke: 'rgba(255,255,255,0.08)',
    axisTick: { fill: 'rgba(247,247,247,0.55)', fontSize: 11 },
    axisLine: 'rgba(255,255,255,0.15)',
    axisLabel: 'rgba(247,247,247,0.4)',
    legend: 'rgba(247,247,247,0.7)',
    tooltip: {
      backgroundColor: 'rgba(11, 23, 38, 0.96)',
      border: '1px solid rgba(0, 230, 118, 0.35)',
      borderRadius: '8px',
      color: '#fff',
      fontSize: '12px',
    },
    cursorFill: 'rgba(0, 230, 118, 0.06)',
    logoutBtn: 'bg-[#05111d] border-white/20 text-white/80 hover:bg-white/20 hover:text-white',
    brand: '#00E676',
    brandText: '#00E676',
    danger: '#F87171',
    pending: '#64748B',
    kine: '#5B8CFF',
  } as const;
}
