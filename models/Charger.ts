import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IChargerDocument extends Document {
  stationId: mongoose.Types.ObjectId;
  name: string;
  connectorType: string;
  powerKw: number;
  pricingPerKwh: number;
  pricingPerMin: number;
  fixedFee: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'OFFLINE';
  currentQueueLength: number;
  createdAt: Date;
  updatedAt: Date;
}

const ChargerSchema = new Schema<IChargerDocument>(
  {
    stationId: { type: Schema.Types.ObjectId, ref: 'Station', required: true, index: true },
    name: { type: String, required: true, trim: true },
    connectorType: { type: String, required: true, index: true },
    powerKw: { type: Number, required: true },
    pricingPerKwh: { type: Number, default: 18 },
    pricingPerMin: { type: Number, default: 0 },
    fixedFee: { type: Number, default: 15 },
    status: {
      type: String,
      enum: ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'OFFLINE'],
      default: 'AVAILABLE',
      index: true,
    },
    currentQueueLength: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Charger: Model<IChargerDocument> =
  mongoose.models.Charger || mongoose.model<IChargerDocument>('Charger', ChargerSchema);
