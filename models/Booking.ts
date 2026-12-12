import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBookingDocument extends Document {
  bookingId: string;
  userId: mongoose.Types.ObjectId;
  stationId: mongoose.Types.ObjectId;
  chargerId: mongoose.Types.ObjectId;
  vehicleId?: mongoose.Types.ObjectId;
  startTime: Date;
  endTime: Date;
  status:
    | 'PENDING_PAYMENT'
    | 'CONFIRMED'
    | 'UPCOMING'
    | 'CHECKED_IN'
    | 'CHARGING'
    | 'COMPLETED'
    | 'CANCELLED'
    | 'EXPIRED'
    | 'PAYMENT_FAILED'
    | 'NO_SHOW';
  estimatedCost: number;
  finalCost: number;
  paymentId?: mongoose.Types.ObjectId;
  qrCodeData?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBookingDocument>(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    stationId: { type: Schema.Types.ObjectId, ref: 'Station', required: true, index: true },
    chargerId: { type: Schema.Types.ObjectId, ref: 'Charger', required: true, index: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle' },
    startTime: { type: Date, required: true, index: true },
    endTime: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: [
        'PENDING_PAYMENT',
        'CONFIRMED',
        'UPCOMING',
        'CHECKED_IN',
        'CHARGING',
        'COMPLETED',
        'CANCELLED',
        'EXPIRED',
        'PAYMENT_FAILED',
        'NO_SHOW',
      ],
      default: 'PENDING_PAYMENT',
      index: true,
    },
    estimatedCost: { type: Number, required: true },
    finalCost: { type: Number, default: 0 },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    qrCodeData: { type: String },
  },
  { timestamps: true }
);

BookingSchema.index({ chargerId: 1, startTime: 1, endTime: 1 });

export const Booking: Model<IBookingDocument> =
  mongoose.models.Booking || mongoose.model<IBookingDocument>('Booking', BookingSchema);
