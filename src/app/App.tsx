import React, { useEffect, useState } from 'react';
import { LogOut, UserRound, ChevronLeft } from 'lucide-react';
import { AuthUser, Login } from './components/auth/Login';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminRiskDashboard } from './components/admin/AdminRiskDashboard';
import { AdminStaffDashboard } from './components/admin/AdminStaffDashboard';
import { AdminPayments } from './components/admin/AdminPayments';
import { AdminWhatsAppReminders } from './components/admin/AdminWhatsAppReminders';
import { MembersList } from './components/admin/MembersList';
import { MemberDetail } from './components/admin/MemberDetail';
import { ScheduleManagement } from './components/admin/ScheduleManagement';
import { UserHome } from './components/user/UserHome';
import { UserPlan } from './components/user/UserPlan';
import { UserCalendar } from './components/user/UserCalendar';
import { TrainingTracking } from './components/user/TrainingTracking';
import { DigitalCard } from './components/user/DigitalCard';
import { UserProfile } from './components/user/UserProfile';
import { AdminSidebar } from './components/navigation/AdminSidebar';
import { UserBottomNav } from './components/navigation/UserBottomNav';
import { OfflineStatusBanner } from './components/OfflineStatusBanner';
import { PWAInstallPrompt } from './components/shared/PWAInstallPrompt';
import { initCapacitorBridge } from './utils/capacitorBridge';
import { setToken } from './data/api';
import { AdminThemeProvider, getAdminThemeTokens, useAdminTheme } from './components/admin/adminTheme';

import { Logo } from './components/shared/Logo';
import { ErrorBoundary } from './components/shared/ErrorBoundary';

type Role = 'admin' | 'user';
type AdminView = 'dashboard' | 'members' | 'member-detail' | 'schedule' | 'risk' | 'staff' | 'payments' | 'reminders';
type UserView = 'home' | 'plan' | 'calendar' | 'training' | 'card' | 'profile';

export default function App() {
  const [role, setRole] = useState<Role | null>(() => {
    return (sessionStorage.getItem('profuncional-auth-role') as Role) || null;
  });

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const saved = sessionStorage.getItem('profuncional-auth-user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      sessionStorage.removeItem('profuncional-auth-user');
      return null;
    }
  });

  const [adminView, setAdminView] = useState<AdminView>('dashboard');
  const [userView, setUserView] = useState<UserView>('home');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  // Sincronización con el historial del navegador (Flechas atrás/adelante)
  useEffect(() => {
    if (!role) return;

    // Asegurar un estado inicial en el historial para evitar salir de la sesión al presionar "Atrás"
    if (!window.history.state) {
      const initialState = role === 'admin'
        ? { role: 'admin', adminView: 'dashboard', selectedMemberId: null }
        : { role: 'user', userView: 'home' };
      window.history.replaceState(initialState, '');
    }

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (state && state.role) {
        setRole(state.role);
        if (state.role === 'admin') {
          setAdminView(state.adminView || 'dashboard');
          setSelectedMemberId(state.selectedMemberId || null);
        } else if (state.role === 'user') {
          setUserView(state.userView || 'home');
        }
      } else if (role) {
        // Si el usuario presiona "Atrás" y no hay estado previo, re-empujar el estado actual para no salir de la app
        const currentState = role === 'admin'
          ? { role: 'admin', adminView, selectedMemberId }
          : { role: 'user', userView };
        window.history.pushState(currentState, '');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [role, adminView, userView, selectedMemberId]);

  // Inicialización de Capacitor (Barra de estado, Splash screen y botón atrás nativo)
  useEffect(() => {
    initCapacitorBridge(() => {
      if (role === 'user' && userView !== 'home') {
        setUserView('home');
        return true;
      }
      if (role === 'admin' && adminView !== 'dashboard') {
        setAdminView('dashboard');
        return true;
      }
      return false;
    });
  }, [role, userView, adminView]);

  const handleAuthenticated = (nextRole: Role, user: AuthUser) => {
    setRole(nextRole);
    setCurrentUser(user);
    sessionStorage.setItem('profuncional-auth-role', nextRole);
    sessionStorage.setItem('profuncional-auth-user', JSON.stringify(user));

    const initialState = nextRole === 'admin'
      ? { role: 'admin', adminView: 'dashboard', selectedMemberId: null }
      : { role: 'user', userView: 'home' };
    window.history.pushState(initialState, '');
  };

  const navigateAdmin = (nextView: AdminView, memberId: string | null = null) => {
    setAdminView(nextView);
    setSelectedMemberId(memberId);
    window.history.pushState({ role: 'admin', adminView: nextView, selectedMemberId: memberId }, '');
  };

  const navigateUser = (nextView: UserView) => {
    setUserView(nextView);
    window.history.pushState({ role: 'user', userView: nextView }, '');
  };

  const handleViewMember = (memberId: string) => {
    navigateAdmin('member-detail', memberId);
  };

  const handleViewRisk = (memberId: string) => {
    navigateAdmin('risk', memberId);
  };

  const handleBackToMembers = () => {
    navigateAdmin('members');
  };

  const handleLogout = () => {
    setToken('');
    sessionStorage.removeItem('profuncional-auth-role');
    sessionStorage.removeItem('profuncional-auth-user');
    setRole(null);
    setCurrentUser(null);
    setAdminView('dashboard');
    setUserView('home');
    setSelectedMemberId(null);
    window.history.pushState(null, '');
  };

  if (!role) {
    return (
      <div className="min-h-screen bg-[#010A01] text-white flex flex-col">
        <OfflineStatusBanner />
        <Login onAuthenticated={handleAuthenticated} />
        <PWAInstallPrompt />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col w-full max-w-full overflow-x-hidden ${
        role === 'admin' ? '' : 'bg-[#010A01] text-white'
      }`}
    >
      <OfflineStatusBanner />
      {role === 'user' && <PWAInstallPrompt />}

      {role === 'admin' ? (
        <AdminThemeProvider>
          <AdminShell
            adminView={adminView}
            selectedMemberId={selectedMemberId}
            onLogout={handleLogout}
            onNavigateAdmin={(view) => navigateAdmin(view as AdminView)}
            onViewMember={handleViewMember}
            onViewRisk={handleViewRisk}
            onBackToMembers={handleBackToMembers}
          />
        </AdminThemeProvider>
      ) : (
        <div className="flex min-h-screen flex-col pb-20 w-full max-w-full overflow-x-hidden">
          <header className="sticky top-0 z-40 bg-[#030f1d]/95 backdrop-blur-md border-b border-white/10 px-3 py-2.5 sm:px-8 sm:py-3.5">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-2">
                {userView !== 'home' && (
                  <button
                    onClick={() => navigateUser('home')}
                    aria-label="Retroceder a la pantalla principal"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#00E676]/15 hover:bg-[#00E676]/25 active:scale-95 text-[#00E676] text-xs font-bold transition-all border border-[#00E676]/30 shadow-md mr-1 min-h-[36px]"
                  >
                    <ChevronLeft className="h-4 w-4 text-[#00E676]" />
                    <span>Atrás</span>
                  </button>
                )}
                <Logo size="sm" />
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => navigateUser('profile')}
                  aria-label="Abrir perfil"
                  title="Abrir perfil"
                  className={`rounded-xl border p-2 sm:px-3 text-xs font-bold transition-all flex items-center gap-1.5 min-h-[36px] ${
                    userView === 'profile'
                      ? 'bg-[#00E676]/20 border-[#00E676] text-[#00E676]'
                      : 'bg-white/10 border-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <UserRound className="h-3.5 w-3.5 text-[#00E676]" />
                  <span className="hidden sm:inline">Perfil</span>
                </button>

                <button
                  onClick={handleLogout}
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                  className="rounded-xl bg-white/10 border border-white/10 p-2 sm:px-3 text-rose-300 transition-colors hover:bg-rose-500/20 text-xs font-bold flex items-center gap-1.5 min-h-[36px]"
                >
                  <LogOut className="h-3.5 w-3.5 text-rose-400" />
                  <span className="hidden sm:inline">Salir</span>
                </button>
              </div>
            </div>
          </header>
          <main className="flex-1 p-2.5 sm:p-4 lg:p-8 max-w-7xl mx-auto w-full overflow-x-hidden">
            <ErrorBoundary>
              {userView === 'home' && currentUser && <UserHome user={currentUser} onNavigate={navigateUser} />}
              {userView === 'plan' && currentUser && (
                <UserPlan
                  plan={currentUser.plan}
                  memberName={currentUser.name}
                  onUpdatePlan={(nextPlan) => setCurrentUser((prev) => prev ? { ...prev, plan: nextPlan } : null)}
                />
              )}
              {userView === 'calendar' && currentUser && <UserCalendar memberName={currentUser.name} selectedClasses={currentUser.selectedClasses} />}
              {userView === 'training' && currentUser && <TrainingTracking email={currentUser.email} user={currentUser} />}
              {userView === 'card' && currentUser && <DigitalCard user={currentUser} />}
              {userView === 'profile' && currentUser && <UserProfile user={currentUser} />}
            </ErrorBoundary>
          </main>
          <UserBottomNav 
            currentView={userView} 
            onNavigate={navigateUser}
          />
        </div>
      )}
    </div>
  );
}

function AdminShell({
  adminView,
  selectedMemberId,
  onLogout,
  onNavigateAdmin,
  onViewMember,
  onViewRisk,
  onBackToMembers,
}: {
  adminView: AdminView;
  selectedMemberId: string | null;
  onLogout: () => void;
  onNavigateAdmin: (view: AdminView) => void;
  onViewMember: (memberId: string) => void;
  onViewRisk: (memberId: string) => void;
  onBackToMembers: () => void;
}) {
  const { mode } = useAdminTheme();
  const t = getAdminThemeTokens(mode);
  const isDashboard = adminView === 'dashboard';
  const mainTone =
    mode === 'light' && isDashboard
      ? `${t.shellBg} ${t.shellText}`
      : 'bg-[#010A01] text-white';

  return (
    <div className={`flex min-h-screen w-full max-w-full overflow-x-hidden ${mode === 'light' ? t.shellBg : 'bg-[#010A01]'}`}>
      <AdminSidebar
        currentView={adminView}
        onNavigate={(view) => onNavigateAdmin(view as AdminView)}
        onLogout={onLogout}
      />
      <main className={`ml-0 w-full max-w-full flex-1 overflow-x-hidden p-3 pt-16 sm:p-4 sm:pt-16 lg:ml-56 lg:p-6 lg:pt-6 ${mainTone}`}>
        <ErrorBoundary>
          {adminView === 'dashboard' && (
            <AdminDashboard onNavigate={(view) => onNavigateAdmin(view)} onLogout={onLogout} />
          )}
          {adminView !== 'dashboard' && (
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={onLogout}
                aria-label="Cerrar sesión"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${t.logoutBtn}`}
              >
                <LogOut className="h-4 w-4 text-rose-400" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          )}
          {adminView === 'members' && <MembersList onViewMember={onViewMember} onViewRisk={onViewRisk} />}
          {adminView === 'member-detail' && selectedMemberId && (
            <MemberDetail memberId={selectedMemberId} onBack={onBackToMembers} />
          )}
          {adminView === 'schedule' && <ScheduleManagement />}
          {adminView === 'risk' && (
            <AdminRiskDashboard
              memberId={selectedMemberId}
              onViewMember={onViewMember}
              onViewMembers={() => onNavigateAdmin('members')}
            />
          )}
          {adminView === 'staff' && <AdminStaffDashboard />}
          {adminView === 'payments' && <AdminPayments />}
          {adminView === 'reminders' && <AdminWhatsAppReminders />}
        </ErrorBoundary>
      </main>
    </div>
  );
}
