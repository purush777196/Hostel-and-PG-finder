import React, { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  Home,
  Utensils,
  Shirt,
  Wifi,
  Package,
  Calendar,
  Wrench,
  AlertTriangle,
  Phone,
  Shield,
  Car,
  Cpu,
  Droplets,
  Zap,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Bell,
  ChevronDown,
  ChevronUp,
  Plus,
  Minus,
  Eye,
  Edit,
  Trash2,
  ArrowRight,
  FileText,
  DollarSign,
  BarChart2,
  AlertCircle,
  User,
  Key,
  Mail,
  MapPin,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import {
  getLeases,
  getInvoices,
  payInvoice,
  getMaintenanceTickets,
  createMaintenanceTicket,
  getHousekeepingRequests,
  createHousekeepingRequest,
  getMessAttendance,
  markMessAttendance,
  getMessSummary,
  getLaundrySlots,
  createLaundrySlot,
  getParcels,
  getOverdueParcels,
  getOutpasses,
  createOutpass,
  updateOutpassStatus,
  getNightRollCall,
  getParkingPermits,
  createParkingPermit,
  getParkingOccupancy,
  getApplianceRentals,
  createApplianceRental,
  getApplianceSummary,
  getWifiDevices,
  createWifiDevice,
  getWifiUsage,
  getEmergencyContact,
  updateEmergencyContact,
  getSosAlerts,
  createSosAlert,
  getSosSummary,
} from '../../services/pgOperationsApi';

const MEAL_SLOTS = ['breakfast', 'lunch', 'snacks', 'dinner'];
const LAUNDRY_SLOTS = ['morning', 'afternoon', 'evening', 'night'];
const SOS_CATEGORIES = ['medical', 'security', 'fire', 'power_hazard', 'other'];
const OUTPASS_REASONS = ['home_visit', 'medical', 'academic', 'personal', 'emergency'];
const VEHICLE_TYPES = ['bicycle', 'two_wheeler', 'car'];
const APPLIANCE_TYPES = ['air_cooler', 'mini_fridge', 'study_desk', 'ergonomic_chair', 'mattress', 'heater'];

export const StudentDashboard = ({ onNavigate, user }) => {
  const [activeTab, setActiveTab] = useState('rent');
  const [loading, setLoading] = useState({});
  const [error, setError] = useState('');

  // Data states
  const [leases, setLeases] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [housekeepingRequests, setHousekeepingRequests] = useState([]);
  const [messAttendance, setMessAttendance] = useState([]);
  const [messSummary, setMessSummary] = useState(null);
  const [laundrySlots, setLaundrySlots] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [overdueParcels, setOverdueParcels] = useState([]);
  const [outpasses, setOutpasses] = useState([]);
  const [nightRollCall, setNightRollCall] = useState(null);
  const [parkingPermits, setParkingPermits] = useState([]);
  const [parkingOccupancy, setParkingOccupancy] = useState(null);
  const [applianceRentals, setApplianceRentals] = useState([]);
  const [applianceSummary, setApplianceSummary] = useState(null);
  const [wifiDevices, setWifiDevices] = useState([]);
  const [wifiUsage, setWifiUsage] = useState(null);
  const [emergencyContact, setEmergencyContact] = useState(null);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [sosSummary, setSosSummary] = useState(null);

  // Modal/form states
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [showHousekeepingModal, setShowHousekeepingModal] = useState(false);
  const [showOutpassModal, setShowOutpassModal] = useState(false);
  const [showSosModal, setShowSosModal] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [showParkingModal, setShowParkingModal] = useState(false);
  const [showApplianceModal, setShowApplianceModal] = useState(false);
  const [showWifiModal, setShowWifiModal] = useState(false);

  // Form data
  const [maintenanceForm, setMaintenanceForm] = useState({ title: '', category: 'plumbing', priority: 'medium', description: '' });
  const [housekeepingForm, setHousekeepingForm] = useState({ scheduledDate: '', slot: 'morning', cleaningType: 'regular' });
  const [outpassForm, setOutpassForm] = useState({ reason: 'personal', departureTime: '', expectedReturnTime: '', guardianApproved: false });
  const [sosForm, setSosForm] = useState({ category: 'medical', description: '', roomNumber: '' });
  const [emergencyForm, setEmergencyForm] = useState({ contactName: '', relation: '', phone: '', bloodGroup: 'unknown', medicalNotes: '' });
  const [parkingForm, setParkingForm] = useState({ vehicleType: 'two_wheeler', registrationNumber: '' });
  const [applianceForm, setApplianceForm] = useState({ applianceType: 'air_cooler', serialNumber: '' });
  const [wifiForm, setWifiForm] = useState({ macAddress: '', deviceType: 'smartphone' });
  const [messOptOuts, setMessOptOuts] = useState({});

  const tenantId = user?.id || 'tenant-1';
  const propertyId = user?.propertyId || 'property-1';
  const roomNumber = user?.roomNumber || '101';

  // Data fetching
  const fetchAllData = useCallback(async () => {
    setLoading({ ...loading, all: true });
    try {
      const [
        leasesRes,
        invoicesRes,
        maintenanceRes,
        housekeepingRes,
        messAttendanceRes,
        messSummaryRes,
        laundryRes,
        parcelsRes,
        overdueRes,
        outpassesRes,
        nightRollCallRes,
        parkingRes,
        parkingOccupancyRes,
        applianceRes,
        applianceSummaryRes,
        wifiRes,
        wifiUsageRes,
        emergencyRes,
        sosRes,
        sosSummaryRes,
      ] = await Promise.allSettled([
        getLeases({ tenantId, propertyId }),
        getInvoices({ tenantId, propertyId }),
        getMaintenanceTickets({ tenantId, propertyId }),
        getHousekeepingRequests({ tenantId, propertyId }),
        getMessAttendance({ tenantId, propertyId }),
        getMessSummary({ propertyId, targetDate: new Date().toISOString().split('T')[0], totalActiveResidents: 50 }),
        getLaundrySlots({ tenantId, propertyId }),
        getParcels({ tenantId, propertyId }),
        getOverdueParcels({ propertyId }),
        getOutpasses({ tenantId, propertyId }),
        getNightRollCall({ propertyId, totalActiveResidents: 50 }),
        getParkingPermits({ tenantId, propertyId }),
        getParkingOccupancy({ propertyId }),
        getApplianceRentals({ tenantId, propertyId }),
        getApplianceSummary({ propertyId }),
        getWifiDevices({ tenantId, propertyId }),
        getWifiUsage({ tenantId, propertyId, baseQuotaGb: 100, usedGb: 45 }),
        getEmergencyContact(tenantId),
        getSosAlerts({ tenantId, propertyId }),
        getSosSummary({ propertyId }),
      ]);

      if (leasesRes.status === 'fulfilled') setLeases(leasesRes.value.data || []);
      if (invoicesRes.status === 'fulfilled') setInvoices(invoicesRes.value.data || []);
      if (maintenanceRes.status === 'fulfilled') setMaintenanceTickets(maintenanceRes.value.data || []);
      if (housekeepingRes.status === 'fulfilled') setHousekeepingRequests(housekeepingRes.value.data || []);
      if (messAttendanceRes.status === 'fulfilled') setMessAttendance(messAttendanceRes.value.data || []);
      if (messSummaryRes.status === 'fulfilled') setMessSummary(messSummaryRes.value.data);
      if (laundryRes.status === 'fulfilled') setLaundrySlots(laundryRes.value.data || []);
      if (parcelsRes.status === 'fulfilled') setParcels(parcelsRes.value.data || []);
      if (overdueRes.status === 'fulfilled') setOverdueParcels(overdueRes.value.data?.overdueParcels || []);
      if (outpassesRes.status === 'fulfilled') setOutpasses(outpassesRes.value.data || []);
      if (nightRollCallRes.status === 'fulfilled') setNightRollCall(nightRollCallRes.value.data);
      if (parkingRes.status === 'fulfilled') setParkingPermits(parkingRes.value.data || []);
      if (parkingOccupancyRes.status === 'fulfilled') setParkingOccupancy(parkingOccupancyRes.value.data);
      if (applianceRes.status === 'fulfilled') setApplianceRentals(applianceRes.value.data || []);
      if (applianceSummaryRes.status === 'fulfilled') setApplianceSummary(applianceSummaryRes.value.data);
      if (wifiRes.status === 'fulfilled') setWifiDevices(wifiRes.value.data || []);
      if (wifiUsageRes.status === 'fulfilled') setWifiUsage(wifiUsageRes.value.data);
      if (emergencyRes.status === 'fulfilled') setEmergencyContact(emergencyRes.value.data);
      if (sosRes.status === 'fulfilled') setSosAlerts(sosRes.value.data || []);
      if (sosSummaryRes.status === 'fulfilled') setSosSummary(sosSummaryRes.value.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading({ ...loading, all: false });
    }
  }, [tenantId, propertyId]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Handlers
  const handleMaintenanceSubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, maintenance: true });
    try {
      await createMaintenanceTicket({ ...maintenanceForm, tenantId, propertyId, roomId: roomNumber });
      setShowMaintenanceModal(false);
      setMaintenanceForm({ title: '', category: 'plumbing', priority: 'medium', description: '' });
      const res = await getMaintenanceTickets({ tenantId, propertyId });
      setMaintenanceTickets(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to create maintenance ticket');
    } finally {
      setLoading({ ...loading, maintenance: false });
    }
  };

  const handleHousekeepingSubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, housekeeping: true });
    try {
      await createHousekeepingRequest({ ...housekeepingForm, tenantId, propertyId, roomId: roomNumber });
      setShowHousekeepingModal(false);
      setHousekeepingForm({ scheduledDate: '', slot: 'morning', cleaningType: 'regular' });
      const res = await getHousekeepingRequests({ tenantId, propertyId });
      setHousekeepingRequests(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to schedule housekeeping');
    } finally {
      setLoading({ ...loading, housekeeping: false });
    }
  };

  const handleMessToggle = async (mealSlot) => {
    const current = messOptOuts[mealSlot] || false;
    const newOptOuts = { ...messOptOuts, [mealSlot]: !current };
    setMessOptOuts(newOptOuts);
    try {
      await markMessAttendance({ tenantId, propertyId, mealDate: new Date().toISOString().split('T')[0], mealSlot, optedOut: !current });
      const res = await getMessAttendance({ tenantId, propertyId });
      setMessAttendance(res.data || []);
    } catch (err) {
      setMessOptOuts(messOptOuts);
      setError(err.message || 'Failed to update meal preference');
    }
  };

  const handleLaundryBook = async (machineId, slot, date) => {
    setLoading({ ...loading, laundry: true });
    try {
      await createLaundrySlot({ tenantId, propertyId, machineId, bookingDate: date, slot });
      const res = await getLaundrySlots({ tenantId, propertyId });
      setLaundrySlots(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to book laundry slot');
    } finally {
      setLoading({ ...loading, laundry: false });
    }
  };

  const handleOutpassSubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, outpass: true });
    try {
      await createOutpass({ ...outpassForm, tenantId, propertyId, roomNumber });
      setShowOutpassModal(false);
      setOutpassForm({ reason: 'personal', departureTime: '', expectedReturnTime: '', guardianApproved: false });
      const res = await getOutpasses({ tenantId, propertyId });
      setOutpasses(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to request outpass');
    } finally {
      setLoading({ ...loading, outpass: false });
    }
  };

  const handleSosSubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, sos: true });
    try {
      await createSosAlert({ ...sosForm, tenantId, propertyId, roomNumber });
      setShowSosModal(false);
      setSosForm({ category: 'medical', description: '', roomNumber });
      const res = await getSosAlerts({ tenantId, propertyId });
      setSosAlerts(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to trigger SOS');
    } finally {
      setLoading({ ...loading, sos: false });
    }
  };

  const handleEmergencySubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, emergency: true });
    try {
      await updateEmergencyContact(tenantId, emergencyForm);
      setShowEmergencyModal(false);
      const res = await getEmergencyContact(tenantId);
      setEmergencyContact(res.data);
    } catch (err) {
      setError(err.message || 'Failed to update emergency contact');
    } finally {
      setLoading({ ...loading, emergency: false });
    }
  };

  const handleParkingSubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, parking: true });
    try {
      await createParkingPermit({ ...parkingForm, tenantId, propertyId, roomNumber });
      setShowParkingModal(false);
      setParkingForm({ vehicleType: 'two_wheeler', registrationNumber: '' });
      const res = await getParkingPermits({ tenantId, propertyId });
      setParkingPermits(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to register parking permit');
    } finally {
      setLoading({ ...loading, parking: false });
    }
  };

  const handleApplianceSubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, appliance: true });
    try {
      await createApplianceRental({ ...applianceForm, tenantId, propertyId, roomNumber });
      setShowApplianceModal(false);
      setApplianceForm({ applianceType: 'air_cooler', serialNumber: '' });
      const res = await getApplianceRentals({ tenantId, propertyId });
      setApplianceRentals(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to request appliance rental');
    } finally {
      setLoading({ ...loading, appliance: false });
    }
  };

  const handleWifiSubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, wifi: true });
    try {
      await createWifiDevice({ ...wifiForm, tenantId, propertyId, roomNumber });
      setShowWifiModal(false);
      setWifiForm({ macAddress: '', deviceType: 'smartphone' });
      const res = await getWifiDevices({ tenantId, propertyId });
      setWifiDevices(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to register Wi-Fi device');
    } finally {
      setLoading({ ...loading, wifi: false });
    }
  };

  const handleInvoicePay = async (invoiceId, amount) => {
    setLoading({ ...loading, payment: true });
    try {
      await payInvoice(invoiceId, { amount, method: 'upi' });
      const res = await getInvoices({ tenantId, propertyId });
      setInvoices(res.data || []);
    } catch (err) {
      setError(err.message || 'Payment failed');
    } finally {
      setLoading({ ...loading, payment: false });
    }
  };

  const activeLease = leases.find(l => l.status === 'active');
  const pendingInvoices = invoices.filter(i => i.status !== 'paid');
  const activeOutpass = outpasses.find(o => ['approved', 'checked_out'].includes(o.status));
  const activeSos = sosAlerts.find(s => ['active', 'acknowledged'].includes(s.status));

  const tabs = [
    { id: 'rent', label: 'Rent & Bills', icon: CreditCard },
    { id: 'daily', label: 'Daily Life', icon: Home },
    { id: 'requests', label: 'Requests & Parcels', icon: Package },
    { id: 'emergency', label: 'Emergency', icon: AlertTriangle },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Welcome back, {user?.name || 'Resident'}</p>
        </div>
        <button
          onClick={() => fetchAllData()}
          disabled={loading.all}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
        >
          <Loader2 className={`w-4 h-4 ${loading.all ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-xs font-semibold underline">Dismiss</button>
        </div>
      )}

      {/* SOS Alert Banner */}
      {activeSos && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <p className="font-semibold text-rose-800">Active Emergency Alert</p>
                <p className="text-sm text-rose-600">{activeSos.category.toUpperCase()} - {activeSos.description || 'No description'}</p>
              </div>
            </div>
            <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
              activeSos.status === 'active' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
            }`}>
              {activeSos.status}
            </span>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {activeTab === 'rent' && (
        <div className="space-y-6">
          {/* Active Lease Summary */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Home className="w-5 h-5 text-indigo-600" />
              Active Lease
            </h2>
            {activeLease ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs font-medium text-slate-500">Room</p>
                  <p className="text-lg font-bold text-slate-900">{activeLease.roomId} - Bed {activeLease.bedNumber}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs font-medium text-slate-500">Monthly Rent</p>
                  <p className="text-lg font-bold text-slate-900">₹{activeLease.monthlyRent.toLocaleString('en-IN')}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs font-medium text-slate-500">Security Deposit</p>
                  <p className="text-lg font-bold text-slate-900">₹{activeLease.securityDeposit.toLocaleString('en-IN')}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs font-medium text-slate-500">Lock-in Ends</p>
                  <p className="text-lg font-bold text-slate-900">{activeLease.lockInMonths} months</p>
                </div>
              </div>
            ) : (
              <p className="text-slate-500">No active lease found</p>
            )}
          </section>

          {/* Invoices */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Monthly Invoices
              </h2>
              {pendingInvoices.length > 0 && (
                <span className="px-2.5 py-1 text-xs font-semibold bg-amber-50 text-amber-700 rounded-full">
                  {pendingInvoices.length} Pending
                </span>
              )}
            </div>
            {invoices.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No invoices found</p>
            ) : (
              <div className="space-y-3">
                {invoices.map((invoice) => (
                  <div key={invoice._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{invoice.billingMonth}</span>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                            invoice.status === 'paid' ? 'bg-emerald-50 text-emerald-700' :
                            invoice.status === 'overdue' ? 'bg-rose-50 text-rose-700' :
                            invoice.status === 'partially_paid' ? 'bg-amber-50 text-amber-700' :
                            'bg-slate-50 text-slate-700'
                          }`}>
                            {invoice.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">
                          Rent: ₹{invoice.baseRent} | Food: ₹{invoice.foodCharges} | Electricity: ₹{invoice.electricityCharges}
                          {invoice.lateFee > 0 && ` | Late Fee: ₹${invoice.lateFee}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-lg font-bold text-slate-900">₹{invoice.netPayable}</p>
                          <p className="text-xs text-slate-500">Net Payable</p>
                        </div>
                        {invoice.status !== 'paid' && (
                          <button
                            onClick={() => handleInvoicePay(invoice._id, invoice.balanceDue)}
                            disabled={loading.payment}
                            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
                          >
                            Pay ₹{invoice.balanceDue}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Utility Split */}
          {activeLease && !activeLease.utilitiesIncluded?.electricity && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-600" />
                Utility Bill Split
              </h2>
              <p className="text-sm text-slate-500">Utility bills are split equally among roommates. View your share in the invoice breakdown above.</p>
            </section>
          )}
        </div>
      )}

      {activeTab === 'daily' && (
        <div className="space-y-6">
          {/* Mess Attendance */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Utensils className="w-5 h-5 text-emerald-600" />
              Today's Meals
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {MEAL_SLOTS.map((slot) => {
                const optedOut = messOptOuts[slot] || messAttendance.find(m => m.mealSlot === slot && m.mealDate === new Date().toISOString().split('T')[0])?.optedOut;
                return (
                  <button
                    key={slot}
                    onClick={() => handleMessToggle(slot)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      optedOut
                        ? 'border-rose-300 bg-rose-50 text-rose-700'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    <p className="font-semibold capitalize">{slot}</p>
                    <p className="text-xs mt-1">{optedOut ? 'Opted Out' : 'Opted In'}</p>
                  </button>
                );
              })}
            </div>
            {messSummary && (
              <div className="mt-4 p-4 bg-slate-50 rounded-xl grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-slate-900">{messSummary.expectedMeals}</p>
                  <p className="text-xs text-slate-500">Expected Meals</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{messSummary.optedOutCount}</p>
                  <p className="text-xs text-slate-500">Opted Out</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{messSummary.totalActiveResidents}</p>
                  <p className="text-xs text-slate-500">Total Residents</p>
                </div>
              </div>
            )}
          </section>

          {/* Laundry Slots */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Shirt className="w-5 h-5 text-sky-600" />
              Laundry Slots
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-200">
                    <th className="pb-2">Date</th>
                    <th className="pb-2">Machine</th>
                    <th className="pb-2">Slot</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {laundrySlots.length === 0 ? (
                    <tr><td colSpan={4} className="py-8 text-center text-slate-500">No laundry bookings</td></tr>
                  ) : (
                    laundrySlots.map((slot) => (
                      <tr key={slot._id} className="border-b border-slate-100">
                        <td className="py-2">{slot.bookingDate}</td>
                        <td className="py-2">{slot.machineId}</td>
                        <td className="py-2 capitalize">{slot.slot}</td>
                        <td className="py-2">
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                            slot.status === 'booked' ? 'bg-sky-50 text-sky-700' :
                            slot.status === 'completed' ? 'bg-emerald-50 text-emerald-700' :
                            'bg-slate-50 text-slate-700'
                          }`}>
                            {slot.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <button
              onClick={() => setShowLaundryModal(true)}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              <Plus className="w-4 h-4" /> Book New Slot
            </button>
          </section>

          {/* Wi-Fi Usage */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Wifi className="w-5 h-5 text-indigo-600" />
              Wi-Fi Data Usage
            </h2>
            {wifiUsage && (
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600">Used</span>
                    <span className="font-semibold text-slate-900">{wifiUsage.usedGb} GB / {wifiUsage.totalAllocatedGb} GB</span>
                  </div>
                  <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        wifiUsage.isThrottled ? 'bg-rose-500' : 'bg-indigo-600'
                      }`}
                      style={{ width: `${wifiUsage.usagePercent}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {wifiUsage.isThrottled ? '⚠️ Throttled - No data remaining' : `${wifiUsage.remainingGb} GB remaining (${wifiUsage.usagePercent}% used)`}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-2xl font-bold text-slate-900">{wifiUsage.baseQuotaGb} GB</p>
                    <p className="text-xs text-slate-500">Base Quota</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-2xl font-bold text-slate-900">{wifiUsage.topupDataGb} GB</p>
                    <p className="text-xs text-slate-500">Top-up Data</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-2xl font-bold text-slate-900">₹{wifiUsage.topupCost}</p>
                    <p className="text-xs text-slate-500">Top-up Cost</p>
                  </div>
                </div>
              </div>
            )}
            <button
              onClick={() => setShowWifiModal(true)}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              <Plus className="w-4 h-4" /> Register Device
            </button>
          </section>

          {/* Parking & Appliances */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Car className="w-5 h-5 text-slate-600" />
                Parking Permit
              </h2>
              {parkingPermits.length > 0 ? (
                <div className="space-y-3">
                  {parkingPermits.map((permit) => (
                    <div key={permit._id} className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                          <Car className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div>
                          <p className="font-semibold capitalize">{permit.vehicleType.replace('_', ' ')}</p>
                          <p className="text-sm text-slate-500">{permit.registrationNumber || 'No registration'}</p>
                        </div>
                      </div>
                      <span className="px-2 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-full">Active</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 mb-4">No parking permit registered</p>
              )}
              <button
                onClick={() => setShowParkingModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                <Plus className="w-4 h-4" /> Register Vehicle
              </button>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-violet-600" />
                Add-on Appliances
              </h2>
              {applianceRentals.length > 0 ? (
                <div className="space-y-3">
                  {applianceRentals.map((rental) => (
                    <div key={rental._id} className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center">
                          <Cpu className="w-5 h-5 text-violet-600" />
                        </div>
                        <div>
                          <p className="font-semibold capitalize">{rental.applianceType.replace('_', ' ')}</p>
                          <p className="text-sm text-slate-500">₹{rental.monthlyFee}/mo + ₹{rental.deposit} deposit</p>
                        </div>
                      </div>
                      <span className="px-2 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-full">Active</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 mb-4">No appliance rentals</p>
              )}
              <button
                onClick={() => setShowApplianceModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                <Plus className="w-4 h-4" /> Request Appliance
              </button>
            </section>
          </div>
        </div>
      )}

      {activeTab === 'requests' && (
        <div className="space-y-6">
          {/* Maintenance Tickets */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Wrench className="w-5 h-5 text-orange-600" />
                Maintenance Tickets
              </h2>
              <button
                onClick={() => setShowMaintenanceModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                <Plus className="w-4 h-4" /> New Ticket
              </button>
            </div>
            {maintenanceTickets.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No maintenance tickets</p>
            ) : (
              <div className="space-y-3">
                {maintenanceTickets.map((ticket) => (
                  <div key={ticket._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{ticket.title}</span>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                            ticket.status === 'open' ? 'bg-sky-50 text-sky-700' :
                            ticket.status === 'in_progress' ? 'bg-amber-50 text-amber-700' :
                            ticket.status === 'resolved' ? 'bg-emerald-50 text-emerald-700' :
                            'bg-slate-50 text-slate-700'
                          }`}>
                            {ticket.status.replace('_', ' ')}
                          </span>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                            ticket.priority === 'urgent' ? 'bg-rose-50 text-rose-700' :
                            ticket.priority === 'high' ? 'bg-orange-50 text-orange-700' :
                            ticket.priority === 'medium' ? 'bg-amber-50 text-amber-700' :
                            'bg-slate-50 text-slate-700'
                          }`}>
                            {ticket.priority}
                          </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">{ticket.category} • {new Date(ticket.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Housekeeping */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Shirt className="w-5 h-5 text-emerald-600" />
                Housekeeping
              </h2>
              <button
                onClick={() => setShowHousekeepingModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                <Plus className="w-4 h-4" /> Schedule Cleaning
              </button>
            </div>
            {housekeepingRequests.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No housekeeping requests</p>
            ) : (
              <div className="space-y-3">
                {housekeepingRequests.map((req) => (
                  <div key={req._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 capitalize">{req.cleaningType.replace('_', ' ')}</span>
                          <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-sky-50 text-sky-700">{req.slot}</span>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                            req.status === 'scheduled' ? 'bg-sky-50 text-sky-700' :
                            req.status === 'in_progress' ? 'bg-amber-50 text-amber-700' :
                            req.status === 'completed' ? 'bg-emerald-50 text-emerald-700' :
                            'bg-slate-50 text-slate-700'
                          }`}>
                            {req.status}
                          </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">{req.scheduledDate} • Room {req.roomId}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Gate Parcels */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-indigo-600" />
              Gate Parcels
            </h2>
            {parcels.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No parcels</p>
            ) : (
              <div className="space-y-3">
                {parcels.map((parcel) => (
                  <div key={parcel._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{parcel.carrier.toUpperCase()}</span>
                        {parcel.requiresColdStorage && (
                          <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 flex items-center gap-1">
                            <Droplets className="w-3 h-3" /> Cold Storage
                          </span>
                        )}
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                          parcel.status === 'received' ? 'bg-sky-50 text-sky-700' :
                          parcel.status === 'notified' ? 'bg-amber-50 text-amber-700' :
                          'bg-emerald-50 text-emerald-700'
                        }`}>
                          {parcel.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">Tracking: {parcel.trackingId || 'N/A'} • Room {parcel.roomNumber}</p>
                    </div>
                    {parcel.status === 'received' || parcel.status === 'notified' ? (
                      <button
                        onClick={() => pickupParcel(parcel._id, { claimedById: tenantId })}
                        className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                      >
                        Mark Picked Up
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
            {overdueParcels.length > 0 && (
              <div className="mt-4 p-4 bg-rose-50 border border-rose-200 rounded-xl">
                <p className="font-semibold text-rose-800 mb-2">⚠️ {overdueParcels.length} Overdue Parcel(s)</p>
                <ul className="text-sm text-rose-700 space-y-1">
                  {overdueParcels.slice(0, 3).map((p) => (
                    <li key={p.id}>Room {p.roomNumber} - {p.requiresColdStorage ? 'Cold Storage' : 'Standard'} ({p.hoursHeld.toFixed(1)}h held)</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Outpasses */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-violet-600" />
                Leave / Outpass
              </h2>
              <button
                onClick={() => setShowOutpassModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                <Plus className="w-4 h-4" /> Request Leave
              </button>
            </div>
            {outpasses.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No outpass requests</p>
            ) : (
              <div className="space-y-3">
                {outpasses.map((outpass) => (
                  <div key={outpass._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 capitalize">{outpass.reason.replace('_', ' ')}</span>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                            outpass.status === 'pending' ? 'bg-sky-50 text-sky-700' :
                            outpass.status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                            outpass.status === 'checked_out' ? 'bg-amber-50 text-amber-700' :
                            outpass.status === 'returned' ? 'bg-slate-50 text-slate-700' :
                            'bg-rose-50 text-rose-700'
                          }`}>
                            {outpass.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">
                          {new Date(outpass.departureTime).toLocaleString()} - {new Date(outpass.expectedReturnTime).toLocaleString()}
                          ({outpass.durationHours?.toFixed(1)} hrs)
                        </p>
                      </div>
                      {outpass.status === 'approved' && (
                        <button
                          onClick={() => updateOutpassStatus(outpass._id, { status: 'checked_out', reviewedBy: tenantId })}
                          className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                        >
                          Check Out
                        </button>
                      )}
                      {outpass.status === 'checked_out' && (
                        <button
                          onClick={() => updateOutpassStatus(outpass._id, { status: 'returned', reviewedBy: tenantId })}
                          className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                        >
                          Mark Returned
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {nightRollCall && (
              <div className="mt-4 p-4 bg-slate-50 rounded-xl grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-slate-900">{nightRollCall.expectedInHostelCount}</p>
                  <p className="text-xs text-slate-500">Expected In Hostel</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-amber-600">{nightRollCall.awayCount}</p>
                  <p className="text-xs text-slate-500">Away on Outpass</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-rose-600">{nightRollCall.overdueReturnCount}</p>
                  <p className="text-xs text-slate-500">Overdue Returns</p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'emergency' && (
        <div className="space-y-6">
          {/* Emergency Contact */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Phone className="w-5 h-5 text-rose-600" />
                Emergency Contact
              </h2>
              <button
                onClick={() => {
                  if (emergencyContact) setEmergencyForm({
                    contactName: emergencyContact.contactName,
                    relation: emergencyContact.relation,
                    phone: emergencyContact.phone,
                    bloodGroup: emergencyContact.bloodGroup,
                    medicalNotes: emergencyContact.medicalNotes,
                  });
                  setShowEmergencyModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                {emergencyContact ? <Edit className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {emergencyContact ? 'Edit' : 'Add'} Contact
              </button>
            </div>
            {emergencyContact ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs font-medium text-slate-500">Name & Relation</p>
                  <p className="font-semibold text-slate-900">{emergencyContact.contactName} ({emergencyContact.relation})</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs font-medium text-slate-500">Phone</p>
                  <p className="font-semibold text-slate-900">{emergencyContact.phone}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs font-medium text-slate-500">Blood Group</p>
                  <p className="font-semibold text-slate-900">{emergencyContact.bloodGroup}</p>
                </div>
                {emergencyContact.medicalNotes && (
                  <div className="sm:col-span-3 p-4 bg-slate-50 rounded-xl">
                    <p className="text-xs font-medium text-slate-500">Medical Notes</p>
                    <p className="text-slate-700">{emergencyContact.medicalNotes}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-slate-500">No emergency contact configured. Please add one for safety.</p>
            )}
          </section>

          {/* SOS Button */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-rose-600" />
              Emergency SOS
            </h2>
            {activeSos ? (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-rose-800">ACTIVE ALERT: {activeSos.category.toUpperCase()}</p>
                    <p className="text-sm text-rose-600">{activeSos.description || 'No description'}</p>
                    <p className="text-xs text-rose-500 mt-1">Status: {activeSos.status} • Triggered: {new Date(activeSos.triggeredAt).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-2">
                    {activeSos.status === 'active' && (
                      <button
                        onClick={() => acknowledgeSosAlert(activeSos._id, { acknowledgedBy: tenantId })}
                        className="px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg"
                      >
                        Acknowledge
                      </button>
                    )}
                    {activeSos.status === 'acknowledged' && (
                      <button
                        onClick={() => resolveSosAlert(activeSos._id, { resolvedBy: tenantId, resolutionNotes: 'Self-resolved' })}
                        className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <button
                onClick={() => {
                  setSosForm({ ...sosForm, roomNumber });
                  setShowSosModal(true);
                }}
                className="w-full py-6 rounded-xl bg-rose-50 border-2 border-dashed border-rose-300 flex flex-col items-center justify-center gap-3 hover:bg-rose-100 transition-colors"
              >
                <AlertTriangle className="w-12 h-12 text-rose-500" />
                <span className="text-xl font-bold text-rose-700">Trigger Emergency SOS</span>
                <span className="text-sm text-rose-500">Medical • Security • Fire • Power Hazard • Other</span>
              </button>
            )}

            {sosAlerts.length > 0 && !activeSos && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Recent Alerts</h3>
                <div className="space-y-2">
                  {sosAlerts.slice(0, 5).map((alert) => (
                    <div key={alert._id} className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`w-2 h-2 rounded-full ${alert.severity === 'critical' ? 'bg-rose-500' : alert.severity === 'high' ? 'bg-orange-500' : 'bg-amber-500'}`}></span>
                        <div>
                          <p className="font-medium capitalize">{alert.category}</p>
                          <p className="text-xs text-slate-500">{new Date(alert.triggeredAt).toLocaleString()}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                        alert.status === 'resolved' ? 'bg-emerald-50 text-emerald-700' :
                        alert.status === 'acknowledged' ? 'bg-amber-50 text-amber-700' :
                        'bg-rose-50 text-rose-700'
                      }`}>
                        {alert.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Modals */}
      {showMaintenanceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">New Maintenance Ticket</h3>
            <form onSubmit={handleMaintenanceSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Title (min 5 chars)"
                value={maintenanceForm.title}
                onChange={(e) => setMaintenanceForm({ ...maintenanceForm, title: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
              />
              <select
                value={maintenanceForm.category}
                onChange={(e) => setMaintenanceForm({ ...maintenanceForm, category: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {['plumbing', 'electrical', 'wifi', 'cleaning', 'furniture', 'appliance', 'security', 'other'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={maintenanceForm.priority}
                onChange={(e) => setMaintenanceForm({ ...maintenanceForm, priority: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {['low', 'medium', 'high', 'urgent'].map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <textarea
                placeholder="Description"
                value={maintenanceForm.description}
                onChange={(e) => setMaintenanceForm({ ...maintenanceForm, description: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                rows={3}
              />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowMaintenanceModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.maintenance} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.maintenance ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showHousekeepingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">Schedule Cleaning</h3>
            <form onSubmit={handleHousekeepingSubmit} className="space-y-4">
              <input
                type="date"
                value={housekeepingForm.scheduledDate}
                onChange={(e) => setHousekeepingForm({ ...housekeepingForm, scheduledDate: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
              />
              <select
                value={housekeepingForm.slot}
                onChange={(e) => setHousekeepingForm({ ...housekeepingForm, slot: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {['morning', 'afternoon', 'evening'].map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={housekeepingForm.cleaningType}
                onChange={(e) => setHousekeepingForm({ ...housekeepingForm, cleaningType: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {['regular', 'deep_clean', 'washroom_only', 'pest_control'].map(c => (
                  <option key={c} value={c}>{c.replace('_', ' ')}</option>
                ))}
              </select>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowHousekeepingModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.housekeeping} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.housekeeping ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showOutpassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">Request Leave / Outpass</h3>
            <form onSubmit={handleOutpassSubmit} className="space-y-4">
              <select
                value={outpassForm.reason}
                onChange={(e) => setOutpassForm({ ...outpassForm, reason: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {OUTPASS_REASONS.map(r => (
                  <option key={r} value={r}>{r.replace('_', ' ')}</option>
                ))}
              </select>
              <input
                type="datetime-local"
                value={outpassForm.departureTime}
                onChange={(e) => setOutpassForm({ ...outpassForm, departureTime: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
              />
              <input
                type="datetime-local"
                value={outpassForm.expectedReturnTime}
                onChange={(e) => setOutpassForm({ ...outpassForm, expectedReturnTime: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={outpassForm.guardianApproved}
                  onChange={(e) => setOutpassForm({ ...outpassForm, guardianApproved: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                Guardian approved (required for &gt;24 hrs)
              </label>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowOutpassModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.outpass} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.outpass ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSosModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4 text-rose-600">Trigger Emergency SOS</h3>
            <form onSubmit={handleSosSubmit} className="space-y-4">
              <select
                value={sosForm.category}
                onChange={(e) => setSosForm({ ...sosForm, category: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {SOS_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c.replace('_', ' ')}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Room Number"
                value={sosForm.roomNumber}
                onChange={(e) => setSosForm({ ...sosForm, roomNumber: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
              />
              <textarea
                placeholder="Description (optional)"
                value={sosForm.description}
                onChange={(e) => setSosForm({ ...sosForm, description: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                rows={3}
              />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowSosModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.sos} className="flex-1 px-4 py-2 bg-rose-600 text-white rounded-lg disabled:opacity-50">
                  {loading.sos ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Trigger SOS'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEmergencyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">Emergency Contact</h3>
            <form onSubmit={handleEmergencySubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Contact Name"
                value={emergencyForm.contactName}
                onChange={(e) => setEmergencyForm({ ...emergencyForm, contactName: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
              />
              <input
                type="text"
                placeholder="Relation"
                value={emergencyForm.relation}
                onChange={(e) => setEmergencyForm({ ...emergencyForm, relation: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
              />
              <input
                type="tel"
                placeholder="10-digit Phone"
                value={emergencyForm.phone}
                onChange={(e) => setEmergencyForm({ ...emergencyForm, phone: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
                maxLength={10}
              />
              <select
                value={emergencyForm.bloodGroup}
                onChange={(e) => setEmergencyForm({ ...emergencyForm, bloodGroup: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'].map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
              <textarea
                placeholder="Medical Notes (optional)"
                value={emergencyForm.medicalNotes}
                onChange={(e) => setEmergencyForm({ ...emergencyForm, medicalNotes: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                rows={2}
              />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowEmergencyModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.emergency} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.emergency ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showParkingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">Register Parking Permit</h3>
            <form onSubmit={handleParkingSubmit} className="space-y-4">
              <select
                value={parkingForm.vehicleType}
                onChange={(e) => setParkingForm({ ...parkingForm, vehicleType: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {VEHICLE_TYPES.map(v => (
                  <option key={v} value={v}>{v.replace('_', ' ')}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Registration Number (for motorized vehicles)"
                value={parkingForm.registrationNumber}
                onChange={(e) => setParkingForm({ ...parkingForm, registrationNumber: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowParkingModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.parking} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.parking ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApplianceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">Request Appliance Rental</h3>
            <form onSubmit={handleApplianceSubmit} className="space-y-4">
              <select
                value={applianceForm.applianceType}
                onChange={(e) => setApplianceForm({ ...applianceForm, applianceType: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {APPLIANCE_TYPES.map(a => (
                  <option key={a} value={a}>{a.replace('_', ' ')}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Serial Number (optional)"
                value={applianceForm.serialNumber}
                onChange={(e) => setApplianceForm({ ...applianceForm, serialNumber: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowApplianceModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.appliance} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.appliance ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showWifiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">Register Wi-Fi Device</h3>
            <form onSubmit={handleWifiSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="MAC Address (XX:XX:XX:XX:XX:XX)"
                value={wifiForm.macAddress}
                onChange={(e) => setWifiForm({ ...wifiForm, macAddress: e.target.value.toUpperCase() })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                required
                maxLength={17}
              />
              <select
                value={wifiForm.deviceType}
                onChange={(e) => setWifiForm({ ...wifiForm, deviceType: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              >
                {['laptop', 'smartphone', 'tablet', 'other'].map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowWifiModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.wifi} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.wifi ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;