import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IVehicleDocument extends Document {
  userId: mongoose.Types.ObjectId;
  make: string;
  vehicleModel: string;
  year: number;
  batteryCapacityKwh: number;
  currentBatteryPercent: number;
  vehicleEfficiencyKmPerKwh: number;
  maxChargingPowerKw: number;
  connectorTypes: string[];
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const VehicleSchema = new Schema<IVehicleDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    make: { type: String, required: true, trim: true },
    vehicleModel: { type: String, required: true, trim: true },
    year: { type: Number, required: true },
    batteryCapacityKwh: { type: Number, required: true, min: 1 },
    currentBatteryPercent: { type: Number, required: true, min: 0, max: 100, default: 80 },
    vehicleEfficiencyKmPerKwh: { type: Number, required: true, min: 0.1, default: 6.5 },
    maxChargingPowerKw: { type: Number, required: true, default: 60 },
    connectorTypes: [{ type: String, required: true }],
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Vehicle: Model<IVehicleDocument> =
  mongoose.models.Vehicle || mongoose.model<IVehicleDocument>('Vehicle', VehicleSchema);
