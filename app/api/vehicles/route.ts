import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Vehicle } from '@/models/Vehicle';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const vehicles = await Vehicle.find({ userId: user._id }).lean();

    return NextResponse.json({ vehicles });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch vehicles' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const make = body.make;
    const vehicleModel = body.vehicleModel || body.model;
    const year = body.year || 2024;
    const batteryCapacityKwh = body.batteryCapacityKwh;
    const currentBatteryPercent = body.currentBatteryPercent ?? 80;
    const vehicleEfficiencyKmPerKwh = body.vehicleEfficiencyKmPerKwh ?? 6.5;
    const maxChargingPowerKw = body.maxChargingPowerKw ?? 60;
    const connectorTypes = body.connectorTypes || ['CCS2'];
    const isDefault = body.isDefault ?? false;

    if (!make || !vehicleModel || !batteryCapacityKwh) {
      return NextResponse.json(
        { error: 'Make, model, and battery capacity are required' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    if (isDefault) {
      await Vehicle.updateMany({ userId: user._id }, { isDefault: false });
    }

    const newVehicle = await Vehicle.create({
      userId: user._id,
      make,
      vehicleModel,
      year,
      batteryCapacityKwh,
      currentBatteryPercent,
      vehicleEfficiencyKmPerKwh,
      maxChargingPowerKw,
      connectorTypes,
      isDefault,
    });

    return NextResponse.json({ vehicle: newVehicle });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Vehicle creation failed' }, { status: 500 });
  }
}
