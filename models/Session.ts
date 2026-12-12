import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISessionDocument extends Document {
  bookingId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  stationId: mongoose.Types.ObjectId;
  chargerId: mongoose.Types.ObjectId;
  vehicleId?: mongoose.Types.ObjectId;
  startTime: Date;
  endTime?: Date;
  initialBatteryPercent: number;
  targetBatteryPercent: number;
  currentBatteryPercent: number;
  energyConsumedKwh: number;
  currentCost: number;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  createdAt: Date;
  updatedAt: Date;
}

const SessionSchema = new Schema<ISessionDocument>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    stationId: { type: Schema.Types.ObjectId, ref: 'Station', required: true, index: true },
    chargerId: { type: Schema.Types.ObjectId, ref: 'Charger', required: true, index: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle' },
    startTime: { type: Date, default: Date.now },
    endTime: { type: Date },
    initialBatteryPercent: { type: Number, required: true },
    targetBatteryPercent: { type: Number, default: 80 },
    currentBatteryPercent: { type: Number, default: 20 },
    energyConsumedKwh: { type: Number, default: 0 },
    currentCost: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'],
      default: 'ACTIVE',
      index: true,
    },
  },
  { timestamps: true }
);

export const Session: Model<ISessionDocument> =
  mongoose.models.Session || mongoose.model<ISessionDocument>('Session', SessionSchema);
