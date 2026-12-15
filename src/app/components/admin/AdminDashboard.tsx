import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  DollarSign,
  Calendar,
  Stethoscope,
  UserX,
  ArrowLeft,
  UserPlus,
  BriefcaseBusiness,
  Ticket,
  Layers,
  CheckCircle2,
  Clock3,
} from 'lucide-react';
import { KPICard } from '../shared/KPICard';
import { MembershipGrowthChart } from '../charts/MembershipGrowthChart';
import { RevenueChart, RevenueBreakdownItem } from '../charts/RevenueChart';
import {
  getActivities,
  getMembers,
  GymActivity,
  GymMember,
  subscribeToActivities,
  subscribeToMembers,
  subscribeToBookings,
  getUserBookings,
  getCentralScheduleBlocks,
  UserBookingRecord,
} from '../../data/gymStore';

type DashboardView = 'overview' | 'patients' | 'no-show' | 'balance' | 'occupancy' | 'attendance';
type PeriodFilter = 'day' | 'week' | 'month';
type ProgramKind = 'personalizado' | 'grupal' | 'kinesiologia' | 'otro';

interface AdminDashboardProps {
  onNavigate?: (view: 'members' | 'staff' | 'payments' | 'risk') => void;
}

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  day: 'Hoy',
  week: 'Esta semana',
  month: 'Este mes',
};

function toDateOnly(value: string | Date): string {
  if (typeof value === 'string') return value.slice(0, 10);
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, '0');
  const d = String(value.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function startOfWeek(date: Date): Date {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day; // lunes
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function isInPeriod(dateStr: string, period: PeriodFilter, reference = new Date()): boolean {
  if (!dateStr) return false;
  const target = toDateOnly(dateStr);
  const today = toDateOnly(reference);

  if (period === 'day') return target === today;

  if (period === 'week') {
    const start = toDateOnly(startOfWeek(reference));
    const endDate = new Date(startOfWeek(reference));
    endDate.setDate(endDate.getDate() + 6);
    const end = toDateOnly(endDate);
    return target >= start && target <= end;
  }

  const [year, month] = today.split('-');
  return target.startsWith(`${year}-${month}`);
}

function inferProgramFromPack(packName?: string): ProgramKind {
  const name = (packName || '').toLowerCase();
  if (name.includes('kinesi') || name.includes('básico kines') || name.includes('basico kines')) return 'kinesiologia';
  if (name.includes('1 a 1') || name.includes('personaliz')) return 'personalizado';
  if (name.includes('grupal') || name.includes('funcional') || name.includes('estaciones')) return 'grupal';
  if (name.includes('readapt') || name.includes('recuperación') || name.includes('recuperacion')) return 'personalizado';
  return 'otro';
}

function programFromBooking(booking: UserBookingRecord): ProgramKind {
  if (booking.type === 'kine') return 'kinesiologia';
  if (booking.type === 'functional') return 'grupal';
  return 'otro';
}

const PROGRAM_LABELS: Record<ProgramKind, string> = {
  personalizado: 'Personalizado',
  grupal: 'Grupal',
  kinesiologia: 'Kinesiología',
  otro: 'Otros',
};

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const [members, setMembers] = useState<GymMember[]>(getMembers);
  const [activities, setActivities] = useState<GymActivity[]>(getActivities);
  const [bookingsVersion, setBookingsVersion] = useState(0);
  const [selectedView, setSelectedView] = useState<DashboardView>('overview');
  const [period, setPeriod] = useState<PeriodFilter>('month');

  useEffect(() => subscribeToMembers(() => setMembers(getMembers())), []);
  useEffect(() => subscribeToActivities(() => setActivities(getActivities())), []);
  useEffect(() => subscribeToBookings(() => setBookingsVersion((v) => v + 1)), []);

  const bookings = useMemo(() => getUserBookings(), [bookingsVersion, members]);
  const periodBookings = useMemo(
    () => bookings.filter((booking) => booking.status !== 'cancelled' && isInPeriod(booking.date, period)),
    [bookings, period],
  );

  const planPrices: Record<string, number> = { Basic: 45000, Standard: 85000, Premium: 120000 };
  const activeMembers = members.filter((member) => member.status === 'active');
  const monthlyRevenueValue = activeMembers.reduce((total, member) => total + (planPrices[member.plan] || 0), 0);
  const outstandingDebt = members.reduce((sum, member) => sum + Math.max(0, -(member.balance || 0)), 0);
  const creditBalance = members.reduce((sum, member) => sum + Math.max(0, member.balance || 0), 0);
  const revenueBreakdown: RevenueBreakdownItem[] = [
    {
      label: 'Basic',
      count: activeMembers.filter((member) => member.plan === 'Basic').length,
      revenue: activeMembers.filter((member) => member.plan === 'Basic').reduce((sum, member) => sum + planPrices[member.plan], 0),
    },
    {
      label: 'Standard',
      count: activeMembers.filter((member) => member.plan === 'Standard').length,
      revenue: activeMembers.filter((member) => member.plan === 'Standard').reduce((sum, member) => sum + planPrices[member.plan], 0),
    },
    {
      label: 'Premium',
      count: activeMembers.filter((member) => member.plan === 'Premium').length,
      revenue: activeMembers.filter((member) => member.plan === 'Premium').reduce((sum, member) => sum + planPrices[member.plan], 0),
    },
  ];

  const formatCLP = (value: number) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(value);

  const monthlyRevenue = formatCLP(monthlyRevenueValue);

  const totalRemainingSessions = members.reduce((acc, m) => acc + (m.remainingSessions || 0), 0);
  const totalPurchasedSessions = members.reduce((acc, m) => acc + (m.totalSessions || 8), 0);

  const attendedInPeriod = periodBookings.filter((b) => b.status === 'attended').length;
  const noShowInPeriod = periodBookings.filter((b) => b.status === 'no-show').length;
  const pendingInPeriod = periodBookings.filter((b) => b.status === 'pending' || !b.status).length;
  const attendanceEvents = attendedInPeriod + noShowInPeriod;
  const attendanceRate = attendanceEvents
    ? ((attendedInPeriod / attendanceEvents) * 100).toFixed(1)
    : '—';
  const noShowRate = attendanceEvents
    ? ((noShowInPeriod / attendanceEvents) * 100).toFixed(1) + '%'
    : '0%';

  const membersWithClinicalData = members
    .filter((member) => member.clinicalHistory && member.clinicalHistory.length > 0)
    .sort((a, b) => (b.clinicalHistory?.length ?? 0) - (a.clinicalHistory?.length ?? 0));

  const attendanceByPerson = useMemo(() => {
    const map = new Map<string, { name: string; noShows: number; attended: number; pending: number; total: number; lastClass?: string }>();

    for (const booking of periodBookings) {
      if (!booking.userName) continue;
      const current = map.get(booking.userName) ?? { name: booking.userName, noShows: 0, attended: 0, pending: 0, total: 0 };
      current.total += 1;
      if (booking.status === 'no-show') current.noShows += 1;
      else if (booking.status === 'attended') current.attended += 1;
      else current.pending += 1;
      if (!current.lastClass || booking.date > current.lastClass) current.lastClass = booking.date;
      map.set(booking.userName, current);
    }

    return Array.from(map.values())
      .map((entry) => ({
        ...entry,
        rate: entry.attended + entry.noShows
          ? ((entry.attended / (entry.attended + entry.noShows)) * 100).toFixed(0)
          : '—',
      }))
      .sort((a, b) => Number(b.noShows) - Number(a.noShows) || Number(b.attended) - Number(a.attended));
  }, [periodBookings]);

  const noShowByPerson = useMemo(
    () => attendanceByPerson.filter((entry) => entry.noShows > 0),
    [attendanceByPerson],
  );

  const programMix = useMemo(() => {
    const counts: Record<ProgramKind, number> = {
      personalizado: 0,
      grupal: 0,
      kinesiologia: 0,
      otro: 0,
    };
    for (const member of activeMembers) {
      counts[inferProgramFromPack(member.packName)] += 1;
    }
    return (Object.keys(counts) as ProgramKind[])
      .map((key) => ({ key, label: PROGRAM_LABELS[key], count: counts[key] }))
      .filter((item) => item.count > 0 || item.key === 'grupal' || item.key === 'personalizado');
  }, [activeMembers]);

  const periodProgramMix = useMemo(() => {
    const counts: Record<ProgramKind, number> = {
      personalizado: 0,
      grupal: 0,
      kinesiologia: 0,
      otro: 0,
    };
    for (const booking of periodBookings) {
      counts[programFromBooking(booking)] += 1;
    }
    return (Object.keys(counts) as ProgramKind[])
      .map((key) => ({ key, label: PROGRAM_LABELS[key], count: counts[key] }))
      .filter((item) => item.count > 0);
  }, [periodBookings]);

  const classSlots = getCentralScheduleBlocks();
  const occupancyData = classSlots
    .filter((slot) => slot.isActive)
    .map((slot) => {
      const booked = slot.students.filter((student) => student.status !== 'pending').length;
      return {
        ...slot,
        booked,
        ratio: slot.capacity ? (booked / slot.capacity) * 100 : 0,
      };
    });

  const occupancyValue = (() => {
    const totalBooked = occupancyData.reduce((sum, slot) => sum + slot.booked, 0);
    const totalCapacity = occupancyData.reduce((sum, slot) => sum + slot.capacity, 0);
    if (!totalCapacity) return '0.0';
    return ((totalBooked / totalCapacity) * 100).toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  })();

  const occupancyByInstructor = Array.from(
    occupancyData.reduce((map, slot) => {
      const key = slot.instructor;
      const current = map.get(key) ?? { instructor: key, totalBooked: 0, totalCapacity: 0 };
      current.totalBooked += slot.booked;
      current.totalCapacity += slot.capacity;
      map.set(key, current);
      return map;
    }, new Map<string, { instructor: string; totalBooked: number; totalCapacity: number }>()),
  )
    .map((entry) => ({
      ...entry[1],
      occupation: entry[1].totalCapacity ? ((entry[1].totalBooked / entry[1].totalCapacity) * 100).toFixed(1) : '0.0',
    }))
    .sort((a, b) => Number(b.occupation) - Number(a.occupation));

  const sessionsByStudent = members
    .map((member) => ({
      name: member.name,
      email: member.email,
      remaining: member.remainingSessions ?? 0,
      total: member.totalSessions ?? 8,
      status: member.status,
      program: inferProgramFromPack(member.packName),
    }))
    .sort((a, b) => b.remaining - a.remaining || b.total - a.total);

  const PeriodToggle = () => (
    <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1" role="group" aria-label="Periodo de asistencia">
      {(Object.keys(PERIOD_LABELS) as PeriodFilter[]).map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => setPeriod(key)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
            period === key
              ? 'bg-[#00E676] text-[#021826]'
              : 'text-white/70 hover:bg-white/10 hover:text-white'
          }`}
        >
          {PERIOD_LABELS[key]}
        </button>
      ))}
    </div>
  );

  const renderOverview = () => (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-white/40">Asistencia por periodo</p>
          <p className="text-sm text-white/60">Filtra el estatus diario, semanal o mensual de los clientes</p>
        </div>
        <PeriodToggle />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KPICard
          title={`Asistencias · ${PERIOD_LABELS[period]}`}
          value={String(attendedInPeriod)}
          icon={CheckCircle2}
          onClick={() => setSelectedView('attendance')}
          active={selectedView === 'attendance'}
        />
        <KPICard
          title={`Ausencias · ${PERIOD_LABELS[period]}`}
          value={String(noShowInPeriod)}
          change={attendanceEvents ? noShowRate : undefined}
          trend={attendanceEvents && noShowInPeriod > 0 ? 'down' : undefined}
          icon={UserX}
          onClick={() => setSelectedView('no-show')}
          active={selectedView === 'no-show'}
        />
        <KPICard
          title="Tasa de asistencia"
          value={attendanceRate === '—' ? '—' : `${attendanceRate}%`}
          icon={Calendar}
          onClick={() => setSelectedView('attendance')}
        />
        <KPICard
          title="Sesiones pendientes"
          value={String(pendingInPeriod)}
          icon={Clock3}
          onClick={() => setSelectedView('attendance')}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KPICard
          title="Alumnos activos"
          value={String(activeMembers.length)}
          change={`${members.length} total`}
          trend="up"
          icon={Users}
          onClick={() => setSelectedView('patients')}
          active={selectedView === 'patients'}
        />
        <KPICard
          title="Ingreso mensual estimado"
          value={monthlyRevenue}
          icon={DollarSign}
          onClick={() => onNavigate?.('payments')}
        />
        <KPICard
          title="Deuda pendiente"
          value={formatCLP(outstandingDebt)}
          icon={DollarSign}
          onClick={() => onNavigate?.('payments')}
        />
        <KPICard
          title="Sesiones en saldo"
          value={`${totalRemainingSessions} / ${totalPurchasedSessions}`}
          icon={Stethoscope}
          onClick={() => setSelectedView('balance')}
          active={selectedView === 'balance'}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/5 p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-[#F7F7F7]">Asistencia de clientes</h3>
              <p className="text-xs text-white/50">{PERIOD_LABELS[period]} · {attendanceByPerson.length} con actividad</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedView('attendance')}
              className="text-xs font-semibold text-[#00E676] hover:underline"
            >
              Ver detalle
            </button>
          </div>

          {attendanceByPerson.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 bg-black/20 px-4 py-6 text-sm text-white/55">
              No hay reservas ni check-ins en este periodo. Cambia el filtro o revisá Horarios para cargar asistencia.
            </p>
          ) : (
            <div className="space-y-2">
              {attendanceByPerson.slice(0, 6).map((entry) => (
                <div key={entry.name} className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-[#03161a] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{entry.name}</p>
                    <p className="text-[11px] text-white/45">
                      {entry.attended} asist. · {entry.noShows} aus. · {entry.pending} pend.
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#00E676]">{entry.rate === '—' ? '—' : `${entry.rate}%`}</p>
                    <p className="text-[10px] uppercase tracking-wide text-white/40">asistencia</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-5">
            <div className="mb-3 flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#00E676]" />
              <h3 className="font-semibold text-[#F7F7F7]">Programas activos</h3>
            </div>
            <p className="mb-3 text-xs text-white/50">Personalizado vs grupal (pack del alumno)</p>
            <div className="space-y-2">
              {programMix.map((item) => (
                <div key={item.key} className="flex items-center justify-between text-sm">
                  <span className="text-white/70">{item.label}</span>
                  <span className="font-semibold text-white">{item.count}</span>
                </div>
              ))}
            </div>
            {periodProgramMix.length > 0 && (
              <div className="mt-4 border-t border-white/10 pt-3">
                <p className="mb-2 text-[11px] uppercase tracking-wide text-white/40">Sesiones {PERIOD_LABELS[period].toLowerCase()}</p>
                {periodProgramMix.map((item) => (
                  <div key={`period-${item.key}`} className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-white/70">{item.label}</span>
                    <span className="font-semibold text-[#00E676]">{item.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-5">
            <div className="mb-3 flex items-center gap-2">
              <Ticket className="h-4 w-4 text-[#00E676]" />
              <h3 className="font-semibold text-[#F7F7F7]">Ausencias & recuperación</h3>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-white/65">Ausencias {PERIOD_LABELS[period].toLowerCase()}</span>
                <span className="font-semibold text-white">{noShowInPeriod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/65">Cupos liberables (riesgo)</span>
                <button type="button" onClick={() => onNavigate?.('risk')} className="font-semibold text-[#00E676] hover:underline">
                  Ver
                </button>
              </div>
              <p className="rounded-lg bg-black/25 px-3 py-2 text-[11px] leading-relaxed text-white/45">
                Tokens recuperativos aún no están modelados en datos. Hoy se controlan ausencias y saldo de sesiones.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate?.('members')}
          className="interactive-element flex items-center gap-3 rounded-xl border border-[#00E676]/30 bg-[#00E676]/10 px-4 py-3 text-left transition hover:bg-[#00E676]/15"
        >
          <UserPlus className="h-5 w-5 text-[#00E676]" />
          <span>
            <span className="block text-sm font-semibold text-white">Alta de cliente</span>
            <span className="text-xs text-white/55">Crear alumno en Miembros</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.('staff')}
          className="interactive-element flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left transition hover:border-white/20 hover:bg-white/10"
        >
          <BriefcaseBusiness className="h-5 w-5 text-[#00E676]" />
          <span>
            <span className="block text-sm font-semibold text-white">Encargados / profesores</span>
            <span className="text-xs text-white/55">Ver personal y roles</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSelectedView('occupancy')}
          className="interactive-element flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left transition hover:border-white/20 hover:bg-white/10"
        >
          <Calendar className="h-5 w-5 text-[#00E676]" />
          <span>
            <span className="block text-sm font-semibold text-white">Ocupación boxes</span>
            <span className="text-xs text-white/55">{occupancyValue}% cupos usados</span>
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <h3 className="mb-4 text-lg font-semibold text-[#F7F7F7]">Crecimiento de membresías</h3>
          <MembershipGrowthChart />
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-[#F7F7F7]">Métricas económicas</h3>
            <button type="button" onClick={() => onNavigate?.('payments')} className="text-xs font-semibold text-[#00E676] hover:underline">
              Pagos & MP
            </button>
          </div>
          <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-black/20 p-3">
              <p className="text-[11px] uppercase tracking-wide text-white/40">MRR estimado</p>
              <p className="font-bold text-white">{monthlyRevenue}</p>
            </div>
            <div className="rounded-lg bg-black/20 p-3">
              <p className="text-[11px] uppercase tracking-wide text-white/40">Crédito a favor</p>
              <p className="font-bold text-white">{formatCLP(creditBalance)}</p>
            </div>
          </div>
          <RevenueChart monthlyRevenue={monthlyRevenueValue} breakdown={revenueBreakdown} />
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
        <h3 className="mb-4 text-lg font-semibold text-[#F7F7F7]">Actividad reciente</h3>
        <div className="space-y-3">
          {activities.slice(0, 5).map((activity) => (
            <div key={activity.id} className="flex items-center justify-between border-b border-white/5 py-3 last:border-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#09C82C]/20">
                  <span className="text-xs font-semibold text-[#09C82C]">
                    {(activity?.name || 'PF')
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((n) => n[0])
                      .join('') || 'PF'}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-[#F7F7F7]">
                    <span className="font-medium">{activity.name}</span>
                    <span className="text-white/60"> {activity.action}</span>
                  </p>
                  <p className="text-xs text-white/40">{activity.time}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  const BackHeader = ({ title }: { title: string }) => (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setSelectedView('overview')} className="inline-flex items-center gap-2 text-sm text-[#00E676]">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <h3 className="text-xl font-semibold text-[#F7F7F7]">{title}</h3>
      </div>
      <PeriodToggle />
    </div>
  );

  const renderAttendance = () => (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <BackHeader title={`Asistencia · ${PERIOD_LABELS[period]}`} />
      <div className="mb-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg bg-black/20 p-3">
          <p className="text-2xl font-bold text-[#00E676]">{attendedInPeriod}</p>
          <p className="text-[11px] text-white/50">Asistieron</p>
        </div>
        <div className="rounded-lg bg-black/20 p-3">
          <p className="text-2xl font-bold text-white">{noShowInPeriod}</p>
          <p className="text-[11px] text-white/50">Ausentes</p>
        </div>
        <div className="rounded-lg bg-black/20 p-3">
          <p className="text-2xl font-bold text-white/80">{pendingInPeriod}</p>
          <p className="text-[11px] text-white/50">Pendientes</p>
        </div>
      </div>
      <div className="space-y-3">
        {attendanceByPerson.length === 0 ? (
          <p className="text-white/60">Sin actividad de clientes en este periodo.</p>
        ) : (
          attendanceByPerson.map((entry) => (
            <div key={entry.name} className="rounded-xl border border-white/10 bg-[#03161a] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-white">{entry.name}</p>
                  <p className="text-xs text-white/50">
                    Asistencias: {entry.attended} · Ausencias: {entry.noShows} · Pendientes: {entry.pending}
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[#00E676]">{entry.rate === '—' ? '—' : `${entry.rate}%`}</div>
                  <div className="text-[10px] uppercase tracking-wide text-white/50">asistencia</div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderPatients = () => (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <div className="mb-4 flex items-center gap-3">
        <button type="button" onClick={() => setSelectedView('overview')} className="inline-flex items-center gap-2 text-sm text-[#00E676]">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <h3 className="text-xl font-semibold text-[#F7F7F7]">Pacientes / Alumnos con fichas clínicas</h3>
      </div>

      <div className="space-y-3">
        {membersWithClinicalData.length === 0 ? (
          <p className="text-white/60">No hay fichas clínicas creadas aún.</p>
        ) : (
          membersWithClinicalData.map((member) => (
            <div key={member.id} className="rounded-xl border border-white/10 bg-[#03161a] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-white">{member.name}</p>
                  <p className="text-xs text-white/50">{member.email}</p>
                  <p className="mt-1 text-[11px] text-[#00E676]/80">{PROGRAM_LABELS[inferProgramFromPack(member.packName)]} · {member.packName}</p>
                </div>
                <div className="text-right text-xs text-white/60">
                  <div>{member.clinicalHistory?.length ?? 0} fichas</div>
                  <div>{member.status}</div>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {(member.clinicalHistory ?? []).slice(0, 3).map((evalItem) => (
                  <div key={evalItem.id} className="rounded-lg bg-white/5 p-2 text-sm text-white/80">
                    <div className="flex justify-between gap-2">
                      <span className="font-medium">{evalItem.jointOrArea}</span>
                      <span className="text-[#00E676]">EVA {evalItem.evaPain}/10</span>
                    </div>
                    <div className="text-xs text-white/60">
                      {evalItem.date} · ROM {evalItem.romDegrees}° · {evalItem.professional}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderNoShow = () => (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <BackHeader title={`Ausencias · ${PERIOD_LABELS[period]}`} />

      <div className="space-y-3">
        {noShowByPerson.length === 0 ? (
          <p className="text-white/60">No hay ausencias registradas en este periodo.</p>
        ) : (
          noShowByPerson.map((entry) => (
            <div key={entry.name} className="rounded-xl border border-white/10 bg-[#03161a] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-white">{entry.name}</p>
                  <p className="text-xs text-white/50">
                    No-shows: {entry.noShows} · Asistencias: {entry.attended}
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[#00E676]">{entry.noShows}</div>
                  <div className="text-[10px] uppercase tracking-wide text-white/50">ausencias</div>
                </div>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-[#00E676]"
                  style={{ width: `${Math.min(100, (entry.noShows / Math.max(1, entry.total)) * 100)}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderBalance = () => (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <div className="mb-4 flex items-center gap-3">
        <button type="button" onClick={() => setSelectedView('overview')} className="inline-flex items-center gap-2 text-sm text-[#00E676]">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <h3 className="text-xl font-semibold text-[#F7F7F7]">Saldo de clases por alumno</h3>
      </div>

      <div className="space-y-3">
        {sessionsByStudent.map((student) => (
          <div key={student.email} className="rounded-xl border border-white/10 bg-[#03161a] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-white">{student.name}</p>
                <p className="text-xs text-white/50">{student.email}</p>
                <p className="mt-1 text-[11px] text-white/40">{PROGRAM_LABELS[student.program]}</p>
              </div>
              <div className="text-right">
                <div className="font-bold text-[#00E676]">
                  {student.remaining}/{student.total}
                </div>
                <div className="text-[10px] uppercase tracking-wide text-white/50">clases</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderOccupancy = () => (
    <div className="rounded-xl border border-white/10 bg-white/5 p-6">
      <div className="mb-4 flex items-center gap-3">
        <button type="button" onClick={() => setSelectedView('overview')} className="inline-flex items-center gap-2 text-sm text-[#00E676]">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <h3 className="text-xl font-semibold text-[#F7F7F7]">Ocupación por entrenador y clase</h3>
      </div>

      <div className="space-y-4">
        {occupancyByInstructor.map((entry) => (
          <div key={entry.instructor} className="rounded-xl border border-white/10 bg-[#03161a] p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="font-semibold text-white">{entry.instructor}</p>
              <span className="font-bold text-[#00E676]">{entry.occupation}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/5">
              <div className="h-full rounded-full bg-[#00E676]" style={{ width: `${Math.min(100, Number(entry.occupation))}%` }} />
            </div>
            <p className="mt-2 text-xs text-white/50">
              {entry.totalBooked} reservas / {entry.totalCapacity} cupos
            </p>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-1 text-3xl font-bold text-[#F7F7F7]">Dashboard Pro Funcional</h1>
        <p className="text-sm text-white/60">
          Control granular de asistencia, economía y programas · relación cercana con cada cliente
        </p>
      </div>

      {selectedView === 'overview'
        ? renderOverview()
        : selectedView === 'attendance'
          ? renderAttendance()
          : selectedView === 'patients'
            ? renderPatients()
            : selectedView === 'no-show'
              ? renderNoShow()
              : selectedView === 'balance'
                ? renderBalance()
                : renderOccupancy()}
    </div>
  );
}
