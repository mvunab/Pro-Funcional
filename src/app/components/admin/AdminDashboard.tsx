import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BriefcaseBusiness,
  CalendarCheck2,
  CreditCard,
  LogOut,
  Moon,
  Sun,
  UserPlus,
  UserX,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  getMembers,
  GymMember,
  subscribeToMembers,
  subscribeToBookings,
  getUserBookings,
  UserBookingRecord,
} from '../../data/gymStore';
import { getAdminThemeTokens, useAdminTheme } from './adminTheme';

type PeriodFilter = 'day' | 'week' | 'month';

interface AdminDashboardProps {
  onNavigate?: (view: 'members' | 'staff' | 'payments' | 'risk') => void;
  onLogout?: () => void;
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
  const diff = day === 0 ? -6 : 1 - day;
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

/** Solo Hoy / Esta semana / Este mes son seleccionables: no invitar a filtrar si la fecha queda fuera de los tres. */
function isReachableViaPeriodFilters(dateStr: string, reference = new Date()): boolean {
  return (
    isInPeriod(dateStr, 'day', reference) ||
    isInPeriod(dateStr, 'week', reference) ||
    isInPeriod(dateStr, 'month', reference)
  );
}

function attendanceEmptyMessage(period: PeriodFilter, latestBookingDate: string | null): string {
  const periodLabel = PERIOD_LABELS[period].toLowerCase();
  if (!latestBookingDate) {
    return `Sin reservas ni asistencias en ${periodLabel}.`;
  }
  if (isReachableViaPeriodFilters(latestBookingDate)) {
    return `Sin reservas en ${periodLabel}. Hay actividad hasta ${latestBookingDate}; cambia el filtro para verla.`;
  }
  return `Sin reservas en ${periodLabel}. Última actividad registrada: ${latestBookingDate}.`;
}

function bookingHourLabel(booking: UserBookingRecord): string {
  const start = (booking.time || '').split(' - ')[0]?.trim() || '';
  if (/^\d{1,2}:\d{2}$/.test(start)) return start.slice(0, 5);
  return 'Sin hora';
}

function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
}

function formatCLP(value: number): string {
  return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(value);
}

function sessionTypeLabel(type?: UserBookingRecord['type']): string {
  if (type === 'kine') return 'Box / kine';
  if (type === 'functional') return 'Funcional grupal';
  return 'Sin tipo';
}

function statusLabel(status?: UserBookingRecord['status']): string {
  if (status === 'attended') return 'Asistió';
  if (status === 'no-show') return 'Ausente';
  if (status === 'cancelled') return 'Cancelada';
  return 'Pendiente';
}

export function AdminDashboard({ onNavigate, onLogout }: AdminDashboardProps) {
  const { mode, setMode } = useAdminTheme();
  const t = getAdminThemeTokens(mode);
  const [members, setMembers] = useState<GymMember[]>(getMembers);
  const [bookingsVersion, setBookingsVersion] = useState(0);
  const [period, setPeriod] = useState<PeriodFilter>('month');

  useEffect(() => subscribeToMembers(() => setMembers(getMembers())), []);
  useEffect(() => subscribeToBookings(() => setBookingsVersion((v) => v + 1)), []);

  const bookings = useMemo(() => getUserBookings(), [bookingsVersion, members]);
  const periodBookings = useMemo(
    () => bookings.filter((booking) => booking.status !== 'cancelled' && isInPeriod(booking.date, period)),
    [bookings, period],
  );

  const latestBookingDate = useMemo(() => {
    const dates = bookings.map((b) => b.date).filter(Boolean).sort();
    return dates.length ? dates[dates.length - 1] : null;
  }, [bookings]);

  const attendanceSeries = useMemo(() => {
    if (period === 'day') {
      const map = new Map<string, { key: string; label: string; asistencias: number; ausencias: number; pendientes: number }>();
      for (const booking of periodBookings) {
        const key = bookingHourLabel(booking);
        const current = map.get(key) ?? { key, label: key, asistencias: 0, ausencias: 0, pendientes: 0 };
        if (booking.status === 'attended') current.asistencias += 1;
        else if (booking.status === 'no-show') current.ausencias += 1;
        else current.pendientes += 1;
        map.set(key, current);
      }
      return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, 'es'));
    }

    const map = new Map<string, { key: string; label: string; asistencias: number; ausencias: number; pendientes: number }>();
    for (const booking of periodBookings) {
      const key = booking.date;
      const current = map.get(key) ?? { key, label: formatShortDate(key), asistencias: 0, ausencias: 0, pendientes: 0 };
      if (booking.status === 'attended') current.asistencias += 1;
      else if (booking.status === 'no-show') current.ausencias += 1;
      else current.pendientes += 1;
      map.set(key, current);
    }
    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [period, periodBookings]);

  const attendanceTotals = useMemo(() => {
    return periodBookings.reduce(
      (acc, booking) => {
        if (booking.status === 'attended') acc.asistencias += 1;
        else if (booking.status === 'no-show') acc.ausencias += 1;
        else acc.pendientes += 1;
        return acc;
      },
      { asistencias: 0, ausencias: 0, pendientes: 0 },
    );
  }, [periodBookings]);

  const attendanceRate =
    attendanceTotals.asistencias + attendanceTotals.ausencias > 0
      ? (
          (attendanceTotals.asistencias / (attendanceTotals.asistencias + attendanceTotals.ausencias)) *
          100
        ).toFixed(0)
      : '—';

  const programSeries = useMemo(() => {
    const counts = { kine: 0, functional: 0, unknown: 0 };
    for (const booking of periodBookings) {
      if (booking.type === 'kine') counts.kine += 1;
      else if (booking.type === 'functional') counts.functional += 1;
      else counts.unknown += 1;
    }
    return [
      { key: 'functional', name: 'Funcional grupal', value: counts.functional, fill: t.brand },
      { key: 'kine', name: 'Box / kine', value: counts.kine, fill: t.kine },
      ...(counts.unknown > 0
        ? [{ key: 'unknown', name: 'Sin tipo en dato', value: counts.unknown, fill: t.pending }]
        : []),
    ].filter((item) => item.value > 0);
  }, [periodBookings, t.brand, t.kine, t.pending]);

  const planPrices: Record<string, number> = { Basic: 45000, Standard: 85000, Premium: 120000 };
  const activeMembers = members.filter((member) => member.status === 'active');
  const economyByPlan = useMemo(() => {
    const plans = ['Basic', 'Standard', 'Premium'] as const;
    return plans
      .map((plan) => {
        const count = activeMembers.filter((member) => member.plan === plan).length;
        return {
          plan,
          alumnos: count,
          ingresoMensualEstimado: count * (planPrices[plan] || 0),
        };
      })
      .filter((row) => row.alumnos > 0);
  }, [activeMembers]);

  const economySnapshot = useMemo(() => {
    const mrr = economyByPlan.reduce((sum, row) => sum + row.ingresoMensualEstimado, 0);
    const deuda = members.reduce((sum, member) => sum + Math.max(0, -(member.balance || 0)), 0);
    const credito = members.reduce((sum, member) => sum + Math.max(0, member.balance || 0), 0);
    const sesionesSaldo = members.reduce((sum, member) => sum + (member.remainingSessions || 0), 0);
    return { mrr, deuda, credito, sesionesSaldo, activos: activeMembers.length };
  }, [economyByPlan, members, activeMembers.length]);

  const detailRows = useMemo(() => {
    return [...periodBookings]
      .sort((a, b) => b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || ''))
      .slice(0, 40);
  }, [periodBookings]);

  const topAbsenceList = useMemo(() => {
    const map = new Map<string, number>();
    for (const booking of periodBookings) {
      if (booking.status !== 'no-show' || !booking.userName) continue;
      map.set(booking.userName, (map.get(booking.userName) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, ausencias]) => ({ name, ausencias }))
      .sort((a, b) => b.ausencias - a.ausencias)
      .slice(0, 6);
  }, [periodBookings]);

  const primaryAxisLabel = period === 'day' ? 'Hora de bloque' : 'Fecha';
  const primaryTitle =
    period === 'day'
      ? 'Asistencia y ausencias por hora'
      : `Asistencia y ausencias por fecha · ${PERIOD_LABELS[period]}`;

  const kpiItems = [
    {
      label: 'Asistencias',
      value: String(attendanceTotals.asistencias),
      hint: PERIOD_LABELS[period],
      icon: CalendarCheck2,
    },
    {
      label: 'Ausencias',
      value: String(attendanceTotals.ausencias),
      hint: PERIOD_LABELS[period],
      icon: UserX,
    },
    {
      label: 'Tasa asistencia',
      value: attendanceRate === '—' ? '—' : `${attendanceRate}%`,
      hint: 'sobre eventos cerrados',
      icon: Users,
    },
    {
      label: 'MRR est.',
      value: formatCLP(economySnapshot.mrr),
      hint: 'snapshot actual',
      icon: Wallet,
    },
  ];

  const EmptyState = ({ message }: { message: string }) => (
    <div
      className={`flex h-[240px] items-center justify-center rounded-xl border border-dashed px-6 text-center text-sm sm:h-[280px] ${t.emptyBorder} ${t.emptyBg} ${t.emptyText}`}
    >
      {message}
    </div>
  );

  return (
    <div className={`space-y-4 sm:space-y-5 ${t.shellText}`}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0 flex-1 pr-0 sm:pr-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: t.brandText }}>
              Business intelligence
            </p>
            <h1 className={`mt-1 text-2xl font-bold sm:text-3xl ${t.title}`}>Dashboard operativo</h1>
            <p className={`mt-1 max-w-2xl text-sm ${t.muted}`}>
              Asistencia por periodo · economía como corte actual · programas solo con tipos reales de reserva.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-end sm:gap-4">
            <div
              data-testid="admin-theme-toggle"
              className={`inline-flex w-fit shrink-0 rounded-xl border p-1 ${t.controlBorder} ${t.controlBg}`}
              role="group"
              aria-label="Tema del panel"
            >
              <button
                type="button"
                onClick={() => setMode('light')}
                aria-pressed={mode === 'light'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  mode === 'light' ? t.controlActive : t.controlIdle
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> Claro
              </button>
              <button
                type="button"
                onClick={() => setMode('dark')}
                aria-pressed={mode === 'dark'}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  mode === 'dark' ? t.controlActive : t.controlIdle
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> Oscuro
              </button>
            </div>
            {onLogout && (
              <button
                type="button"
                data-testid="admin-logout"
                onClick={onLogout}
                aria-label="Cerrar sesión"
                className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${t.logoutBtn}`}
              >
                <LogOut className="h-4 w-4 text-rose-500" />
                <span>Cerrar Sesión</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <section className={`overflow-hidden rounded-2xl border ${t.panel}`}>
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {kpiItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`flex items-start gap-3 px-4 py-3.5 sm:px-5 sm:py-4 ${
                  index > 0 ? `border-t lg:border-t-0 lg:border-l ${t.divider}` : ''
                } ${index === 1 ? `border-l ${t.divider}` : ''} ${index === 3 ? `border-l ${t.divider}` : ''}`}
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#00E676]/15">
                  <Icon className="h-4 w-4 text-[#00E676]" />
                </div>
                <div className="min-w-0">
                  <p className={`text-[11px] font-medium ${t.faint}`}>{item.label}</p>
                  <p className={`truncate text-lg font-bold sm:text-xl ${t.title}`}>{item.value}</p>
                  <p className={`text-[10px] ${t.muted}`}>{item.hint}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className={`rounded-2xl border p-4 sm:p-5 ${t.panel}`}>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className={`text-lg font-semibold ${t.title}`}>{primaryTitle}</h2>
            <p className={`text-xs ${t.muted}`}>
              Unidad: sesiones · eje X: {primaryAxisLabel}
            </p>
          </div>
          <div className={`inline-flex self-start rounded-xl border p-1 ${t.controlBorder} ${t.controlBg}`} role="group" aria-label="Periodo de asistencia">
            {(Object.keys(PERIOD_LABELS) as PeriodFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold sm:px-3.5 sm:text-sm ${
                  period === key ? t.controlActive : t.controlIdle
                }`}
              >
                {PERIOD_LABELS[key]}
              </button>
            ))}
          </div>
        </div>

        {attendanceSeries.length === 0 ? (
          <EmptyState message={attendanceEmptyMessage(period, latestBookingDate)} />
        ) : (
          <div className="h-[280px] w-full min-w-0 sm:h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={attendanceSeries} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={t.axisTick} axisLine={{ stroke: t.axisLine }} tickLine={false} interval="preserveStartEnd" />
                <YAxis
                  allowDecimals={false}
                  tick={t.axisTick}
                  axisLine={false}
                  tickLine={false}
                  label={{ value: 'Sesiones', angle: -90, position: 'insideLeft', fill: t.axisLabel, fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={t.tooltip}
                  cursor={{ fill: t.cursorFill }}
                  formatter={(value: number, name: string) => [`${value} sesiones`, name]}
                  labelFormatter={(label) => `${primaryAxisLabel}: ${label}`}
                />
                <Legend
                  wrapperStyle={{ color: t.legend, fontSize: 12 }}
                  formatter={(value) => <span style={{ color: mode === 'light' ? '#334155' : t.legend }}>{value}</span>}
                />
                <Bar dataKey="asistencias" name="Asistencias" stackId="a" fill={t.brand} maxBarSize={42} />
                <Bar dataKey="ausencias" name="Ausencias" stackId="a" fill={t.danger} maxBarSize={42} />
                <Bar dataKey="pendientes" name="Pendientes" stackId="a" fill={t.pending} radius={[4, 4, 0, 0]} maxBarSize={42} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className={`rounded-2xl border p-4 sm:p-5 ${t.panel}`}>
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className={`text-lg font-semibold ${t.title}`}>Economía · snapshot actual</h2>
              <p className={`text-xs ${t.muted}`}>No histórico ni filtrado por periodo. Planes activos + saldos.</p>
            </div>
            <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${t.chip}`}>
              Snapshot
            </span>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: 'MRR est.', value: formatCLP(economySnapshot.mrr), accent: true },
              { label: 'Deuda', value: formatCLP(economySnapshot.deuda) },
              { label: 'Crédito', value: formatCLP(economySnapshot.credito) },
              { label: 'Activos', value: String(economySnapshot.activos) },
            ].map((item) => (
              <div key={item.label} className={`rounded-xl px-3 py-2 ${t.panelSoft}`}>
                <p className={`text-[10px] uppercase tracking-wide ${t.faint}`}>{item.label}</p>
                <p
                  className={`text-sm font-bold ${t.title}`}
                  style={item.accent ? { color: t.brandText } : undefined}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {economyByPlan.length === 0 ? (
            <EmptyState message="No hay alumnos activos con plan para estimar ingresos." />
          ) : (
            <div className="h-[220px] w-full min-w-0 sm:h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={economyByPlan} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.gridStroke} vertical={false} />
                  <XAxis dataKey="plan" tick={t.axisTick} axisLine={{ stroke: t.axisLine }} tickLine={false} />
                  <YAxis
                    tick={t.axisTick}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) =>
                      new Intl.NumberFormat('es-CL', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value))
                    }
                    label={{ value: 'CLP / mes', angle: -90, position: 'insideLeft', fill: t.axisLabel, fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={t.tooltip}
                    cursor={{ fill: t.cursorFill }}
                    formatter={(value: number, name: string) => {
                      if (name === 'ingresoMensualEstimado') return [formatCLP(value), 'Ingreso mensual est.'];
                      return [value, name];
                    }}
                    labelFormatter={(label) => `Plan ${label}`}
                  />
                  <Bar dataKey="ingresoMensualEstimado" name="Ingreso mensual est." fill={t.brand} radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className={`mt-2 text-[11px] ${t.faint}`}>
            Sesiones en saldo: {economySnapshot.sesionesSaldo}. Detalle transaccional en Pagos.
          </p>
        </section>

        <section className={`rounded-2xl border p-4 sm:p-5 ${t.panel}`}>
          <div className="mb-3">
            <h2 className={`text-lg font-semibold ${t.title}`}>Programas en el periodo</h2>
            <p className={`text-xs ${t.muted}`}>
              Categorías excluyentes por tipo de reserva ({PERIOD_LABELS[period].toLowerCase()}).
            </p>
          </div>

          {programSeries.length === 0 ? (
            <EmptyState message={`Sin sesiones tipadas en ${PERIOD_LABELS[period].toLowerCase()}.`} />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1.1fr] sm:items-center">
              <ul className="space-y-2">
                {programSeries.map((item) => {
                  const total = programSeries.reduce((sum, row) => sum + row.value, 0) || 1;
                  const pct = Math.round((item.value / total) * 100);
                  return (
                    <li key={item.key} className={`flex items-center justify-between rounded-xl px-3 py-2 ${t.panelSoft}`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.fill }} />
                        <span className={`truncate text-sm ${t.title}`}>{item.name}</span>
                      </div>
                      <span className={`shrink-0 text-sm font-semibold ${t.muted}`}>
                        {item.value} · {pct}%
                      </span>
                    </li>
                  );
                })}
                {topAbsenceList.length > 0 && (
                  <li className={`rounded-xl border border-dashed px-3 py-2 ${t.emptyBorder}`}>
                    <p className={`mb-1.5 text-[11px] font-semibold uppercase tracking-wide ${t.faint}`}>Más ausencias</p>
                    <div className="space-y-1">
                      {topAbsenceList.slice(0, 3).map((row) => (
                        <div key={row.name} className={`flex justify-between text-xs ${t.muted}`}>
                          <span className="truncate">{row.name}</span>
                          <span className="font-semibold text-[#E11D48]">{row.ausencias}</span>
                        </div>
                      ))}
                    </div>
                  </li>
                )}
              </ul>
              <div className="h-[220px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={programSeries}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={58}
                      outerRadius={86}
                      paddingAngle={2}
                      stroke={mode === 'light' ? '#FFFAF1' : '#041018'}
                      strokeWidth={3}
                    >
                      {programSeries.map((entry) => (
                        <Cell key={entry.key} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={t.tooltip}
                      formatter={(value: number, name: string) => [`${value} sesiones`, name]}
                    />
                    <Legend
                      wrapperStyle={{ color: t.legend, fontSize: 12 }}
                      formatter={(value) => <span style={{ color: mode === 'light' ? '#334155' : t.legend }}>{value}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className={`rounded-2xl border p-4 sm:p-5 ${t.panel}`}>
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className={`text-lg font-semibold ${t.title}`}>Detalle operativo</h2>
            <p className={`text-xs ${t.muted}`}>
              Reservas del periodo · {detailRows.length}
              {periodBookings.length > detailRows.length ? ` de ${periodBookings.length}` : ''} filas
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Alta cliente', view: 'members' as const, icon: UserPlus },
              { label: 'Personal', view: 'staff' as const, icon: BriefcaseBusiness },
              { label: 'Pagos', view: 'payments' as const, icon: CreditCard },
              { label: 'Inasistencias', view: 'risk' as const, icon: AlertTriangle },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.view}
                  type="button"
                  onClick={() => onNavigate?.(action.view)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${t.controlBorder} ${t.controlBg} ${t.controlIdle}`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#00E676]" /> {action.label}
                </button>
              );
            })}
          </div>
        </div>

        {detailRows.length === 0 ? (
          <div className={`rounded-xl border border-dashed px-4 py-8 text-center text-sm ${t.emptyBorder} ${t.emptyBg} ${t.emptyText}`}>
            {attendanceEmptyMessage(period, latestBookingDate)}
          </div>
        ) : (
          <div className={`-mx-1 overflow-x-auto rounded-xl border ${t.divider}`}>
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className={`text-[11px] uppercase tracking-wide ${t.tableHead}`}>
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Fecha</th>
                  <th className="px-3 py-2.5 font-semibold">Hora</th>
                  <th className="px-3 py-2.5 font-semibold">Alumno</th>
                  <th className="px-3 py-2.5 font-semibold">Bloque</th>
                  <th className="px-3 py-2.5 font-semibold">Programa</th>
                  <th className="px-3 py-2.5 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody>
                {detailRows.map((row) => (
                  <tr key={row.id} className={`border-t ${t.tableRow}`}>
                    <td className="whitespace-nowrap px-3 py-2.5">{row.date}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{bookingHourLabel(row)}</td>
                    <td className="px-3 py-2.5">{row.userName || '—'}</td>
                    <td className="max-w-[180px] truncate px-3 py-2.5" title={row.title}>
                      {row.title || '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">{sessionTypeLabel(row.type)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className={
                          row.status === 'attended'
                            ? 'font-medium'
                            : row.status === 'no-show'
                              ? 'font-medium text-[#E11D48]'
                              : t.muted
                        }
                        style={row.status === 'attended' ? { color: t.brandText } : undefined}
                      >
                        {statusLabel(row.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
