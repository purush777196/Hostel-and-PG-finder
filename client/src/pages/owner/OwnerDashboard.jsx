import React, { useCallback, useEffect, useState } from 'react';
import {
  Home,
  Building2,
  Users,
  CreditCard,
  Calendar,
  Wrench,
  Shield,
  Car,
  Cpu,
  Droplets,
  Zap,
  Bell,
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
  CheckCircle2,
  XCircle,
  Clock,
  Package,
  Utensils,
  Shirt,
  Wifi,
  Key,
  MapPin,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  Filter,
  Search,
  Download,
  Upload,
  Mail,
  Phone,
  AlertTriangle,
} from 'lucide-react';
import {
  getLeases,
  getInvoices,
  getMaintenanceTickets,
  updateMaintenanceTicketStatus as updateMaintenanceTicket,
  getHousekeepingRequests,
  updateHousekeepingStatus as updateHousekeepingRequest,
  getMessSummary,
  getLaundrySlots,
  getParcels,
  getOverdueParcels,
  getOutpasses,
  updateOutpassStatus,
  getNightRollCall,
  getParkingPermits,
  createParkingPermit,
  getParkingOccupancy,
  getApplianceRentals,
  getApplianceSummary,
  getWifiDevices,
  getWifiUsage,
  getSosAlerts,
  getSosSummary,
  getRoomTransfers,
  createRoomTransfer,
  reviewRoomTransfer,
} from '../../services/pgOperationsApi';
import {
  getMyProperties as getProperties,
  createProperty,
  updateProperty,
  getPropertyById,
  updateBedAvailability,
} from '../../services/propertyService';

const TABS = [
  { id: 'overview', label: 'Command Banner', icon: Home },
  { id: 'properties', label: 'Property & Rooms', icon: Building2 },
  { id: 'transfers', label: 'Transfers', icon: Users },
  { id: 'warden', label: 'Warden Front-Desk', icon: Shield },
  { id: 'inspections', label: 'Handover Inspections', icon: FileText },
  { id: 'facilities', label: 'Facilities Overview', icon: Cpu },
];

export const OwnerDashboard = ({ onNavigate, user }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState({});
  const [error, setError] = useState('');

  // Data
  const [properties, setProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [leases, setLeases] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState([]);
  const [housekeepingRequests, setHousekeepingRequests] = useState([]);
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
  const [sosAlerts, setSosAlerts] = useState([]);
  const [sosSummary, setSosSummary] = useState(null);
  const [transfers, setTransfers] = useState([]);

  // Modals
  const [showPropertyModal, setShowPropertyModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [editingRoom, setEditingRoom] = useState(null);

  // Forms
  const [propertyForm, setPropertyForm] = useState({
    name: '',
    description: '',
    type: 'pg',
    address: '',
    city: '',
    state: '',
    pincode: '',
    latitude: 0,
    longitude: 0,
    contactPhone: '',
    contactEmail: '',
    totalRooms: 0,
    totalBeds: 0,
  });
  const [roomForm, setRoomForm] = useState({
    roomNumber: '',
    floor: 1,
    capacity: 2,
    baseRent: 0,
    securityDeposit: 0,
    amenities: [],
  });
  const [transferForm, setTransferForm] = useState({
    tenantId: '',
    currentRoomId: '',
    requestedRoomId: '',
    reason: '',
    effectiveDate: '',
  });

  const ownerId = user?.id || 'owner-1';

  const fetchData = useCallback(async () => {
    const propertyId = selectedProperty?._id || properties[0]?._id;
    if (!propertyId) return;

    setLoading({ ...loading, all: true });
    try {
      const [
        propertiesRes,
        roomsRes,
        leasesRes,
        invoicesRes,
        maintenanceRes,
        housekeepingRes,
        messRes,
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
        sosRes,
        sosSummaryRes,
        transfersRes,
      ] = await Promise.allSettled([
        getProperties(),
        propertyId ? getRooms({ propertyId, status: 'all' }) : Promise.resolve({ data: [] }),
        propertyId ? getLeases({ propertyId, status: 'active' }) : Promise.resolve({ data: [] }),
        propertyId ? getInvoices({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getMaintenanceTickets({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getHousekeepingRequests({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getMessSummary({ propertyId, targetDate: new Date().toISOString().split('T')[0], totalActiveResidents: leasesRes.value?.data?.length || 50 }) : Promise.resolve({ data: null }),
        propertyId ? getLaundrySlots({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getParcels({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getOverdueParcels({ propertyId }) : Promise.resolve({ data: { overdueParcels: [] } }),
        propertyId ? getOutpasses({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getNightRollCall({ propertyId, totalActiveResidents: leasesRes.value?.data?.length || 50 }) : Promise.resolve({ data: null }),
        propertyId ? getParkingPermits({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getParkingOccupancy({ propertyId }) : Promise.resolve({ data: null }),
        propertyId ? getApplianceRentals({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getApplianceSummary({ propertyId }) : Promise.resolve({ data: null }),
        propertyId ? getWifiDevices({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getWifiUsage({ propertyId, baseQuotaGb: 100, usedGb: 45 }) : Promise.resolve({ data: null }),
        propertyId ? getSosAlerts({ propertyId }) : Promise.resolve({ data: [] }),
        propertyId ? getSosSummary({ propertyId }) : Promise.resolve({ data: null }),
        propertyId ? getRoomTransfers({ propertyId }) : Promise.resolve({ data: [] }),
      ]);

      if (propertiesRes.status === 'fulfilled') {
        setProperties(propertiesRes.value.data || []);
        if (!selectedProperty && propertiesRes.value.data?.length) {
          setSelectedProperty(propertiesRes.value.data[0]);
        }
      }
      if (roomsRes.status === 'fulfilled') setRooms(roomsRes.value.data || []);
      if (leasesRes.status === 'fulfilled') setLeases(leasesRes.value.data || []);
      if (invoicesRes.status === 'fulfilled') setInvoices(invoicesRes.value.data || []);
      if (maintenanceRes.status === 'fulfilled') setMaintenanceTickets(maintenanceRes.value.data || []);
      if (housekeepingRes.status === 'fulfilled') setHousekeepingRequests(housekeepingRes.value.data || []);
      if (messRes.status === 'fulfilled') setMessSummary(messRes.value.data);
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
      if (sosRes.status === 'fulfilled') setSosAlerts(sosRes.value.data || []);
      if (sosSummaryRes.status === 'fulfilled') setSosSummary(sosSummaryRes.value.data);
      if (transfersRes.status === 'fulfilled') setTransfers(transfersRes.value.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading({ ...loading, all: false });
    }
  }, [ownerId, selectedProperty, properties, loading]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePropertySubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, property: true });
    try {
      if (editingProperty) {
        await updateProperty(editingProperty._id, propertyForm);
      } else {
        await createProperty({ ...propertyForm, ownerId });
      }
      setShowPropertyModal(false);
      setEditingProperty(null);
      setPropertyForm({ name: '', description: '', type: 'pg', address: '', city: '', state: '', pincode: '', latitude: 0, longitude: 0, contactPhone: '', contactEmail: '', totalRooms: 0, totalBeds: 0 });
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to save property');
    } finally {
      setLoading({ ...loading, property: false });
    }
  };

  const handleRoomSubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, room: true });
    try {
      if (editingRoom) {
        await updateRoom(selectedProperty._id, editingRoom._id, roomForm);
      } else {
        await createRoom(selectedProperty._id, roomForm);
      }
      setShowRoomModal(false);
      setEditingRoom(null);
      setRoomForm({ roomNumber: '', floor: 1, capacity: 2, baseRent: 0, securityDeposit: 0, amenities: [] });
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to save room');
    } finally {
      setLoading({ ...loading, room: false });
    }
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    setLoading({ ...loading, transfer: true });
    try {
      await createRoomTransfer({ ...transferForm, propertyId: selectedProperty._id });
      setShowTransferModal(false);
      setTransferForm({ tenantId: '', currentRoomId: '', requestedRoomId: '', reason: '', effectiveDate: '' });
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to request transfer');
    } finally {
      setLoading({ ...loading, transfer: false });
    }
  };

  const handleApproveTransfer = async (transferId, proratedRent, depositTransfer) => {
    try {
      await approveRoomTransfer(transferId, { proratedRent, depositTransfer });
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to approve transfer');
    }
  };

  const handleRejectTransfer = async (transferId, reason) => {
    try {
      await rejectRoomTransfer(transferId, { reason });
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to reject transfer');
    }
  };

  const handleMaintenanceUpdate = async (ticketId, updates) => {
    try {
      await updateMaintenanceTicket(ticketId, updates);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to update ticket');
    }
  };

  const handleHousekeepingUpdate = async (requestId, updates) => {
    try {
      await updateHousekeepingRequest(requestId, updates);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to update housekeeping');
    }
  };

  const handleOutpassUpdate = async (outpassId, updates) => {
    try {
      await updateOutpassStatus(outpassId, updates);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to update outpass');
    }
  };

  const handleParkingUpdate = async (permitId, updates) => {
    try {
      await updateParkingPermit(permitId, updates);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to update parking permit');
    }
  };

  const activeLeases = leases.filter(l => l.status === 'active');
  const pendingInvoices = invoices.filter(i => i.status !== 'paid');
  const criticalTickets = maintenanceTickets.filter(t => ['urgent', 'high'].includes(t.priority) && t.status !== 'resolved');
  const activeSos = sosAlerts.find(s => ['active', 'acknowledged'].includes(s.status));

  const getStatusColor = (status) => {
    const colors = {
      active: 'bg-emerald-50 text-emerald-700',
      occupied: 'bg-emerald-50 text-emerald-700',
      vacant: 'bg-slate-50 text-slate-700',
      maintenance: 'bg-amber-50 text-amber-700',
      pending: 'bg-sky-50 text-sky-700',
      approved: 'bg-emerald-50 text-emerald-700',
      rejected: 'bg-rose-50 text-rose-700',
      paid: 'bg-emerald-50 text-emerald-700',
      overdue: 'bg-rose-50 text-rose-700',
      partially_paid: 'bg-amber-50 text-amber-700',
      open: 'bg-sky-50 text-sky-700',
      in_progress: 'bg-amber-50 text-amber-700',
      resolved: 'bg-emerald-50 text-emerald-700',
      cancelled: 'bg-slate-50 text-slate-700',
      scheduled: 'bg-sky-50 text-sky-700',
      completed: 'bg-emerald-50 text-emerald-700',
      received: 'bg-sky-50 text-sky-700',
      notified: 'bg-amber-50 text-amber-700',
      picked_up: 'bg-emerald-50 text-emerald-700',
      returned: 'bg-emerald-50 text-emerald-700',
      checked_out: 'bg-amber-50 text-amber-700',
    };
    return colors[status] || 'bg-slate-50 text-slate-700';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Owner & Warden Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Property management & operations control center</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={selectedProperty?._id || ''}
              onChange={(e) => {
                const prop = properties.find(p => p._id === e.target.value);
                setSelectedProperty(prop || null);
              }}
              className="appearance-none pr-10 px-4 py-2 border border-slate-200 rounded-xl text-sm bg-white"
            >
              <option value="">Select Property</option>
              {properties.map(p => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
          <button
            onClick={() => fetchData()}
            disabled={loading.all}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
          >
            <Loader2 className={`w-4 h-4 ${loading.all ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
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
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 animate-pulse">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <p className="font-semibold text-rose-800">ACTIVE SOS ALERT</p>
                <p className="text-sm text-rose-600">{activeSos.category.toUpperCase()} - Room {activeSos.roomNumber} - {activeSos.description || 'No description'}</p>
              </div>
            </div>
            <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
              activeSos.status === 'active' ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-amber-100 text-amber-700'
            }`}>
              {activeSos.status.toUpperCase()}
            </span>
          </div>
        </div>
      )}

      {/* Command Banner - Quick Stats */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Occupancy</p>
                <p className="text-3xl font-bold text-slate-900">
                  {rooms.length > 0
                    ? `${Math.round((rooms.filter(r => r.status === 'occupied').length / rooms.length) * 100)}%`
                    : '0%'}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {rooms.filter(r => r.status === 'occupied').length} / {rooms.length} beds filled
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Pending Collections</p>
                <p className="text-3xl font-bold text-slate-900">
                  ₹{pendingInvoices.reduce((sum, i) => sum + (i.balanceDue || 0), 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-amber-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {pendingInvoices.length} invoices pending
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Critical Tickets</p>
                <p className="text-3xl font-bold text-rose-600">{criticalTickets.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center">
                <Wrench className="w-6 h-6 text-rose-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {maintenanceTickets.filter(t => t.status !== 'resolved').length} total open
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Overdue Parcels</p>
                <p className="text-3xl font-bold text-rose-600">{overdueParcels.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center">
                <Package className="w-6 h-6 text-rose-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Requires attention
            </p>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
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
      {activeTab === 'properties' && (
        <div className="space-y-6">
          {/* Properties List */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">Properties</h2>
              <button
                onClick={() => { setEditingProperty(null); setPropertyForm({ name: '', description: '', type: 'pg', address: '', city: '', state: '', pincode: '', latitude: 0, longitude: 0, contactPhone: '', contactEmail: '', totalRooms: 0, totalBeds: 0 }); setShowPropertyModal(true); }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                <Plus className="w-4 h-4" /> Add Property
              </button>
            </div>
            <div className="space-y-3">
              {properties.map((prop) => (
                <div key={prop._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{prop.name}</span>
                      <span className="px-2 py-0.5 text-xs font-semibold bg-indigo-50 text-indigo-700 rounded-full">{prop.type.toUpperCase()}</span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">{prop.address}, {prop.city} - {prop.pincode}</p>
                    <p className="text-xs text-slate-400 mt-1">{prop.totalRooms} rooms • {prop.totalBeds} beds</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => { setEditingProperty(prop); setPropertyForm(prop); setShowPropertyModal(true); }}
                      className="px-3 py-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setSelectedProperty(prop)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                        selectedProperty?._id === prop._id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                      }`}>
                      {selectedProperty?._id === prop._id ? 'Selected' : 'Select'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Rooms for Selected Property */}
          {selectedProperty && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-900">Rooms in {selectedProperty.name}</h2>
                <button
                  onClick={() => { setEditingRoom(null); setRoomForm({ roomNumber: '', floor: 1, capacity: 2, baseRent: 0, securityDeposit: 0, amenities: [] }); setShowRoomModal(true); }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  <Plus className="w-4 h-4" /> Add Room
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 border-b border-slate-200">
                      <th className="pb-2">Room</th>
                      <th className="pb-2">Floor</th>
                      <th className="pb-2">Capacity</th>
                      <th className="pb-2">Rent</th>
                      <th className="pb-2">Deposit</th>
                      <th className="pb-2">Status</th>
                      <th className="pb-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rooms.length === 0 ? (
                      <tr><td colSpan={7} className="py-8 text-center text-slate-500">No rooms configured</td></tr>
                    ) : (
                      rooms.map((room) => (
                        <tr key={room._id} className="border-b border-slate-100">
                          <td className="py-3 font-medium">{room.roomNumber}</td>
                          <td className="py-3">{room.floor}</td>
                          <td className="py-3">{room.capacity} beds</td>
                          <td className="py-3">₹{room.baseRent.toLocaleString('en-IN')}</td>
                          <td className="py-3">₹{room.securityDeposit.toLocaleString('en-IN')}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(room.status)}`}>
                              {room.status}
                            </span>
                          </td>
                          <td className="py-3">
                            <button
                              onClick={() => { setEditingRoom(room); setRoomForm(room); setShowRoomModal(true); }}
                              className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'transfers' && (
        <div className="space-y-6">
          {/* Transfer Requests */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">Room Transfer Requests</h2>
              <button
                onClick={() => { setTransferForm({ tenantId: '', currentRoomId: '', requestedRoomId: '', reason: '', effectiveDate: '' }); setShowTransferModal(true); }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                <Plus className="w-4 h-4" /> New Transfer
              </button>
            </div>
            {transfers.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No transfer requests</p>
            ) : (
              <div className="space-y-3">
                {transfers.map((transfer) => (
                  <div key={transfer._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">Room {transfer.currentRoomId?.roomNumber || transfer.currentRoomId} → {transfer.requestedRoomId?.roomNumber || transfer.requestedRoomId}</span>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(transfer.status)}`}>
                            {transfer.status}
                          </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">
                          Tenant: {transfer.tenantId?.name || transfer.tenantId} • Reason: {transfer.reason} • Effective: {transfer.effectiveDate}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">Prorated Rent: ₹{transfer.proratedRent || 0} • Deposit Transfer: ₹{transfer.depositTransfer || 0}</p>
                      </div>
                      {transfer.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApproveTransfer(transfer._id, transfer.proratedRent, transfer.depositTransfer)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              const reason = prompt('Rejection reason:');
                              if (reason) handleRejectTransfer(transfer._id, reason);
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'warden' && (
        <div className="space-y-6">
          {/* Night Roll Call */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-600" />
              Night Roll Call
            </h2>
            {nightRollCall ? (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">{nightRollCall.expectedInHostelCount}</p>
                  <p className="text-xs text-slate-500">Expected In Hostel</p>
                </div>
                <div className="p-4 bg-amber-50 rounded-xl">
                  <p className="text-2xl font-bold text-amber-600">{nightRollCall.awayCount}</p>
                  <p className="text-xs text-slate-500">Away on Outpass</p>
                </div>
                <div className="p-4 bg-rose-50 rounded-xl">
                  <p className="text-2xl font-bold text-rose-600">{nightRollCall.overdueReturnCount}</p>
                  <p className="text-xs text-slate-500">Overdue Returns</p>
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl">
                  <p className="text-2xl font-bold text-emerald-600">{nightRollCall.actualInHostelCount}</p>
                  <p className="text-xs text-slate-500">Actually Present</p>
                </div>
              </div>
            ) : (
              <p className="text-slate-500">No roll call data</p>
            )}
          </div>

          {/* Outpass Management */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-violet-600" />
              Outpass Requests
            </h2>
            {outpasses.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No outpass requests</p>
            ) : (
              <div className="space-y-3">
                {outpasses.map((outpass) => (
                  <div key={outpass._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{outpass.tenantId?.name || outpass.tenantId}</span>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(outpass.status)}`}>
                            {outpass.status.replace('_', ' ')}
                          </span>
                          <span className="px-2 py-0.5 text-xs font-semibold bg-violet-50 text-violet-700 rounded-full">{outpass.reason.replace('_', ' ')}</span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">
                          {new Date(outpass.departureTime).toLocaleString()} - {new Date(outpass.expectedReturnTime).toLocaleString()}
                          ({outpass.durationHours?.toFixed(1)} hrs)
                        </p>
                        <p className="text-xs text-slate-400 mt-1">Guardian Approved: {outpass.guardianApproved ? 'Yes' : 'No'}</p>
                      </div>
                      <div className="flex gap-2">
                        {outpass.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleOutpassUpdate(outpass._id, { status: 'approved', reviewedBy: ownerId })}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => {
                                const reason = prompt('Rejection reason:');
                                if (reason) handleOutpassUpdate(outpass._id, { status: 'rejected', reviewedBy: ownerId, rejectionReason: reason });
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {outpass.status === 'approved' && (
                          <button
                            onClick={() => handleOutpassUpdate(outpass._id, { status: 'checked_out', reviewedBy: ownerId })}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg"
                          >
                            Check Out
                          </button>
                        )}
                        {outpass.status === 'checked_out' && (
                          <button
                            onClick={() => handleOutpassUpdate(outpass._id, { status: 'returned', reviewedBy: ownerId })}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                          >
                            Mark Returned
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Overdue Parcels */}
          {overdueParcels.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Package className="w-5 h-5 text-rose-600" />
                Overdue Parcels ({overdueParcels.length})
              </h2>
              <div className="space-y-3">
                {overdueParcels.map((parcel) => (
                  <div key={parcel.id} className="p-4 rounded-xl border border-rose-200 bg-rose-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-rose-100 flex items-center justify-center">
                          <Package className="w-5 h-5 text-rose-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-rose-800">Room {parcel.roomNumber}</p>
                          <p className="text-sm text-rose-600">{parcel.carrier.toUpperCase()} • {parcel.requiresColdStorage ? 'Cold Storage' : 'Standard'}</p>
                        </div>
                      </div>
                      <span className="px-2 py-1 text-xs font-semibold bg-rose-100 text-rose-700 rounded-full">
                        {parcel.hoursHeld.toFixed(1)}h held
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'inspections' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              Handover Inspections
            </h2>
            <p className="text-slate-500 mb-6">Inspections are linked to room transfers and move-out settlements. View comparison reports below.</p>
            {activeLeases.length > 0 ? (
              <div className="space-y-3">
                {activeLeases.map((lease) => (
                  <div key={lease._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-900">Room {lease.roomId} - Bed {lease.bedNumber}</p>
                      <p className="text-sm text-slate-500">Tenant: {lease.tenantId?.name || lease.tenantId}</p>
                    </div>
                    <div className="flex gap-2">
                      <button className="px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 border border-indigo-200 rounded-lg">
                        View Move-In Report
                      </button>
                      <button className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg">
                        Start Move-Out Inspection
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-center py-8">No active leases for inspection</p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'facilities' && (
        <div className="space-y-6">
          {/* Mess Summary */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Utensils className="w-5 h-5 text-emerald-600" />
              Mess Operations
            </h2>
            {messSummary ? (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">{messSummary.expectedMeals}</p>
                  <p className="text-xs text-slate-500">Expected Meals Today</p>
                </div>
                <div className="p-4 bg-amber-50 rounded-xl">
                  <p className="text-2xl font-bold text-amber-600">{messSummary.optedOutCount}</p>
                  <p className="text-xs text-slate-500">Opted Out</p>
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl">
                  <p className="text-2xl font-bold text-emerald-600">{messSummary.totalActiveResidents}</p>
                  <p className="text-xs text-slate-500">Total Residents</p>
                </div>
                <div className="p-4 bg-indigo-50 rounded-xl">
                  <p className="text-2xl font-bold text-indigo-600">₹{messSummary.estimatedCost?.toLocaleString('en-IN') || 0}</p>
                  <p className="text-xs text-slate-500">Est. Daily Cost</p>
                </div>
              </div>
            ) : (
              <p className="text-slate-500">No mess data</p>
            )}
          </div>

          {/* Laundry */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Shirt className="w-5 h-5 text-sky-600" />
              Laundry Machines
            </h2>
            {laundrySlots.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 border-b border-slate-200">
                      <th className="pb-2">Machine</th>
                      <th className="pb-2">Date</th>
                      <th className="pb-2">Slot</th>
                      <th className="pb-2">Tenant</th>
                      <th className="pb-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {laundrySlots.map((slot) => (
                      <tr key={slot._id} className="border-b border-slate-100">
                        <td className="py-2">{slot.machineId}</td>
                        <td className="py-2">{slot.bookingDate}</td>
                        <td className="py-2 capitalize">{slot.slot}</td>
                        <td className="py-2">{slot.tenantId?.name || slot.tenantId}</td>
                        <td className="py-2">
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(slot.status)}`}>
                            {slot.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-slate-500">No laundry bookings</p>
            )}
          </div>

          {/* Gate Parcels */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-indigo-600" />
              Gate Parcel Log
            </h2>
            {parcels.length > 0 ? (
              <div className="space-y-3">
                {parcels.slice(0, 10).map((parcel) => (
                  <div key={parcel._id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-slate-900">{parcel.carrier.toUpperCase()}</span>
                      {parcel.requiresColdStorage && (
                        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 flex items-center gap-1">
                          <Droplets className="w-3 h-3" /> Cold
                        </span>
                      )}
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(parcel.status)}`}>
                        {parcel.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500">Room {parcel.roomNumber} • {parcel.trackingId || 'No tracking'}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500">No parcels</p>
            )}
          </div>

          {/* Parking */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Car className="w-5 h-5 text-slate-600" />
              Parking Management
            </h2>
            {parkingOccupancy && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">{parkingOccupancy.totalBays}</p>
                  <p className="text-xs text-slate-500">Total Bays</p>
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl">
                  <p className="text-2xl font-bold text-emerald-600">{parkingOccupancy.occupiedBays}</p>
                  <p className="text-xs text-slate-500">Occupied</p>
                </div>
                <div className="p-4 bg-amber-50 rounded-xl">
                  <p className="text-2xl font-bold text-amber-600">{parkingOccupancy.reservedBays}</p>
                  <p className="text-xs text-slate-500">Reserved</p>
                </div>
                <div className="p-4 bg-sky-50 rounded-xl">
                  <p className="text-2xl font-bold text-sky-600">{parkingOccupancy.availableBays}</p>
                  <p className="text-xs text-slate-500">Available</p>
                </div>
              </div>
            )}
            {parkingPermits.length > 0 ? (
              <div className="space-y-3">
                {parkingPermits.map((permit) => (
                  <div key={permit._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                        <Car className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div>
                        <p className="font-semibold capitalize">{permit.vehicleType.replace('_', ' ')}</p>
                        <p className="text-sm text-slate-500">{permit.registrationNumber || 'No registration'} • Room {permit.roomNumber}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(permit.status)}`}>
                        {permit.status}
                      </span>
                      {permit.status === 'active' && (
                        <button
                          onClick={() => handleParkingUpdate(permit._id, { status: 'suspended' })}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg"
                        >
                          Suspend
                        </button>
                      )}
                      {permit.status === 'suspended' && (
                        <button
                          onClick={() => handleParkingUpdate(permit._id, { status: 'active' })}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500">No parking permits</p>
            )}
          </div>

          {/* Appliances */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Cpu className="w-5 h-5 text-violet-600" />
              Add-on Appliances
            </h2>
            {applianceSummary && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-2xl font-bold text-slate-900">{applianceSummary.activeRentals}</p>
                  <p className="text-xs text-slate-500">Active Rentals</p>
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl">
                  <p className="text-2xl font-bold text-emerald-600">₹{applianceSummary.totalMonthlyRevenue?.toLocaleString('en-IN') || 0}</p>
                  <p className="text-xs text-slate-500">Monthly Revenue</p>
                </div>
                <div className="p-4 bg-amber-50 rounded-xl">
                  <p className="text-2xl font-bold text-amber-600">₹{applianceSummary.totalDepositsHeld?.toLocaleString('en-IN') || 0}</p>
                  <p className="text-xs text-slate-500">Deposits Held</p>
                </div>
                <div className="p-4 bg-violet-50 rounded-xl">
                  <p className="text-2xl font-bold text-violet-600">{applianceSummary.byType?.length || 0}</p>
                  <p className="text-xs text-slate-500">Types Active</p>
                </div>
              </div>
            )}
            {applianceRentals.length > 0 ? (
              <div className="space-y-3">
                {applianceRentals.map((rental) => (
                  <div key={rental._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center">
                        <Cpu className="w-5 h-5 text-violet-600" />
                      </div>
                      <div>
                        <p className="font-semibold capitalize">{rental.applianceType.replace('_', ' ')}</p>
                        <p className="text-sm text-slate-500">Tenant: {rental.tenantId?.name || rental.tenantId} • Room {rental.roomNumber}</p>
                        <p className="text-xs text-slate-400">₹{rental.monthlyFee}/mo + ₹{rental.deposit} deposit</p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(rental.status)}`}>
                      {rental.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500">No appliance rentals</p>
            )}
          </div>

          {/* Wi-Fi */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Wifi className="w-5 h-5 text-indigo-600" />
              Wi-Fi Devices
            </h2>
            {wifiDevices.length > 0 ? (
              <div className="space-y-3">
                {wifiDevices.map((device) => (
                  <div key={device._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                        <Wifi className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div>
                        <p className="font-semibold">{device.deviceType}</p>
                        <p className="text-sm text-slate-500 font-mono">{device.macAddress}</p>
                        <p className="text-xs text-slate-400">Tenant: {device.tenantId?.name || device.tenantId} • Room {device.roomNumber}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(device.status)}`}>
                      {device.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500">No Wi-Fi devices registered</p>
            )}
          </div>
        </div>
      )}

      {/* Property Modal */}
      {showPropertyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">{editingProperty ? 'Edit Property' : 'New Property'}</h3>
            <form onSubmit={handlePropertySubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input type="text" placeholder="Name*" value={propertyForm.name} onChange={(e) => setPropertyForm({...propertyForm, name: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required />
                <select value={propertyForm.type} onChange={(e) => setPropertyForm({...propertyForm, type: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg">
                  <option value="pg">PG</option>
                  <option value="hostel">Hostel</option>
                  <option value="apartment">Apartment</option>
                </select>
                <input type="text" placeholder="Address*" value={propertyForm.address} onChange={(e) => setPropertyForm({...propertyForm, address: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required />
                <input type="text" placeholder="City*" value={propertyForm.city} onChange={(e) => setPropertyForm({...propertyForm, city: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required />
                <input type="text" placeholder="State*" value={propertyForm.state} onChange={(e) => setPropertyForm({...propertyForm, state: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required />
                <input type="text" placeholder="Pincode*" value={propertyForm.pincode} onChange={(e) => setPropertyForm({...propertyForm, pincode: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required />
                <input type="number" placeholder="Latitude" value={propertyForm.latitude} onChange={(e) => setPropertyForm({...propertyForm, latitude: parseFloat(e.target.value)})} className="px-4 py-2 border border-slate-200 rounded-lg" step="any" />
                <input type="number" placeholder="Longitude" value={propertyForm.longitude} onChange={(e) => setPropertyForm({...propertyForm, longitude: parseFloat(e.target.value)})} className="px-4 py-2 border border-slate-200 rounded-lg" step="any" />
                <input type="tel" placeholder="Contact Phone" value={propertyForm.contactPhone} onChange={(e) => setPropertyForm({...propertyForm, contactPhone: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" />
                <input type="email" placeholder="Contact Email" value={propertyForm.contactEmail} onChange={(e) => setPropertyForm({...propertyForm, contactEmail: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" />
                <input type="number" placeholder="Total Rooms" value={propertyForm.totalRooms} onChange={(e) => setPropertyForm({...propertyForm, totalRooms: parseInt(e.target.value)})} className="px-4 py-2 border border-slate-200 rounded-lg" min="0" />
                <input type="number" placeholder="Total Beds" value={propertyForm.totalBeds} onChange={(e) => setPropertyForm({...propertyForm, totalBeds: parseInt(e.target.value)})} className="px-4 py-2 border border-slate-200 rounded-lg" min="0" />
              </div>
              <textarea placeholder="Description" value={propertyForm.description} onChange={(e) => setPropertyForm({...propertyForm, description: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" rows={3} />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => { setShowPropertyModal(false); setEditingProperty(null); }} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.property} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.property ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Room Modal */}
      {showRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">{editingRoom ? 'Edit Room' : 'New Room'}</h3>
            <form onSubmit={handleRoomSubmit} className="space-y-4">
              <input type="text" placeholder="Room Number*" value={roomForm.roomNumber} onChange={(e) => setRoomForm({...roomForm, roomNumber: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required />
              <input type="number" placeholder="Floor" value={roomForm.floor} onChange={(e) => setRoomForm({...roomForm, floor: parseInt(e.target.value)})} className="px-4 py-2 border border-slate-200 rounded-lg" min="1" />
              <input type="number" placeholder="Capacity" value={roomForm.capacity} onChange={(e) => setRoomForm({...roomForm, capacity: parseInt(e.target.value)})} className="px-4 py-2 border border-slate-200 rounded-lg" min="1" />
              <input type="number" placeholder="Base Rent" value={roomForm.baseRent} onChange={(e) => setRoomForm({...roomForm, baseRent: parseInt(e.target.value)})} className="px-4 py-2 border border-slate-200 rounded-lg" min="0" />
              <input type="number" placeholder="Security Deposit" value={roomForm.securityDeposit} onChange={(e) => setRoomForm({...roomForm, securityDeposit: parseInt(e.target.value)})} className="px-4 py-2 border border-slate-200 rounded-lg" min="0" />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => { setShowRoomModal(false); setEditingRoom(null); }} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.room} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.room ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">New Room Transfer Request</h3>
            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <input type="text" placeholder="Tenant ID*" value={transferForm.tenantId} onChange={(e) => setTransferForm({...transferForm, tenantId: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required />
              <select value={transferForm.currentRoomId} onChange={(e) => setTransferForm({...transferForm, currentRoomId: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required>
                <option value="">Current Room</option>
                {rooms.map(r => <option key={r._id} value={r._id}>{r.roomNumber}</option>)}
              </select>
              <select value={transferForm.requestedRoomId} onChange={(e) => setTransferForm({...transferForm, requestedRoomId: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required>
                <option value="">Requested Room</option>
                {rooms.map(r => <option key={r._id} value={r._id}>{r.roomNumber}</option>)}
              </select>
              <input type="text" placeholder="Reason*" value={transferForm.reason} onChange={(e) => setTransferForm({...transferForm, reason: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required />
              <input type="date" value={transferForm.effectiveDate} onChange={(e) => setTransferForm({...transferForm, effectiveDate: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-lg" required />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowTransferModal(false)} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading.transfer} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
                  {loading.transfer ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;