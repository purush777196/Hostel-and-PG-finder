import mongoose from 'mongoose';

const requiredIfNotDraft = function () {
  return this.status !== 'draft';
};

const roomSchema = new mongoose.Schema({
  sharingType: {
    type: String,
    enum: {
      values: ['1-sharing', '2-sharing', '3-sharing', '4-sharing'],
      message: 'sharingType must be 1-sharing, 2-sharing, 3-sharing, or 4-sharing',
    },
    required: [true, 'Sharing type is required'],
  },
  monthlyRent: {
    type: Number,
    required: [true, 'Monthly rent is required'],
    min: [0, 'Monthly rent cannot be negative'],
  },
  securityDeposit: {
    type: Number,
    default: 0,
    min: [0, 'Security deposit cannot be negative'],
  },
  totalBeds: {
    type: Number,
    required: [true, 'Total beds count is required'],
    min: [1, 'Total beds must be at least 1'],
  },
  availableBeds: {
    type: Number,
    required: [true, 'Available beds count is required'],
    min: [0, 'Available beds cannot be negative'],
    validate: {
      validator(value) {
        return value <= this.totalBeds;
      },
      message: 'Available beds cannot exceed total beds',
    },
  },
});

const foodMenuItemSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: {
        values: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        message: 'day must be one of Mon, Tue, Wed, Thu, Fri, Sat, Sun',
      },
      required: [true, 'Day is required for food menu entry'],
    },
    breakfast: { type: String, trim: true, default: '' },
    lunch: { type: String, trim: true, default: '' },
    dinner: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const landmarkSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Landmark name is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: ['college', 'metro', 'bus_stop', 'hospital', 'market', 'other'],
        message: 'category must be college, metro, bus_stop, hospital, market, or other',
      },
      default: 'other',
    },
    distanceKm: {
      type: Number,
      required: [true, 'Distance in km is required'],
      min: [0, 'Distance cannot be negative'],
    },
  },
  { _id: false }
);

const imageSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, default: '' },
  isCover: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
});

const verificationDocSchema = new mongoose.Schema({
  docType: {
    type: String,
    enum: {
      values: ['ownership_proof', 'id_proof', 'electricity_bill', 'other'],
      message: 'docType must be ownership_proof, id_proof, electricity_bill, or other',
    },
    default: 'other',
  },
  url: { type: String, required: true },
  publicId: { type: String, default: '' },
  uploadedAt: { type: Date, default: Date.now },
});

const propertySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner ID is required'],
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'active', 'paused'],
        message: 'status must be draft, active, or paused',
      },
      default: 'active',
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Property name is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [requiredIfNotDraft, 'Property description is required'],
      trim: true,
      default: '',
    },
    genderType: {
      type: String,
      enum: {
        values: ['boys', 'girls', 'co-ed'],
        message: 'genderType must be boys, girls, or co-ed',
      },
      required: [requiredIfNotDraft, 'Gender type is required'],
    },
    location: {
      address: {
        type: String,
        required: [requiredIfNotDraft, 'Street address is required'],
        trim: true,
        default: '',
      },
      city: {
        type: String,
        required: [requiredIfNotDraft, 'City is required'],
        trim: true,
        index: true,
        default: '',
      },
      locality: {
        type: String,
        required: [requiredIfNotDraft, 'Locality is required'],
        trim: true,
        index: true,
        default: '',
      },
      pincode: {
        type: String,
        required: [requiredIfNotDraft, 'Pincode is required'],
        trim: true,
        default: '',
      },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    rooms: {
      type: [roomSchema],
      default: [],
      validate: {
        validator(rooms) {
          if (this.status === 'draft') return true;
          return Array.isArray(rooms) && rooms.length > 0;
        },
        message: 'At least one room configuration is required',
      },
    },
    amenities: {
      type: [String],
      default: [],
    },
    houseRules: {
      type: [String],
      default: [],
    },
    foodMenu: {
      type: [foodMenuItemSchema],
      default: [],
    },
    nearbyLandmarks: {
      type: [landmarkSchema],
      default: [],
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    verificationDocs: {
      type: [verificationDocSchema],
      default: [],
    },
    isApproved: {
      type: Boolean,
      default: false,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Property = mongoose.model('Property', propertySchema);

export default Property;
