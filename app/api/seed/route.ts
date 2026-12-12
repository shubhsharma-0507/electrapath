import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models/User';
import { Vehicle } from '@/models/Vehicle';
import { hashPassword } from '@/lib/auth';

export async function GET() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Seeding is disabled in production.' }, { status: 403 });
  }
  try {
    await connectToDatabase();

    // 1. Create Default Passwords
    const defaultPassword = await hashPassword('electrapath123');

    // 2. Upsert Users for each role
    const testUser = await User.findOneAndUpdate(
      { email: 'user@electrapath.app' },
      {
        name: 'Alex EV Driver',
        email: 'user@electrapath.app',
        passwordHash: defaultPassword,
        role: 'USER',
        languagePreference: 'en',
      },
      { upsert: true, new: true }
    );

    const testOwner = await User.findOneAndUpdate(
      { email: 'owner@electrapath.app' },
      {
        name: 'Rajiv Charge Hub Operator',
        email: 'owner@electrapath.app',
        passwordHash: defaultPassword,
        role: 'OWNER',
        languagePreference: 'en',
      },
      { upsert: true, new: true }
    );

    const testAdmin = await User.findOneAndUpdate(
      { email: 'admin@electrapath.app' },
      {
        name: 'Super Admin',
        email: 'admin@electrapath.app',
        passwordHash: defaultPassword,
        role: 'ADMIN',
        languagePreference: 'en',
      },
      { upsert: true, new: true }
    );

    // 3. Upsert Vehicles for User
    await Vehicle.findOneAndUpdate(
      { userId: testUser._id, make: 'Tata' },
      {
        userId: testUser._id,
        make: 'Tata',
        vehicleModel: 'Nexon EV Max',
        year: 2024,
        batteryCapacityKwh: 40.5,
        currentBatteryPercent: 24,
        vehicleEfficiencyKmPerKwh: 6.8,
        maxChargingPowerKw: 50,
        connectorTypes: ['CCS2', 'Type 2'],
        isDefault: true,
      },
      { upsert: true, new: true }
    );

    await Vehicle.findOneAndUpdate(
      { userId: testUser._id, make: 'Hyundai' },
      {
        userId: testUser._id,
        make: 'Hyundai',
        vehicleModel: 'Ioniq 5',
        year: 2025,
        batteryCapacityKwh: 72.6,
        currentBatteryPercent: 45,
        vehicleEfficiencyKmPerKwh: 6.2,
        maxChargingPowerKw: 150,
        connectorTypes: ['CCS2'],
        isDefault: false,
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      success: true,
      message: 'Dev accounts and sample vehicles created. No stations are seeded: register stations as an owner, then approve them as admin.',
      accounts: {
        user: 'user@electrapath.app / electrapath123',
        owner: 'owner@electrapath.app / electrapath123',
        admin: 'admin@electrapath.app / electrapath123',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
