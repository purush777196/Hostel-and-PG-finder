import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, BedDouble, Bell, CheckCircle2, ChevronRight, CircleAlert, CreditCard, DoorOpen, LoaderCircle, Package, ShieldAlert, Wifi, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../../components/DashboardLayout';
import operations from '../../services/pgOperationsApi';

const TABS = [
  { id: 'overview', label: 'Overview & notices' },
  { id: 'bills', label: 'Rent, lease & bills' },
  { id: 'daily', label: 'Mess & laundry' },
  { id: 'amenities', label: 'Wi-Fi & add-ons' },
  { id: 'safety', label: 'Requests & safety' },
];
const MEALS = ['breakfast', 'lunch', 'snacks', 'dinner'];
const toArray = (value) => Array.isArray(value) ? value : [];
const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const dateOnly = () => new Date().toISOString().slice(0, 10);
const fmtDate = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const humanize = (value) => String(value || '—').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

const Field = ({ field, value, onChange }) => (
  <label className={`block ${field.wide ? 'sm:col-span-2' : ''}`}>
    <span className="mb-1.5 block text-xs font-semibold text-slate-600">{field.label}</span>
    {field.type === 'textarea' ? (
      <textarea rows={field.rows || 3} required={field.required} value={value ?? ''} placeholder={field.placeholder || ''} onChange={(event) => onChange(field.name, event.target.value)} className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100" />
    ) : field.type === 'checkbox' ? (
      <span className="flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-700"><input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(field.name, event.target.checked)} className="h-4 w-4 accent-sky-600" />{field.help || field.label}</span>
    ) : field.options ? (
      <select required={field.required} value={value ?? field.options[0]?.value ?? ''} onChange={(event) => onChange(field.name, event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100">
        {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    ) : (
      <input type={field.type || 'text'} required={field.required} min={field.min} step={field.step} value={value ?? ''} placeholder={field.placeholder || ''} onChange={(event) => onChange(field.name, field.type === 'number' ? event.target.value : event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100" />
    )}
  </label>
);

const FormCard = ({ title, description, fields, submitLabel, onSubmit, busy, onValuesChange, footer }) => {
  const initial = useMemo(() => Object.fromEntries(fields.map((field) => [field.name, field.defaultValue ?? (field.type === 'checkbox' ? false : '')])), [fields]);
  const [values, setValues] = useState(initial);
  useEffect(() => setValues(initial), [initial]);
  const setField = (name, value) => {
    const next = { ...values, [name]: value };
    setValues(next);
    onValuesChange?.(next);
  };
  const submit = async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value === '' ? undefined : value]));
    await onSubmit(payload, () => setValues(initial));
  };
  return <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="mb-4"><h3 className="font-bold text-slate-900">{title}</h3>{description && <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>}</div>
    <div className="grid gap-3 sm:grid-cols-2">{fields.map((field) => <Field key={field.name} field={field} value={values[field.name]} onChange={setField} />)}</div>
    {footer}
    <button disabled={busy} className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-wait disabled:opacity-60">{busy && <LoaderCircle className="h-4 w-4 animate-spin" />}{submitLabel || 'Save'}</button>
  </form>;
};

const Panel = ({ title, action, children, className = '' }) => <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}><div className="mb-4 flex items-center justify-between gap-3"><h3 className="font-bold text-slate-900">{title}</h3>{action}</div>{children}</section>;
const Empty = ({ children = 'Nothing to show yet.' }) => <p className="rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">{children}</p>;
const Status = ({ value }) => {
  const tone = ['paid', 'approved', 'returned', 'picked_up', 'active', 'completed'].includes(String(value).toLowerCase()) ? 'bg-emerald-50 text-emerald-700' : ['overdue', 'rejected', 'critical'].includes(String(value).toLowerCase()) ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700';
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${tone}`}>{humanize(value)}</span>;
};

export const StudentDashboard = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tenantId = user?._id || user?.id;
  const [tab, setTab] = useState(TABS.some((item) => item.id === searchParams.get('section')) ? searchParams.get('section') : 'overview');
  const [selectedDate, setSelectedDate] = useState(dateOnly());
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [mealPrefs, setMealPrefs] = useState({ breakfast: true, lunch: true, snacks: true, dinner: true });
  const [utilityResult, setUtilityResult] = useState(null);
  const [outpassDuration, setOutpassDuration] = useState(null);
  const [data, setData] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    const calls = {
      leases: operations.getLeases(), invoices: operations.getInvoices(), mess: operations.getMessAttendance(),
      messSummary: operations.getMessSummary(), laundry: operations.getLaundrySlots({ date: selectedDate }),
      wifi: operations.getWifiUsage(), devices: operations.getWifiDevices(), parking: operations.getParkingPermits(),
      appliances: operations.getApplianceRentals(), applianceSummary: operations.getApplianceSummary(), parcels: operations.getParcels(),
      outpasses: operations.getOutpasses(), transfers: operations.getTransfers(), maintenance: operations.getMaintenanceTickets(),
      housekeeping: operations.getHousekeepingRequests(), announcements: operations.getAnnouncements(), sos: operations.getSosAlerts(),
      emergency: tenantId ? operations.getEmergencyContact(tenantId) : Promise.resolve({}),
    };
    const entries = await Promise.all(Object.entries(calls).map(async ([key, call]) => {
      try { return [key, await call, null]; } catch (error) { return [key, [], error?.message || 'Unable to load this section.']; }
    }));
    const next = Object.fromEntries(entries.map(([key, value]) => [key, value]));
    setData(Object.fromEntries(Object.entries(next).map(([key, [value]]) => [key, value])));
    const errors = entries.filter(([, , error]) => error).map(([key, , error]) => `${humanize(key)}: ${error}`);
    if (errors.length) setToast({ kind: 'error', message: errors[0] });
    setLoading(false);
  }, [tenantId, selectedDate]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const requested = searchParams.get('section');
    setTab(TABS.some((item) => item.id === requested) ? requested : 'overview');
  }, [searchParams]);

  const act = async (action, successMessage, onSuccess) => {
    setBusy(true);
    try {
      const result = await action();
      setToast({ kind: 'success', message: successMessage });
      onSuccess?.(result);
      await load();
      return result;
    } catch (error) {
      setToast({ kind: 'error', message: error?.message || 'We could not save that. Please try again.' });
      return null;
    } finally { setBusy(false); }
  };

  const leases = toArray(data.leases);
  const lease = leases.find((item) => item.status === 'active') || leases[0] || {};
  const invoices = toArray(data.invoices);
  const nextInvoice = invoices.find((invoice) => invoice.status !== 'paid');
  const parcels = toArray(data.parcels);
  const pendingParcels = parcels.filter((parcel) => parcel.status === 'pending');
  const wifi = data.wifi || {};
  const outpasses = toArray(data.outpasses);
  const activeOutpass = outpasses.find((item) => ['pending', 'approved', 'checked_out', 'overdue'].includes(item.status));
  const percentUsed = Math.min(100, Math.max(0, Number(wifi.usedGb || 0) / Math.max(1, Number(wifi.totalAllocatedGb || 100)) * 100));
  const selectedAttendance = toArray(data.mess).find((item) => item.date === selectedDate);

  useEffect(() => {
    setMealPrefs({ breakfast: true, lunch: true, snacks: true, dinner: true, ...(selectedAttendance?.meals || {}) });
  }, [selectedAttendance]);

  const setTabById = (id) => { setTab(id); setSearchParams(id === 'overview' ? {} : { section: id }); setMobileNavOpen(false); };

  return <DashboardLayout>
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <header className="rounded-2xl bg-gradient-to-r from-sky-800 via-sky-700 to-indigo-800 p-5 text-white shadow-lg sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-200">Resident dashboard</p><h1 className="mt-1 truncate text-2xl font-bold sm:text-3xl">Welcome, {user?.name?.split(' ')[0] || 'resident'}</h1><p className="mt-1 truncate text-sm text-sky-100">{user?.email || 'Your hostel stay, all in one place'}</p><div className="mt-3 flex flex-wrap gap-2"><span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold"><BedDouble className="h-3.5 w-3.5" />{lease.roomNumber ? `Room ${lease.roomNumber}${lease.bedLabel ? ` · ${lease.bedLabel}` : ''}` : 'Room not assigned'}</span><span className="rounded-full bg-white/15 px-3 py-1.5 text-xs">{lease.propertyName || 'No active lease'}</span></div></div>
          <button onClick={() => setSosOpen(true)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-500 px-5 py-3 text-sm font-bold shadow-lg shadow-rose-950/20 transition hover:bg-rose-400 focus:outline-none focus:ring-2 focus:ring-white"><ShieldAlert className="h-5 w-5" /> Emergency SOS</button>
        </div>
      </header>

      {toast && <div role="status" className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${toast.kind === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}><span className="flex items-center gap-2">{toast.kind === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <CircleAlert className="h-4 w-4 shrink-0" />}{toast.message}</span><button aria-label="Dismiss message" onClick={() => setToast(null)}><X className="h-4 w-4" /></button></div>}

      <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        <button className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold text-slate-700 md:hidden" onClick={() => setMobileNavOpen((open) => !open)}>{TABS.find((item) => item.id === tab)?.label}<ChevronRight className={`h-4 w-4 transition-transform ${mobileNavOpen ? 'rotate-90' : ''}`} /></button>
        <nav aria-label="Resident dashboard sections" className={`${mobileNavOpen ? 'flex' : 'hidden'} flex-col gap-1 pb-1 md:flex md:flex-row md:pb-0`}>{TABS.map((item) => <button key={item.id} onClick={() => setTabById(item.id)} className={`rounded-xl px-4 py-2.5 text-left text-sm font-semibold transition md:text-center ${tab === item.id ? 'bg-sky-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`} aria-current={tab === item.id ? 'page' : undefined}>{item.label}</button>)}</nav>
      </div>

      {loading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading resident dashboard">{[1, 2, 3, 4, 5, 6].map((item) => <div key={item} className="h-32 animate-pulse rounded-2xl border border-slate-100 bg-white" />)}</div> : <>
        {tab === 'overview' && <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi title="Next rent due" value={nextInvoice ? money(nextInvoice.total) : 'All clear'} detail={nextInvoice ? `Due ${fmtDate(nextInvoice.dueDate)}` : 'No pending invoices'} icon={CreditCard} tone="amber" badge={nextInvoice?.status} />
            <Kpi title="Gate parcels" value={pendingParcels.length} detail="Waiting at reception" icon={Package} tone="sky" />
            <Kpi title="Wi-Fi remaining" value={`${Number(wifi.remainingGb ?? (Number(wifi.totalAllocatedGb || 100) - Number(wifi.usedGb || 0))).toFixed(1)} GB`} detail={wifi.throttled ? 'Speed throttled' : 'Connection active'} icon={Wifi} tone={wifi.throttled ? 'rose' : 'emerald'} badge={wifi.throttled ? 'Throttled' : 'Active'} />
            <Kpi title="Outpass status" value={activeOutpass ? humanize(activeOutpass.status) : 'In Hostel'} detail={activeOutpass ? `Return ${fmtDate(activeOutpass.expectedReturnTime)}` : 'No active leave request'} icon={DoorOpen} tone="indigo" />
          </div>
          <div className="grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
            <Panel title="Hostel noticeboard"><RecordList rows={toArray(data.announcements)} empty="No new announcements from your warden." render={(item) => <div key={item._id} className="flex gap-3 rounded-xl border border-slate-100 p-4"><span className={`mt-0.5 rounded-lg p-2 ${item.priority === 'urgent' ? 'bg-rose-50 text-rose-600' : 'bg-sky-50 text-sky-600'}`}><Bell className="h-4 w-4" /></span><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-slate-900">{item.title}</p><Status value={item.priority || 'normal'} /></div><p className="mt-1 text-sm text-slate-600">{item.message}</p><p className="mt-2 text-[11px] text-slate-400">{fmtDate(item.createdAt)}</p></div></div>} /></Panel>
            <Panel title="Quick actions"><div className="grid grid-cols-2 gap-3">{[['Pay rent', 'bills', CreditCard], ['Mess meals', 'daily', CheckCircle2], ['Request outpass', 'safety', DoorOpen], ['Report issue', 'safety', AlertTriangle]].map(([label, target, Icon]) => <button key={label} onClick={() => setTabById(target)} className="flex min-h-24 flex-col items-start justify-between rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-sky-300 hover:bg-sky-50"><Icon className="h-5 w-5 text-sky-700" /><span className="text-sm font-semibold text-slate-800">{label}</span></button>)}</div></Panel>
          </div>
          <Panel title="Recent updates"><RecordList rows={[...toArray(data.transfers), ...toArray(data.maintenance), ...toArray(data.housekeeping)].slice(0, 4)} empty="Your recent requests will appear here." render={(item) => <div key={item._id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0"><div><p className="text-sm font-semibold text-slate-800">{item.category || item.fromRoom ? `Request ${item.category || 'room transfer'}` : 'Room cleaning'}</p><p className="mt-0.5 text-xs text-slate-500">{item.description || `${item.fromRoom || ''} ${item.toRoom ? `→ ${item.toRoom}` : ''}`}</p></div><Status value={item.status} /></div>} /></Panel>
        </div>}

        {tab === 'bills' && <div className="space-y-5">
          <Panel title="Your active lease" action={<button onClick={() => setTabById('safety')} className="rounded-lg border border-sky-200 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-50">Request room transfer</button>}>
            {lease._id ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[['Property', lease.propertyName], ['Room & bed', `${lease.roomNumber || '—'}${lease.bedLabel ? ` · ${lease.bedLabel}` : ''}`], ['Monthly rent', money(lease.monthlyRent)], ['Security deposit', money(lease.securityDeposit)], ['Lock-in period', `${lease.lockInMonths || 0} months`], ['Lease starts', fmtDate(lease.startDate)], ['Lease ends', fmtDate(lease.endDate)], ['Status', humanize(lease.status) ]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-sm font-bold text-slate-900">{value || '—'}</p></div>)}</div> : <Empty>No lease has been linked to this account yet.</Empty>}
          </Panel>
          <Panel title="Monthly invoices" action={<select aria-label="Payment method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"><option value="upi">UPI</option><option value="card">Card</option><option value="netbanking">NetBanking</option></select>}><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-500"><tr className="border-b border-slate-100"><th className="pb-3 pr-4">Billing month</th><th className="pb-3 pr-4">Rent</th><th className="pb-3 pr-4">Utilities</th><th className="pb-3 pr-4">Add-ons</th><th className="pb-3 pr-4">Discount</th><th className="pb-3 pr-4">Total</th><th className="pb-3 pr-4">Status</th><th className="pb-3">Action</th></tr></thead><tbody>{invoices.map((invoice) => <tr key={invoice._id} className="border-b border-slate-50 last:border-0"><td className="py-3 pr-4 font-semibold">{invoice.month || '—'}</td><td className="py-3 pr-4">{money(invoice.rent)}</td><td className="py-3 pr-4">{money(invoice.utilities)}</td><td className="py-3 pr-4">{money(invoice.addOns)}</td><td className="py-3 pr-4">{money(invoice.discounts)}</td><td className="py-3 pr-4 font-bold">{money(invoice.total)}</td><td className="py-3 pr-4"><Status value={invoice.status} /></td><td className="py-3">{invoice.status !== 'paid' && <button disabled={busy} onClick={() => act(() => operations.payInvoice(invoice._id, paymentMethod), 'Invoice marked as paid.')} className="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">Pay now</button>}</td></tr>)}</tbody></table>{!invoices.length && <Empty>No invoices have been issued yet.</Empty>}</div></Panel>
          <div className="grid gap-5 lg:grid-cols-2">
            <FormCard title="Estimate a shared utility bill" description="Enter the bill total and number of roommates to calculate an even share." busy={busy} fields={[{ name: 'totalAmount', label: 'Total bill (₹)', type: 'number', min: 0, step: '0.01', required: true }, { name: 'roommates', label: 'Number of residents', type: 'number', min: 1, defaultValue: 2, required: true }]} submitLabel="Calculate split" onSubmit={async (payload) => { const occupants = Array.from({ length: Math.max(1, Number(payload.roommates) || 1) }, (_, i) => ({ tenantId: `roommate-${i + 1}` })); await act(() => operations.splitUtilityBill({ totalAmount: Number(payload.totalAmount), occupants }), 'Utility split calculated.', setUtilityResult); }} />
            {utilityResult && <Panel title="Estimated split"><p className="text-3xl font-bold text-sky-800">{money(utilityResult.shares?.[0]?.amount)}</p><p className="mt-1 text-sm text-slate-500">per resident · total bill {money(utilityResult.totalAmount)}</p></Panel>}
          </div>
          <FormCard title="Request a room transfer" busy={busy} fields={[{ name: 'fromRoom', label: 'Current room', defaultValue: lease.roomNumber || '', required: true }, { name: 'toRoom', label: 'Requested room', required: true }, { name: 'reason', label: 'Reason', type: 'textarea', wide: true, required: true }, { name: 'effectiveDate', label: 'Preferred move date', type: 'date', defaultValue: dateOnly(), required: true }]} submitLabel="Send transfer request" onSubmit={(payload) => act(() => operations.createTransferRequest(payload), 'Room transfer request sent.')} />
        </div>}

        {tab === 'daily' && <div className="grid gap-5 xl:grid-cols-2">
          <Panel title="Mess attendance" action={<input aria-label="Attendance date" type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs" />}><p className="mb-4 text-sm text-slate-500">Choose the meals you plan to have on {fmtDate(selectedDate)}.</p><div className="grid grid-cols-2 gap-3">{MEALS.map((meal) => <button key={meal} onClick={() => setMealPrefs((previous) => ({ ...previous, [meal]: !previous[meal] }))} className={`rounded-xl border px-4 py-3 text-sm font-semibold capitalize ${mealPrefs[meal] ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-500'}`}>{mealPrefs[meal] ? '✓ ' : ''}{meal}</button>)}</div><button disabled={busy} onClick={() => act(() => operations.submitMessAttendance({ date: selectedDate, meals: mealPrefs }), 'Meal preferences saved.')} className="mt-4 w-full rounded-xl bg-sky-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">Save meal preferences</button><div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Monthly meal summary</p><p className="mt-2 text-sm text-slate-700">{data.messSummary?.skippedMeals || 0} skipped meals · estimated rebate {money(data.messSummary?.estimatedRebate)}</p></div></Panel>
          <div className="space-y-5"><Panel title="Laundry slots" action={<input aria-label="Laundry date" type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs" />}><p className="mb-3 text-sm text-slate-500">Choose an open machine window for {fmtDate(selectedDate)}.</p><div className="space-y-2">{toArray(data.laundry).map((slot) => <div key={slot.slot} className="flex items-center justify-between rounded-xl border border-slate-100 p-3"><div><p className="text-sm font-semibold text-slate-800">{humanize(slot.slot)}</p><p className="text-xs text-slate-500">{slot.label}</p></div>{slot.booked ? <Status value="Booked" /> : <button disabled={busy} onClick={() => act(() => operations.bookLaundrySlot({ date: selectedDate, slot: slot.slot }), 'Laundry slot booked.')} className="rounded-lg border border-sky-200 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-50">Book slot</button>}</div>)}</div></Panel>
            <Panel title="Attendance history"><RecordList rows={toArray(data.mess).slice(0, 5)} empty="No meal preferences have been saved yet." render={(item) => <div key={item._id} className="flex items-center justify-between border-b border-slate-100 py-2.5 last:border-0"><span className="text-sm font-medium text-slate-700">{fmtDate(item.date)}</span><span className="text-xs text-slate-500">{MEALS.filter((meal) => item.meals?.[meal]).map(humanize).join(', ') || 'No meals selected'}</span></div>} /></Panel></div>
        </div>}

        {tab === 'amenities' && <div className="space-y-5"><Panel title="Wi-Fi quota & registered devices"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-3xl font-bold text-slate-900">{Number(wifi.usedGb || 0).toFixed(1)} <span className="text-base font-medium text-slate-500">/ {Number(wifi.totalAllocatedGb || 100).toFixed(0)} GB</span></p><p className="mt-1 text-sm text-slate-500">{Number(wifi.remainingGb ?? 0).toFixed(1)} GB remaining</p></div><Status value={wifi.throttled ? 'Throttled' : 'Active'} /></div><div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${percentUsed >= 90 ? 'bg-rose-500' : 'bg-sky-600'}`} style={{ width: `${percentUsed}%` }} /></div><div className="mt-5 grid gap-5 lg:grid-cols-2"><div><h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Registered devices</h4><RecordList rows={toArray(data.devices)} empty="No devices registered." render={(item) => <div key={item._id} className="flex items-center justify-between border-b border-slate-100 py-2 last:border-0"><span className="font-mono text-sm text-slate-700">{item.macAddress}</span><span className="text-xs capitalize text-slate-500">{item.deviceType}</span></div>} /></div><FormCard title="Register a device" busy={busy} fields={[{ name: 'macAddress', label: 'MAC address', placeholder: 'A4:5E:60:12:34:56', required: true }, { name: 'deviceType', label: 'Device type', options: ['laptop', 'smartphone', 'tablet', 'other'].map((value) => ({ value, label: humanize(value) })) }]} submitLabel="Register device" onSubmit={(payload) => act(() => operations.registerWifiDevice(payload), 'Wi-Fi device registered.')} /></div></Panel>
          <div className="grid gap-5 lg:grid-cols-2"><Panel title="Parking permit"><RecordList rows={toArray(data.parking)} empty="No parking permit on file." render={(item) => <div key={item._id} className="flex items-center justify-between border-b border-slate-100 py-3 last:border-0"><div><p className="text-sm font-semibold text-slate-800">{humanize(item.vehicleType)}</p><p className="text-xs text-slate-500">{item.registrationNumber || 'Registration pending'}</p></div><Status value={item.status} /></div>} /></Panel><FormCard title="Request a parking permit" busy={busy} fields={[{ name: 'vehicleType', label: 'Vehicle type', options: ['bicycle', 'two_wheeler', 'car'].map((value) => ({ value, label: humanize(value) })) }, { name: 'registrationNumber', label: 'Registration number', placeholder: 'Optional for bicycles' }]} submitLabel="Request permit" onSubmit={(payload) => act(() => operations.requestParkingPermit(payload), 'Parking request submitted.')} /></div>
          <div className="grid gap-5 lg:grid-cols-2"><Panel title="Appliance add-ons"><div className="mb-3 flex gap-6 text-sm"><span><b>{money(data.applianceSummary?.monthlyTotal)}</b><span className="ml-1 text-slate-500">monthly</span></span><span><b>{money(data.applianceSummary?.depositTotal)}</b><span className="ml-1 text-slate-500">deposit</span></span></div><RecordList rows={toArray(data.appliances)} empty="No appliance rentals currently active." render={(item) => <div key={item._id} className="flex items-center justify-between border-b border-slate-100 py-2 last:border-0"><span className="text-sm font-medium">{humanize(item.applianceType)}</span><span className="text-xs text-slate-500">{money(item.monthlyFee)}/mo · {humanize(item.status)}</span></div>} /></Panel><FormCard title="Request an appliance" busy={busy} fields={[{ name: 'applianceType', label: 'Appliance', options: ['air_cooler', 'mini_fridge', 'study_desk', 'ergonomic_chair', 'mattress', 'heater'].map((value) => ({ value, label: humanize(value) })) }, { name: 'monthlyFee', label: 'Monthly fee (₹)', type: 'number', min: 0, defaultValue: 0 }, { name: 'deposit', label: 'Refundable deposit (₹)', type: 'number', min: 0, defaultValue: 0 }]} submitLabel="Request add-on" onSubmit={(payload) => act(() => operations.requestApplianceRental(payload), 'Appliance request sent.')} /></div>
        </div>}

        {tab === 'safety' && <div className="space-y-5"><div className="grid gap-5 lg:grid-cols-2"><Panel title="Gate parcels"><RecordList rows={parcels} empty="No parcels have been logged for you." render={(item) => <div key={item._id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0"><div><p className="text-sm font-semibold text-slate-800">{item.carrier || 'Courier'} · {item.trackingId || 'No tracking ID'}</p><p className="text-xs text-slate-500">Received {fmtDate(item.receivedAt)}</p>{item.coldStorage && <p className="mt-1 text-xs font-semibold text-amber-700">Cold storage item — collect promptly</p>}</div><Status value={item.status} /></div>} /></Panel><Panel title="Outpass history"><RecordList rows={outpasses} empty="No outpass requests yet." render={(item) => <div key={item._id} className="border-b border-slate-100 py-3 last:border-0"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-slate-800">{humanize(item.reason)}</p><Status value={item.status} /></div><p className="mt-1 text-xs text-slate-500">{fmtDate(item.departureTime)} – {fmtDate(item.expectedReturnTime)} {item.guardianApproved && '· Guardian approved'}</p></div>} /></Panel></div>
          <div className="grid gap-5 lg:grid-cols-2"><FormCard title="Request an outpass" description="Requests longer than 24 hours need warden approval. Please share your expected return time." busy={busy} onValuesChange={(values) => { const start = new Date(values.departureTime); const end = new Date(values.expectedReturnTime); const hours = Number.isFinite(start.getTime()) && Number.isFinite(end.getTime()) ? Math.max(0, (end - start) / 3600000) : null; setOutpassDuration(hours); }} footer={outpassDuration !== null && <p className={`mt-3 rounded-lg px-3 py-2 text-xs font-semibold ${outpassDuration > 24 ? 'bg-amber-50 text-amber-800' : 'bg-slate-50 text-slate-600'}`}>Trip duration: {outpassDuration.toFixed(1)} hours{outpassDuration > 24 ? ' · Warden approval is required for trips over 24 hours.' : ''}</p>} fields={[{ name: 'reason', label: 'Reason for leave', options: ['home_visit', 'medical', 'academic', 'personal', 'emergency'].map((value) => ({ value, label: humanize(value) })) }, { name: 'departureTime', label: 'Departure', type: 'datetime-local', required: true }, { name: 'expectedReturnTime', label: 'Expected return', type: 'datetime-local', required: true }, { name: 'guardianApproved', label: 'Guardian has approved this trip', type: 'checkbox', help: 'Guardian has approved this trip' }]} submitLabel="Submit outpass" onSubmit={(payload) => act(() => operations.createOutpass(payload), 'Outpass request sent to your warden.')} /><FormCard title="Report a maintenance issue" busy={busy} fields={[{ name: 'category', label: 'Issue type', options: ['electrical', 'plumbing', 'furniture', 'appliance', 'cleanliness', 'other'].map((value) => ({ value, label: humanize(value) })) }, { name: 'priority', label: 'Priority', options: ['normal', 'high', 'urgent'].map((value) => ({ value, label: humanize(value) })) }, { name: 'description', label: 'Describe the issue', type: 'textarea', wide: true, required: true }]} submitLabel="Report issue" onSubmit={(payload) => act(() => operations.createMaintenanceTicket(payload), 'Maintenance issue reported.')} /></div>
          <div className="grid gap-5 lg:grid-cols-2"><Panel title="Maintenance requests"><RecordList rows={toArray(data.maintenance)} empty="No maintenance tickets yet." render={(item) => <div key={item._id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0"><div><p className="text-sm font-semibold">{humanize(item.category)}</p><p className="text-xs text-slate-500">{item.description}</p></div><Status value={item.status} /></div>} /></Panel><FormCard title="Schedule room cleaning" busy={busy} fields={[{ name: 'scheduledDate', label: 'Preferred date', type: 'date', defaultValue: dateOnly(), required: true }, { name: 'slot', label: 'Time slot', options: ['morning', 'afternoon', 'evening'].map((value) => ({ value, label: humanize(value) })) }, { name: 'cleaningType', label: 'Cleaning type', options: ['regular', 'deep_clean', 'linen_change'].map((value) => ({ value, label: humanize(value) })) }]} submitLabel="Schedule cleaning" onSubmit={(payload) => act(() => operations.scheduleHousekeeping(payload), 'Cleaning request scheduled.')} /></div>
          <div className="grid gap-5 lg:grid-cols-2"><Panel title="Housekeeping schedule"><RecordList rows={toArray(data.housekeeping)} empty="No cleaning requests scheduled." render={(item) => <div key={item._id} className="flex items-center justify-between border-b border-slate-100 py-2.5 last:border-0"><span className="text-sm">{fmtDate(item.scheduledDate)} · {humanize(item.slot)}</span><Status value={item.status} /></div>} /></Panel><EmergencyContactCard tenantId={tenantId} value={data.emergency || {}} busy={busy} onSave={(payload) => act(() => operations.saveEmergencyContact(tenantId, payload), 'Emergency contact saved.')} /></div>
          <Panel title="Emergency SOS history"><RecordList rows={toArray(data.sos)} empty="No SOS alerts. Use Emergency SOS if you need immediate help." render={(item) => <div key={item._id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0"><div><p className="text-sm font-semibold">{humanize(item.category)} · Room {item.roomNumber || lease.roomNumber || '—'}</p><p className="text-xs text-slate-500">{item.description} · {fmtDate(item.createdAt)}</p>{item.notifiedContacts?.length > 0 && <p className="mt-1 text-xs text-slate-500">Notified: {item.notifiedContacts.join(', ')}</p>}</div><Status value={item.status} /></div>} /></Panel>
        </div>}
      </>}
    </div>

    {sosOpen && <SosModal roomNumber={lease.roomNumber} busy={busy} onClose={() => setSosOpen(false)} onSubmit={(payload) => act(() => operations.triggerSosAlert(payload), 'Emergency alert sent to your warden and listed contacts.', () => setSosOpen(false))} />}
  </DashboardLayout>;
};

function Kpi({ title, value, detail, icon: Icon, tone, badge }) {
  const palettes = { amber: 'bg-amber-50 text-amber-700', sky: 'bg-sky-50 text-sky-700', emerald: 'bg-emerald-50 text-emerald-700', rose: 'bg-rose-50 text-rose-700', indigo: 'bg-indigo-50 text-indigo-700' };
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p><p className="mt-2 truncate text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div><span className={`rounded-xl p-2.5 ${palettes[tone]}`}><Icon className="h-5 w-5" /></span></div>{badge && <div className="mt-3"><Status value={badge} /></div>}</div>;
}
function RecordList({ rows, empty, render }) { return rows.length ? <div>{rows.map(render)}</div> : <Empty>{empty}</Empty>; }
function EmergencyContactCard({ tenantId, value, busy, onSave }) {
  if (!tenantId) return <Panel title="Guardian emergency contact"><Empty>Sign in to manage your contact.</Empty></Panel>;
  const fields = [{ name: 'guardianName', label: 'Guardian name', required: true }, { name: 'relation', label: 'Relation', required: true }, { name: 'phone', label: '10-digit phone number', type: 'tel', required: true }, { name: 'bloodGroup', label: 'Blood group', options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((value) => ({ value, label: value })) }, { name: 'medicalNotes', label: 'Medical notes', type: 'textarea', wide: true }];
  return <FormCard key={value?._id || 'guardian'} title="Guardian emergency contact" description="Keep a trusted contact available for the warden in an emergency." fields={fields.map((field) => ({ ...field, defaultValue: value?.[field.name] || '' }))} busy={busy} submitLabel="Save contact" onSubmit={onSave} />;
}
function SosModal({ roomNumber, busy, onClose, onSubmit }) {
  const [category, setCategory] = useState('medical');
  const [description, setDescription] = useState('');
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><form onSubmit={(event) => { event.preventDefault(); onSubmit({ category, roomNumber, description }); }} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="sos-title"><div className="flex items-start justify-between"><div><span className="inline-flex rounded-xl bg-rose-50 p-2.5 text-rose-700"><ShieldAlert className="h-5 w-5" /></span><h2 id="sos-title" className="mt-3 text-xl font-bold text-slate-900">Send emergency SOS</h2><p className="mt-1 text-sm text-slate-500">The warden and your registered emergency contacts will be notified.</p></div><button type="button" onClick={onClose} aria-label="Close SOS form" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div><div className="mt-5 space-y-4"><Field field={{ name: 'category', label: 'Emergency type', options: ['medical', 'security', 'fire', 'power_hazard', 'other'].map((value) => ({ value, label: humanize(value) })) }} value={category} onChange={(_, value) => setCategory(value)} /><Field field={{ name: 'description', label: 'What is happening?', type: 'textarea', required: true }} value={description} onChange={(_, value) => setDescription(value)} /><p className="text-xs text-slate-500">Room {roomNumber || 'not assigned'}</p></div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button><button disabled={busy || !description.trim()} className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50">Send alert</button></div></form></div>;
}

export default StudentDashboard;
