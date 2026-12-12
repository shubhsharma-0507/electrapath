import mongoose, { Schema, Document, Model } from 'mongoose';

export interface INotificationDocument extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: 'BOOKING' | 'PAYMENT' | 'QUEUE' | 'CHARGER' | 'SYSTEM';
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotificationDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['BOOKING', 'PAYMENT', 'QUEUE', 'CHARGER', 'SYSTEM'],
      default: 'SYSTEM',
    },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Notification: Model<INotificationDocument> =
  mongoose.models.Notification || mongoose.model<INotificationDocument>('Notification', NotificationSchema);
