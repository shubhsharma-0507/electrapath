import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    await connectToDatabase();

    const ownerStations = await Station.find({ ownerId: user._id }).lean();
    const stationIds = ownerStations.map((s) => s._id);

    const chargers = await Charger.find({ stationId: { $in: stationIds } })
      .populate('stationId', 'name address city')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, chargers, stations: ownerStations });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch owner chargers' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    const { stationId, name, connectorType, powerKw, pricingPerKwh, pricingPerMin, fixedFee } =
      await req.json();

    if (!stationId || !name || !connectorType || !powerKw) {
      return NextResponse.json({ error: 'Missing required charger fields' }, { status: 400 });
    }
    if (!(Number(powerKw) > 0) || !(Number(pricingPerKwh) > 0)) {
      return NextResponse.json({ error: 'Power (kW) and price per kWh must be greater than 0' }, { status: 400 });
    }

    await connectToDatabase();

    const station = await Station.findOne({ _id: stationId, ownerId: user._id });
    if (!station && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Station not found or forbidden' }, { status: 403 });
    }

    const charger = await Charger.create({
      stationId,
      name,
      connectorType,
      powerKw: Number(powerKw),
      pricingPerKwh: Number(pricingPerKwh),
      pricingPerMin: Number(pricingPerMin) || 0,
      fixedFee: Number(fixedFee) || 0,
      status: 'AVAILABLE',
      currentQueueLength: 0,
    });

    return NextResponse.json({ success: true, charger }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to create charger' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    const { chargerId, name, connectorType, status, powerKw, pricingPerKwh, fixedFee } = await req.json();

    if (!chargerId) {
      return NextResponse.json({ error: 'chargerId is required' }, { status: 400 });
    }

    await connectToDatabase();

    const charger = await Charger.findById(chargerId);
    if (!charger) {
      return NextResponse.json({ error: 'Charger not found' }, { status: 404 });
    }

    // Verify owner rights
    const station = await Station.findOne({ _id: charger.stationId, ownerId: user._id });
    if (!station && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden: Station does not belong to owner' }, { status: 403 });
    }

    if (name) charger.name = String(name).trim();
    if (connectorType) charger.connectorType = connectorType;
    if (status) charger.status = status;
    if (powerKw !== undefined) charger.powerKw = Number(powerKw);
    if (pricingPerKwh !== undefined) charger.pricingPerKwh = Number(pricingPerKwh);
    if (fixedFee !== undefined) charger.fixedFee = Number(fixedFee);

    await charger.save();

    return NextResponse.json({ success: true, charger });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update charger' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized: Owner access required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const chargerId = searchParams.get('chargerId');

    if (!chargerId) {
      return NextResponse.json({ error: 'chargerId query param is required' }, { status: 400 });
    }

    await connectToDatabase();
    const charger = await Charger.findById(chargerId);
    if (!charger) {
      return NextResponse.json({ error: 'Charger not found' }, { status: 404 });
    }

    const station = await Station.findOne({ _id: charger.stationId, ownerId: user._id });
    if (!station && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden: Station does not belong to owner' }, { status: 403 });
    }

    await Charger.findByIdAndDelete(chargerId);

    return NextResponse.json({ success: true, message: 'Charger deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to delete charger' }, { status: 500 });
  }
}

