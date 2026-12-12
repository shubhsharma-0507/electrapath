import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUserDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: 'USER' | 'OWNER' | 'ADMIN';
  languagePreference: 'en' | 'hi';
  favorites: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['USER', 'OWNER', 'ADMIN'], default: 'USER', index: true },
    languagePreference: { type: String, enum: ['en', 'hi'], default: 'en' },
    favorites: [{ type: Schema.Types.ObjectId, ref: 'Station' }],
  },
  { timestamps: true }
);

export const User: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>('User', UserSchema);
