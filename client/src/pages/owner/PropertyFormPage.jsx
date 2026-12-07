import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  MapPin,
  Plus,
  Save,
  Trash2,
  UtensilsCrossed,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  buildPropertyFormData,
  createProperty,
  getPropertyById,
  updateProperty,
} from '../../services/propertyService';
import { MapPinPicker } from '../../components/owner/MapPinPicker';

const STEPS = [
  { id: 1, title: 'Basic Info & Location' },
  { id: 2, title: 'Rooms & Pricing' },
  { id: 3, title: 'Amenities & Rules' },
  { id: 4, title: 'Photos & Submit' },
];

const SHARING_TYPES = ['1-sharing', '2-sharing', '3-sharing', '4-sharing'];

const AMENITY_OPTIONS = [
  'Wi-Fi',
  'AC',
  'Food',
  'Laundry',
  'Parking',
  'Power Backup',
  'CCTV',
  'Housekeeping',
  'Water Purifier',
  'Gym',
];

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const LANDMARK_CATEGORIES = [
  { value: 'college', label: 'College / University' },
  { value: 'metro', label: 'Metro Station' },
  { value: 'bus_stop', label: 'Bus Stop' },
  { value: 'hospital', label: 'Hospital' },
  { value: 'market', label: 'Market / Mall' },
  { value: 'other', label: 'Other' },
];

const LANDMARK_CATEGORY_LABELS = Object.fromEntries(
  LANDMARK_CATEGORIES.map((c) => [c.value, c.label])
);

const MAX_IMAGES = 6;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const createEmptyRoom = () => ({
  sharingType: '2-sharing',
  monthlyRent: '',
  securityDeposit: '',
  totalBeds: '',
  availableBeds: '',
});

const createEmptyFoodMenu = () =>
  WEEK_DAYS.map((day) => ({
    day,
    breakfast: '',
    lunch: '',
    dinner: '',
  }));

const mergeFoodMenu = (savedMenu = []) => {
  const byDay = new Map((savedMenu || []).map((item) => [item.day, item]));
  return WEEK_DAYS.map((day) => {
    const existing = byDay.get(day);
    return {
      day,
      breakfast: existing?.breakfast || '',
      lunch: existing?.lunch || '',
      dinner: existing?.dinner || '',
    };
  });
};

const INITIAL_FORM = {
  name: '',
  description: '',
  genderType: 'boys',
  location: {
    address: '',
    city: '',
    locality: '',
    pincode: '',
    coordinates: { lat: '', lng: '' },
  },
  rooms: [createEmptyRoom()],
  amenities: ['Wi-Fi'],
  houseRules: [],
  foodMenu: createEmptyFoodMenu(),
  nearbyLandmarks: [],
};

export const PropertyFormPage = ({ propertyId, onNavigate }) => {
  const isEditMode = Boolean(propertyId);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [originalStatus, setOriginalStatus] = useState('active');
  const [ruleInput, setRuleInput] = useState('');
  const [foodMenuOpen, setFoodMenuOpen] = useState(false);
  const [landmarkDraft, setLandmarkDraft] = useState({
    name: '',
    category: 'college',
    distanceKm: '',
  });
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);

  const [loadingInitial, setLoadingInitial] = useState(isEditMode);
  const [submittingAction, setSubmittingAction] = useState(''); // '' | 'publish' | 'draft'
  const [error, setError] = useState('');

  const submitting = submittingAction !== '';

  const navigateTo = useCallback(
    (path) => {
      if (onNavigate) {
        onNavigate(path);
      } else {
        window.history.pushState({}, '', path);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    },
    [onNavigate]
  );

  useEffect(() => {
    if (!isEditMode) return;

    let active = true;
    const loadProperty = async () => {
      setLoadingInitial(true);
      setError('');
      try {
        const res = await getPropertyById(propertyId);
        const prop = res.data;
        if (!active || !prop) return;

        setOriginalStatus(prop.status || 'active');
        setForm({
          name: prop.name || '',
          description: prop.description || '',
          genderType: prop.genderType || 'boys',
          location: {
            address: prop.location?.address || '',
            city: prop.location?.city || '',
            locality: prop.location?.locality || '',
            pincode: prop.location?.pincode || '',
            coordinates: {
              lat: prop.location?.coordinates?.lat ?? '',
              lng: prop.location?.coordinates?.lng ?? '',
            },
          },
          rooms:
            Array.isArray(prop.rooms) && prop.rooms.length > 0
              ? prop.rooms.map((r) => ({
                  sharingType: r.sharingType,
                  monthlyRent: String(r.monthlyRent ?? ''),
                  securityDeposit: String(r.securityDeposit ?? 0),
                  totalBeds: String(r.totalBeds ?? ''),
                  availableBeds: String(r.availableBeds ?? ''),
                }))
              : [createEmptyRoom()],
          amenities: prop.amenities || [],
          houseRules: prop.houseRules || [],
          foodMenu: mergeFoodMenu(prop.foodMenu),
          nearbyLandmarks: (prop.nearbyLandmarks || []).map((l) => ({
            name: l.name || '',
            category: l.category || 'other',
            distanceKm: String(l.distanceKm ?? ''),
          })),
        });
        if (Array.isArray(prop.foodMenu) && prop.foodMenu.length > 0) {
          setFoodMenuOpen(true);
        }
        setExistingImages(prop.images || []);
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load property details.');
        }
      } finally {
        if (active) setLoadingInitial(false);
      }
    };

    loadProperty();
    return () => {
      active = false;
    };
  }, [isEditMode, propertyId]);

  useEffect(() => {
    const urls = newFiles.map((file) => URL.createObjectURL(file));
    setNewPreviews(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newFiles]);

  const filledMenuDaysCount = useMemo(
    () =>
      form.foodMenu.filter(
        (d) => d.breakfast.trim() || d.lunch.trim() || d.dinner.trim()
      ).length,
    [form.foodMenu]
  );

  const updateLocationField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      location: { ...prev.location, [field]: value },
    }));
  };

  const updateCoordinateField = (axis, value) => {
    setForm((prev) => ({
      ...prev,
      location: {
        ...prev.location,
        coordinates: { ...prev.location.coordinates, [axis]: value },
      },
    }));
  };

  const handleMapCoordinatesChange = useCallback(({ lat, lng }) => {
    setForm((prev) => ({
      ...prev,
      location: {
        ...prev.location,
        coordinates: { lat: String(lat), lng: String(lng) },
      },
    }));
  }, []);

  const updateRoomField = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      rooms: prev.rooms.map((room, idx) =>
        idx === index ? { ...room, [field]: value } : room
      ),
    }));
  };

  const addRoomRow = () => {
    const usedTypes = new Set(form.rooms.map((r) => r.sharingType));
    const nextType = SHARING_TYPES.find((t) => !usedTypes.has(t)) || '2-sharing';
    setForm((prev) => ({
      ...prev,
      rooms: [...prev.rooms, { ...createEmptyRoom(), sharingType: nextType }],
    }));
  };

  const removeRoomRow = (index) => {
    if (form.rooms.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((_, idx) => idx !== index),
    }));
  };

  const toggleAmenity = (amenity) => {
    setForm((prev) => {
      const exists = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== amenity)
          : [...prev.amenities, amenity],
      };
    });
  };

  const handleAddRule = () => {
    const trimmed = ruleInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      houseRules: [...prev.houseRules, trimmed],
    }));
    setRuleInput('');
  };

  const removeRule = (index) => {
    setForm((prev) => ({
      ...prev,
      houseRules: prev.houseRules.filter((_, idx) => idx !== index),
    }));
  };

  const updateFoodMenuField = (dayIndex, meal, value) => {
    setForm((prev) => ({
      ...prev,
      foodMenu: prev.foodMenu.map((row, idx) =>
        idx === dayIndex ? { ...row, [meal]: value } : row
      ),
    }));
  };

  const handleAddLandmark = () => {
    const name = landmarkDraft.name.trim();
    const distance = Number(landmarkDraft.distanceKm);
    if (!name) {
      setError('Please enter a landmark name.');
      return;
    }
    if (!Number.isFinite(distance) || distance < 0) {
      setError('Please enter a valid non-negative distance in km.');
      return;
    }

    setError('');
    setForm((prev) => ({
      ...prev,
      nearbyLandmarks: [
        ...prev.nearbyLandmarks,
        {
          name,
          category: landmarkDraft.category,
          distanceKm: String(distance),
        },
      ],
    }));
    setLandmarkDraft({ name: '', category: landmarkDraft.category, distanceKm: '' });
  };

  const removeLandmark = (index) => {
    setForm((prev) => ({
      ...prev,
      nearbyLandmarks: prev.nearbyLandmarks.filter((_, idx) => idx !== index),
    }));
  };

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    setError('');
    const currentTotal = existingImages.length + newFiles.length;
    if (currentTotal + files.length > MAX_IMAGES) {
      setError(`You can upload up to ${MAX_IMAGES} images per property.`);
      return;
    }

    const validFiles = [];
    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError('Only JPEG, PNG, and WebP images are supported.');
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setError(`"${file.name}" exceeds the 5MB per-image size limit.`);
        return;
      }
      validFiles.push(file);
    }

    setNewFiles((prev) => [...prev, ...validFiles]);
  };

  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const removeNewFile = (index) => {
    setNewFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validateStep = (targetStep) => {
    if (targetStep === 1) {
      if (!form.name.trim()) return 'Property name is required.';
      if (!form.description.trim()) return 'Property description is required.';
      if (!form.location.address.trim()) return 'Street address is required.';
      if (!form.location.city.trim()) return 'City is required.';
      if (!form.location.locality.trim()) return 'Locality is required.';
      if (!form.location.pincode.trim()) return 'Pincode is required.';
    }

    if (targetStep === 2) {
      if (form.rooms.length === 0) return 'Add at least one room configuration.';
      for (let i = 0; i < form.rooms.length; i += 1) {
        const room = form.rooms[i];
        const rent = Number(room.monthlyRent);
        const deposit = Number(room.securityDeposit || 0);
        const total = Number(room.totalBeds);
        const avail = Number(room.availableBeds);

        if (!Number.isFinite(rent) || rent <= 0) {
          return `Room #${i + 1}: Monthly rent must be greater than 0.`;
        }
        if (!Number.isFinite(deposit) || deposit < 0) {
          return `Room #${i + 1}: Security deposit cannot be negative.`;
        }
        if (!Number.isInteger(total) || total < 1) {
          return `Room #${i + 1}: Total beds must be at least 1.`;
        }
        if (!Number.isInteger(avail) || avail < 0 || avail > total) {
          return `Room #${i + 1}: Available beds must be between 0 and ${total}.`;
        }
      }
    }

    return '';
  };

  const handleNext = () => {
    const validationMsg = validateStep(step);
    if (validationMsg) {
      setError(validationMsg);
      return;
    }
    setError('');
    setStep((prev) => Math.min(STEPS.length, prev + 1));
  };

  const handleBack = () => {
    setError('');
    setStep((prev) => Math.max(1, prev - 1));
  };

  const buildPayloadForSubmission = (targetStatus) => {
    const latVal = form.location.coordinates.lat;
    const lngVal = form.location.coordinates.lng;

    const preparedRooms = form.rooms
      .filter((r) => {
        if (targetStatus !== 'draft') return true;
        return r.monthlyRent !== '' && r.totalBeds !== '' && r.availableBeds !== '';
      })
      .map((r) => ({
        sharingType: r.sharingType,
        monthlyRent: Number(r.monthlyRent),
        securityDeposit: Number(r.securityDeposit || 0),
        totalBeds: Number(r.totalBeds),
        availableBeds: Number(r.availableBeds),
      }));

    const preparedFoodMenu = form.foodMenu
      .filter((row) => row.breakfast.trim() || row.lunch.trim() || row.dinner.trim())
      .map((row) => ({
        day: row.day,
        breakfast: row.breakfast.trim(),
        lunch: row.lunch.trim(),
        dinner: row.dinner.trim(),
      }));

    const preparedLandmarks = form.nearbyLandmarks
      .filter((l) => l.name.trim() && l.distanceKm !== '')
      .map((l) => ({
        name: l.name.trim(),
        category: l.category || 'other',
        distanceKm: Number(l.distanceKm),
      }));

    return {
      status: targetStatus,
      name: form.name.trim(),
      description: form.description.trim(),
      genderType: form.genderType,
      location: {
        address: form.location.address.trim(),
        city: form.location.city.trim(),
        locality: form.location.locality.trim(),
        pincode: form.location.pincode.trim(),
        ...(latVal !== '' && lngVal !== ''
          ? { coordinates: { lat: Number(latVal), lng: Number(lngVal) } }
          : {}),
      },
      rooms: preparedRooms,
      amenities: form.amenities,
      houseRules: form.houseRules,
      foodMenu: preparedFoodMenu,
      nearbyLandmarks: preparedLandmarks,
    };
  };

  const submitListing = async (mode) => {
    const isDraftSave = mode === 'draft';

    if (isDraftSave) {
      if (!form.name.trim()) {
        setError('Property name is required even when saving a draft.');
        setStep(1);
        return;
      }
      // Validate partially filled rooms if the owner entered complete room values
      for (let i = 0; i < form.rooms.length; i += 1) {
        const r = form.rooms[i];
        const hasAny = r.monthlyRent !== '' || r.totalBeds !== '' || r.availableBeds !== '';
        const hasAll = r.monthlyRent !== '' && r.totalBeds !== '' && r.availableBeds !== '';
        if (hasAny && !hasAll) {
          setError(`Room #${i + 1}: Fill in rent, total beds, and available beds or clear it before saving.`);
          setStep(2);
          return;
        }
        if (hasAll && Number(r.availableBeds) > Number(r.totalBeds)) {
          setError(`Room #${i + 1}: Available beds cannot exceed total beds.`);
          setStep(2);
          return;
        }
      }
    } else {
      for (const s of [1, 2]) {
        const validationMsg = validateStep(s);
        if (validationMsg) {
          setError(validationMsg);
          setStep(s);
          return;
        }
      }
    }

    const targetStatus = isDraftSave
      ? 'draft'
      : isEditMode && originalStatus === 'paused'
      ? 'paused'
      : 'active';

    setSubmittingAction(mode);
    setError('');

    try {
      const cleanPayload = buildPayloadForSubmission(targetStatus);
      const formData = buildPropertyFormData(
        cleanPayload,
        newFiles,
        isEditMode ? existingImages : null
      );

      if (isEditMode) {
        await updateProperty(propertyId, formData);
      } else {
        await createProperty(formData);
      }

      navigateTo('/owner/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to save property listing.');
    } finally {
      setSubmittingAction('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await submitListing('publish');
  };

  if (loadingInitial) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mb-3" />
        <p className="text-sm font-medium">Loading property details...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigateTo('/owner/dashboard')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Owner Dashboard</span>
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {isEditMode ? 'Edit PG Listing' : 'Add New PG Listing'}
            </h1>
            {isEditMode && originalStatus === 'draft' && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                Draft
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stepper */}
      <nav aria-label="Form Steps" className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STEPS.map((item) => {
            const isCompleted = step > item.id;
            const isCurrent = step === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep(item.id);
                  }}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-xs font-semibold transition-colors text-left ${
                    isCurrent
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                      : isCompleted
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${
                      isCurrent
                        ? 'bg-indigo-600 text-white'
                        : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.id}
                  </span>
                  <span className="truncate">{item.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Multi-Step Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6"
      >
        {/* STEP 1: Basic Info & Location */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Basic Information &amp; Location</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Property Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., Sunrise Scholar PG"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description *
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Highlight proximity to colleges/offices, meals, security, and vibe..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Gender Preference *
                </label>
                <select
                  value={form.genderType}
                  onChange={(e) => setForm((p) => ({ ...p, genderType: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="boys">Boys</option>
                  <option value="girls">Girls</option>
                  <option value="co-ed">Co-ed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pincode *
                </label>
                <input
                  type="text"
                  value={form.location.pincode}
                  onChange={(e) => updateLocationField('pincode', e.target.value)}
                  placeholder="e.g., 560034"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Street Address *
                </label>
                <input
                  type="text"
                  value={form.location.address}
                  onChange={(e) => updateLocationField('address', e.target.value)}
                  placeholder="Building number, street name, landmark"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  City *
                </label>
                <input
                  type="text"
                  value={form.location.city}
                  onChange={(e) => updateLocationField('city', e.target.value)}
                  placeholder="e.g., Bengaluru"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Locality *
                </label>
                <input
                  type="text"
                  value={form.location.locality}
                  onChange={(e) => updateLocationField('locality', e.target.value)}
                  placeholder="e.g., Koramangala"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Latitude (optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.location.coordinates.lat}
                  onChange={(e) => updateCoordinateField('lat', e.target.value)}
                  placeholder="12.9352"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Longitude (optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.location.coordinates.lng}
                  onChange={(e) => updateCoordinateField('lng', e.target.value)}
                  placeholder="77.6245"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="sm:col-span-2 pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Map Pin Location
                </label>
                <MapPinPicker
                  lat={form.location.coordinates.lat}
                  lng={form.location.coordinates.lng}
                  onChange={handleMapCoordinatesChange}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Rooms & Pricing */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Rooms &amp; Pricing</h2>
                <p className="text-xs text-slate-500">
                  Add sharing configurations with monthly rent, deposit, and bed counts.
                </p>
              </div>
              <button
                type="button"
                onClick={addRoomRow}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Room Type</span>
              </button>
            </div>

            <div className="space-y-4">
              {form.rooms.map((room, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Room Option #{idx + 1}
                    </span>
                    {form.rooms.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRoomRow(idx)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Sharing Type
                      </label>
                      <select
                        value={room.sharingType}
                        onChange={(e) => updateRoomField(idx, 'sharingType', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {SHARING_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Monthly Rent (₹) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={room.monthlyRent}
                        onChange={(e) => updateRoomField(idx, 'monthlyRent', e.target.value)}
                        placeholder="9000"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Deposit (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={room.securityDeposit}
                        onChange={(e) => updateRoomField(idx, 'securityDeposit', e.target.value)}
                        placeholder="15000"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Total Beds *
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={room.totalBeds}
                        onChange={(e) => updateRoomField(idx, 'totalBeds', e.target.value)}
                        placeholder="10"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Available Beds *
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={room.availableBeds}
                        onChange={(e) => updateRoomField(idx, 'availableBeds', e.target.value)}
                        placeholder="4"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 3: Amenities, Rules, Food Menu & Landmarks */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Amenities</h2>
              <p className="text-xs text-slate-500 mb-4">
                Select all facilities included or available at your property.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {AMENITY_OPTIONS.map((amenity) => {
                  const checked = form.amenities.includes(amenity);
                  return (
                    <label
                      key={amenity}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                        checked
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAmenity(amenity)}
                        className="rounded text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>{amenity}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* House Rules */}
            <div className="pt-4 border-t border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 mb-1">House Rules</h2>
              <p className="text-xs text-slate-500 mb-3">
                Add clear guidelines for residents (e.g., gate timings, visitor policy).
              </p>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={ruleInput}
                  onChange={(e) => setRuleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddRule();
                    }
                  }}
                  placeholder="Type a house rule and press Add..."
                  className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddRule}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors"
                >
                  Add
                </button>
              </div>

              {form.houseRules.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {form.houseRules.map((rule, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700"
                    >
                      <span>{rule}</span>
                      <button
                        type="button"
                        onClick={() => removeRule(idx)}
                        aria-label="Remove house rule"
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Collapsible Weekly Food Menu */}
            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setFoodMenuOpen((prev) => !prev)}
                className="w-full flex items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-100 text-amber-700">
                    <UtensilsCrossed className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Weekly Food Menu (Optional)
                    </h3>
                    <p className="text-xs text-slate-500">
                      {filledMenuDaysCount > 0
                        ? `${filledMenuDaysCount} day(s) configured`
                        : 'Add Mon–Sun breakfast, lunch, and dinner details'}
                    </p>
                  </div>
                </div>
                {foodMenuOpen ? (
                  <ChevronUp className="w-5 h-5 text-slate-500" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-slate-500" />
                )}
              </button>

              {foodMenuOpen && (
                <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-3 font-semibold w-16">Day</th>
                        <th className="py-2.5 px-3 font-semibold">Breakfast</th>
                        <th className="py-2.5 px-3 font-semibold">Lunch</th>
                        <th className="py-2.5 px-3 font-semibold">Dinner</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {form.foodMenu.map((row, idx) => (
                        <tr key={row.day}>
                          <td className="py-2 px-3 font-bold text-slate-700">{row.day}</td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={row.breakfast}
                              onChange={(e) =>
                                updateFoodMenuField(idx, 'breakfast', e.target.value)
                              }
                              placeholder="e.g., Idli & Sambar"
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={row.lunch}
                              onChange={(e) =>
                                updateFoodMenuField(idx, 'lunch', e.target.value)
                              }
                              placeholder="e.g., Rice, Dal, Sabzi"
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={row.dinner}
                              onChange={(e) =>
                                updateFoodMenuField(idx, 'dinner', e.target.value)
                              }
                              placeholder="e.g., Chapati & Paneer"
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Dynamic Nearby Landmarks Builder */}
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 mb-1">
                <MapPin className="w-4 h-4 text-indigo-600" />
                <h2 className="text-lg font-bold text-slate-900">Nearby Landmarks</h2>
              </div>
              <p className="text-xs text-slate-500 mb-3">
                Help tenants gauge commute distance to colleges, metro stations, and hospitals.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={landmarkDraft.name}
                  onChange={(e) =>
                    setLandmarkDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Landmark name (e.g., Indiranagar Metro)"
                  className="sm:col-span-5 px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <select
                  value={landmarkDraft.category}
                  onChange={(e) =>
                    setLandmarkDraft((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="sm:col-span-3 px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {LANDMARK_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={landmarkDraft.distanceKm}
                  onChange={(e) =>
                    setLandmarkDraft((prev) => ({ ...prev, distanceKm: e.target.value }))
                  }
                  placeholder="Distance (km)"
                  className="sm:col-span-2 px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddLandmark}
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>

              {form.nearbyLandmarks.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {form.nearbyLandmarks.map((landmark, idx) => (
                    <li
                      key={`${landmark.name}-${idx}`}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-800">{landmark.name}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {LANDMARK_CATEGORY_LABELS[landmark.category] || landmark.category}
                        </span>
                        <span className="text-xs text-slate-500">
                          {landmark.distanceKm} km away
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLandmark(idx)}
                        aria-label="Remove landmark"
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: Photos & Submit */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Property Photos</h2>
              <p className="text-xs text-slate-500 mt-1">
                Upload up to {MAX_IMAGES} photos (JPEG, PNG, WebP, max 5MB each). Photos are
                optional if you want to add them later.
              </p>
            </div>

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl p-8 cursor-pointer bg-slate-50 hover:bg-indigo-50/30 transition-colors">
              <ImagePlus className="w-8 h-8 text-indigo-600 mb-2" />
              <span className="text-sm font-semibold text-slate-800">
                Click to select property photos
              </span>
              <span className="text-xs text-slate-500 mt-1">
                {existingImages.length + newFiles.length} / {MAX_IMAGES} selected
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {(existingImages.length > 0 || newPreviews.length > 0) && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {existingImages.map((img, idx) => (
                  <div
                    key={img.publicId || img.url || idx}
                    className="relative group aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={img.url}
                      alt={`Existing property ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(idx)}
                      aria-label="Remove existing image"
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/70 text-white hover:bg-rose-600 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {newPreviews.map((src, idx) => (
                  <div
                    key={src}
                    className="relative group aspect-video rounded-xl overflow-hidden border border-indigo-200 bg-slate-100"
                  >
                    <img
                      src={src}
                      alt={`New upload ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-semibold">
                      New
                    </span>
                    <button
                      type="button"
                      onClick={() => removeNewFile(idx)}
                      aria-label="Remove selected image"
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/70 text-white hover:bg-rose-600 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Quick Summary */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-800 text-sm">Listing Summary</p>
              <p>
                <strong>Name:</strong> {form.name || '—'} ({form.genderType})
              </p>
              <p>
                <strong>Location:</strong> {form.location.address || '—'},{' '}
                {form.location.locality || '—'}, {form.location.city || '—'} -{' '}
                {form.location.pincode || '—'}
              </p>
              <p>
                <strong>Rooms:</strong> {form.rooms.length} sharing option(s) &bull;{' '}
                <strong>Amenities:</strong> {form.amenities.length} selected &bull;{' '}
                <strong>Landmarks:</strong> {form.nearbyLandmarks.length} added
              </p>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => submitListing('draft')}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors disabled:opacity-60"
            >
              {submittingAction === 'draft' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save as Draft</span>
            </button>

            {step < STEPS.length ? (
              <button
                type="button"
                onClick={handleNext}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors disabled:opacity-60"
              >
                <span>Next Step</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-colors disabled:opacity-60"
              >
                {submittingAction === 'publish' && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {isEditMode && originalStatus !== 'draft'
                    ? 'Save Changes'
                    : 'Publish PG'}
                </span>
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};

export default PropertyFormPage;
