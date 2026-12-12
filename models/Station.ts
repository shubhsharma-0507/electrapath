import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IStationDocument extends Document {
  name: string;
  address: string;
  city: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  operator: string;
  verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  rejectionReason?: string;
  contactPhone?: string;
  ownerId?: mongoose.Types.ObjectId;
  isPublic: boolean;
  operatingHours: string;
  amenities: string[];
  rating: number;
  reviewCount: number;
  source: 'INTERNAL' | 'OPENCHARGEMAP';
  externalId?: string;
  updateRequest?: {
    requestedAt?: Date;
    status?: 'PENDING' | 'APPROVED' | 'REJECTED';
    notes?: string;
    previousData?: any;
  };
  createdAt: Date;
  updatedAt: Date;
}

const StationSchema = new Schema<IStationDocument>(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
    operator: { type: String, required: true, trim: true },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'],
      default: 'PENDING',
      index: true,
    },
    rejectionReason: { type: String, trim: true },
    contactPhone: { type: String, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    isPublic: { type: Boolean, default: true },
    operatingHours: { type: String, default: '24/7' },
    amenities: [{ type: String }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    source: { type: String, enum: ['INTERNAL', 'OPENCHARGEMAP'], default: 'INTERNAL' },
    externalId: { type: String, sparse: true },
    updateRequest: {
      requestedAt: { type: Date },
      status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
      notes: { type: String },
      previousData: { type: Schema.Types.Mixed },
    },
  },
  { timestamps: true }
);

StationSchema.index({ location: '2dsphere' });

if (mongoose.models.Station && !mongoose.models.Station.schema.paths['updateRequest.status']) {
  delete (mongoose.models as any).Station;
}

export const Station: Model<IStationDocument> =
  mongoose.models.Station || mongoose.model<IStationDocument>('Station', StationSchema);
