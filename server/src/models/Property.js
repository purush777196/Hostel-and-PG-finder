import mongoose from 'mongoose';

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

const propertySchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner ID is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Property name is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Property description is required'],
      trim: true,
    },
    genderType: {
      type: String,
      enum: {
        values: ['boys', 'girls', 'co-ed'],
        message: 'genderType must be boys, girls, or co-ed',
      },
      required: [true, 'Gender type is required'],
    },
    location: {
      address: {
        type: String,
        required: [true, 'Street address is required'],
        trim: true,
      },
      city: {
        type: String,
        required: [true, 'City is required'],
        trim: true,
        index: true,
      },
      locality: {
        type: String,
        required: [true, 'Locality is required'],
        trim: true,
        index: true,
      },
      pincode: {
        type: String,
        required: [true, 'Pincode is required'],
        trim: true,
      },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    rooms: {
      type: [roomSchema],
      validate: {
        validator(rooms) {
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
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
      },
    ],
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
