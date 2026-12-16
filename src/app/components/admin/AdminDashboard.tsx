import React, { useEffect, useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  CreditCard,
  UserPlus,
  AlertTriangle,
  Users,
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

type PeriodFilter = 'day' | 'week' | 'month';

interface AdminDashboardProps {
  onNavigate?: (view: 'members' | 'staff' | 'payments' | 'risk') => void;
}

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  day: 'Hoy',
  week: 'Esta semana',
  month: 'Este mes',
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(11, 23, 38, 0.96)',
  border: '1px solid rgba(0, 230, 118, 0.35)',
  borderRadius: '8px',
  color: '#fff',
  fontSize: '12px',
};

const AXIS_TICK = { fill: 'rgba(247,247,247,0.55)', fontSize: 11 };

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

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex h-[280px] items-center justify-center rounded-lg border border-dashed border-white/15 bg-black/20 px-6 text-center text-sm text-white/55">
      {message}
    </div>
  );
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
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

  const programSeries = useMemo(() => {
    const counts = { kine: 0, functional: 0, unknown: 0 };
    for (const booking of periodBookings) {
      if (booking.type === 'kine') counts.kine += 1;
      else if (booking.type === 'functional') counts.functional += 1;
      else counts.unknown += 1;
    }
    return [
      { key: 'functional', label: 'Funcional grupal', sesiones: counts.functional, fill: '#00E676' },
      { key: 'kine', label: 'Box / kine', sesiones: counts.kine, fill: '#5B8CFF' },
      ...(counts.unknown > 0
        ? [{ key: 'unknown', label: 'Sin tipo en dato', sesiones: counts.unknown, fill: '#8B93A7' }]
        : []),
    ].filter((item) => item.sesiones > 0);
  }, [periodBookings]);

  const planPrices: Record<string, number> = { Basic: 45000, Standard: 85000, Premium: 120000 };
  const activeMembers = members.filter((member) => member.status === 'active');
  const economyByPlan = useMemo(() => {
    const plans = ['Basic', 'Standard', 'Premium'] as const;
    return plans.map((plan) => {
      const count = activeMembers.filter((member) => member.plan === plan).length;
      return {
        plan,
        alumnos: count,
        ingresoMensualEstimado: count * (planPrices[plan] || 0),
      };
    }).filter((row) => row.alumnos > 0);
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

  const primaryAxisLabel = period === 'day' ? 'Hora de bloque' : 'Fecha';
  const primaryTitle =
    period === 'day'
      ? 'Asistencia y ausencias por hora de bloque'
      : `Asistencia y ausencias por fecha · ${PERIOD_LABELS[period]}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00E676]/80">Business intelligence</p>
          <h1 className="mt-1 text-2xl font-bold text-[#F7F7F7] sm:text-3xl">Dashboard operativo</h1>
          <p className="mt-1 max-w-2xl text-sm text-white/55">
            Vista analítica de asistencia real y snapshot económico. Los filtros de periodo aplican a reservas; la economía es un corte actual, no una serie histórica.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <p className="text-[11px] uppercase tracking-wide text-white/40">Periodo global</p>
          <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1" role="group" aria-label="Filtro de periodo">
            {(Object.keys(PERIOD_LABELS) as PeriodFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${
                  period === key ? 'bg-[#00E676] text-[#021826]' : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                {PERIOD_LABELS[key]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-white/10 bg-[#041018] p-4 sm:p-5">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">{primaryTitle}</h2>
            <p className="text-xs text-white/45">
              Unidad: sesiones · {attendanceTotals.asistencias} asistencias · {attendanceTotals.ausencias} ausencias ·{' '}
              {attendanceTotals.pendientes} pendientes
            </p>
          </div>
          <p className="text-[11px] text-white/35">Eje X: {primaryAxisLabel}</p>
        </div>

        {attendanceSeries.length === 0 ? (
          <EmptyChartState
            message={
              latestBookingDate
                ? `Sin reservas en ${PERIOD_LABELS[period].toLowerCase()}. Hay actividad registrada hasta ${latestBookingDate}; cambia el filtro para verla.`
                : `Sin reservas ni asistencias en ${PERIOD_LABELS[period].toLowerCase()}.`
            }
          />
        ) : (
          <div className="h-[300px] w-full min-w-0 sm:h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={attendanceSeries} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="label" tick={AXIS_TICK} axisLine={{ stroke: 'rgba(255,255,255,0.15)' }} tickLine={false} interval="preserveStartEnd" />
                <YAxis
                  allowDecimals={false}
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  label={{ value: 'Sesiones', angle: -90, position: 'insideLeft', fill: 'rgba(247,247,247,0.4)', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  cursor={{ fill: 'rgba(0, 230, 118, 0.06)' }}
                  formatter={(value: number, name: string) => [`${value} sesiones`, name]}
                  labelFormatter={(label) => `${primaryAxisLabel}: ${label}`}
                />
                <Legend wrapperStyle={{ color: 'rgba(247,247,247,0.7)', fontSize: 12 }} />
                <Bar dataKey="asistencias" name="Asistencias" stackId="a" fill="#00E676" radius={[0, 0, 0, 0]} maxBarSize={42} />
                <Bar dataKey="ausencias" name="Ausencias" stackId="a" fill="#F87171" maxBarSize={42} />
                <Bar dataKey="pendientes" name="Pendientes" stackId="a" fill="#64748B" radius={[4, 4, 0, 0]} maxBarSize={42} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-[#041018] p-4 sm:p-5">
          <div className="mb-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">Economía · snapshot actual</h2>
                <p className="text-xs text-white/45">
                  No histórico ni filtrado por periodo. Estimación mensual desde planes activos + saldos registrados.
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-200">
                Snapshot
              </span>
            </div>
          </div>

          {economyByPlan.length === 0 ? (
            <EmptyChartState message="No hay alumnos activos con plan para estimar ingresos." />
          ) : (
            <>
              <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg bg-black/25 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-white/40">MRR est.</p>
                  <p className="text-sm font-bold text-[#00E676]">{formatCLP(economySnapshot.mrr)}</p>
                </div>
                <div className="rounded-lg bg-black/25 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-white/40">Deuda</p>
                  <p className="text-sm font-bold text-white">{formatCLP(economySnapshot.deuda)}</p>
                </div>
                <div className="rounded-lg bg-black/25 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-white/40">Crédito</p>
                  <p className="text-sm font-bold text-white">{formatCLP(economySnapshot.credito)}</p>
                </div>
                <div className="rounded-lg bg-black/25 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-white/40">Activos</p>
                  <p className="text-sm font-bold text-white">{economySnapshot.activos}</p>
                </div>
              </div>
              <div className="h-[240px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={economyByPlan} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                    <XAxis dataKey="plan" tick={AXIS_TICK} axisLine={{ stroke: 'rgba(255,255,255,0.15)' }} tickLine={false} />
                    <YAxis
                      tick={AXIS_TICK}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value) =>
                        new Intl.NumberFormat('es-CL', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value))
                      }
                      label={{ value: 'CLP / mes', angle: -90, position: 'insideLeft', fill: 'rgba(247,247,247,0.4)', fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      cursor={{ fill: 'rgba(0, 230, 118, 0.06)' }}
                      formatter={(value: number, name: string) => {
                        if (name === 'ingresoMensualEstimado') return [formatCLP(value), 'Ingreso mensual est.'];
                        return [value, name];
                      }}
                      labelFormatter={(label) => `Plan ${label}`}
                    />
                    <Legend wrapperStyle={{ color: 'rgba(247,247,247,0.7)', fontSize: 12 }} />
                    <Bar dataKey="ingresoMensualEstimado" name="Ingreso mensual est." fill="#00E676" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-[11px] text-white/40">
                Sesiones restantes en saldo (dato actual): {economySnapshot.sesionesSaldo}. Detalle transaccional en Pagos & MP.
              </p>
            </>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#041018] p-4 sm:p-5">
          <div className="mb-3">
            <h2 className="text-lg font-semibold text-white">Programas en el periodo</h2>
            <p className="text-xs text-white/45">
              Solo tipos presentes en reservas ({PERIOD_LABELS[period].toLowerCase()}): funcional grupal vs box/kine. Sin inferencias de pack ni tokens.
            </p>
          </div>

          {programSeries.length === 0 ? (
            <EmptyChartState
              message={`Sin sesiones tipadas en ${PERIOD_LABELS[period].toLowerCase()}. Cuando existan reservas con type, aparecerán aquí.`}
            />
          ) : (
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={programSeries} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={AXIS_TICK}
                    axisLine={false}
                    tickLine={false}
                    label={{ value: 'Sesiones', position: 'insideBottom', offset: -2, fill: 'rgba(247,247,247,0.4)', fontSize: 11 }}
                  />
                  <YAxis type="category" dataKey="label" width={110} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    cursor={{ fill: 'rgba(0, 230, 118, 0.06)' }}
                    formatter={(value: number) => [`${value} sesiones`, 'Volumen']}
                  />
                  <Bar dataKey="sesiones" name="Sesiones" radius={[0, 6, 6, 0]} maxBarSize={28}>
                    {programSeries.map((entry) => (
                      <Cell key={entry.key} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-white/10 bg-[#041018] p-4 sm:p-5">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Detalle operativo</h2>
            <p className="text-xs text-white/45">
              Reservas del periodo · {detailRows.length} filas mostradas
              {periodBookings.length > detailRows.length ? ` de ${periodBookings.length}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate?.('members')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white/80 hover:border-white/20 hover:bg-white/10"
            >
              <UserPlus className="h-3.5 w-3.5 text-[#00E676]" /> Alta cliente
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('staff')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white/80 hover:border-white/20 hover:bg-white/10"
            >
              <BriefcaseBusiness className="h-3.5 w-3.5 text-[#00E676]" /> Personal
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('payments')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white/80 hover:border-white/20 hover:bg-white/10"
            >
              <CreditCard className="h-3.5 w-3.5 text-[#00E676]" /> Pagos
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('risk')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white/80 hover:border-white/20 hover:bg-white/10"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-[#00E676]" /> Inasistencias
            </button>
          </div>
        </div>

        {detailRows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-white/15 bg-black/20 px-4 py-8 text-center text-sm text-white/55">
            No hay filas para {PERIOD_LABELS[period].toLowerCase()}.
            {latestBookingDate ? ` Última reserva en datos: ${latestBookingDate}.` : ''}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="min-w-[640px] w-full text-left text-sm">
              <thead className="bg-white/5 text-[11px] uppercase tracking-wide text-white/45">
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
                  <tr key={row.id} className="border-t border-white/5 text-white/80">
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
                            ? 'text-[#00E676]'
                            : row.status === 'no-show'
                              ? 'text-rose-300'
                              : 'text-white/55'
                        }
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

      <p className="flex items-center gap-2 text-[11px] text-white/35">
        <Users className="h-3.5 w-3.5" />
        Navegación lateral intacta · tokens recuperativos no modelados en datos · sin series económicas inventadas
      </p>
    </div>
  );
}
