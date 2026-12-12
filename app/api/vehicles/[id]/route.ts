import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Vehicle } from '@/models/Vehicle';
import { getAuthUser } from '@/lib/auth';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    await connectToDatabase();

    const vehicle = await Vehicle.findOne({ _id: id, userId: user._id });
    if (!vehicle) {
      return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
    }

    if (body.make !== undefined) vehicle.make = body.make;
    if (body.vehicleModel !== undefined || body.model !== undefined) {
      vehicle.vehicleModel = body.vehicleModel || body.model;
    }
    if (body.year !== undefined) vehicle.year = body.year;
    if (body.batteryCapacityKwh !== undefined) {
      vehicle.batteryCapacityKwh = parseFloat(body.batteryCapacityKwh);
    }
    if (body.currentBatteryPercent !== undefined) {
      vehicle.currentBatteryPercent = parseFloat(body.currentBatteryPercent);
    }
    if (body.vehicleEfficiencyKmPerKwh !== undefined) {
      vehicle.vehicleEfficiencyKmPerKwh = parseFloat(body.vehicleEfficiencyKmPerKwh);
    }
    if (body.maxChargingPowerKw !== undefined) {
      vehicle.maxChargingPowerKw = parseFloat(body.maxChargingPowerKw);
    }
    if (body.connectorTypes !== undefined) vehicle.connectorTypes = body.connectorTypes;

    if (body.isDefault) {
      await Vehicle.updateMany({ userId: user._id }, { isDefault: false });
      vehicle.isDefault = true;
    }

    await vehicle.save();

    return NextResponse.json({ success: true, vehicle });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to update vehicle' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    await connectToDatabase();

    const vehicle = await Vehicle.findOneAndDelete({ _id: id, userId: user._id });
    if (!vehicle) {
      return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
    }

    // If deleted vehicle was default, set another vehicle as default if one exists
    if (vehicle.isDefault) {
      const remaining = await Vehicle.findOne({ userId: user._id });
      if (remaining) {
        remaining.isDefault = true;
        await remaining.save();
      }
    }

    return NextResponse.json({ success: true, message: 'Vehicle deleted successfully' });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to delete vehicle' },
      { status: 500 }
    );
  }
}
