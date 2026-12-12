import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';
import { getAuthUser } from '@/lib/auth';
import { isValidCoordinate, isInIndia } from '@/lib/geo';
import { notifyAdmins, audit } from '@/lib/notify';

const CONNECTORS = ['CCS2', 'Type 2', 'CHAdeMO', 'GB/T', 'Tesla Supercharger'];

function forbidden() {
  return NextResponse.json({ error: 'Owner access required. Please log in as a Station Owner.' }, { status: 403 });
}

function validateCoordinates(latitude: unknown, longitude: unknown): string | null {
  if (!isValidCoordinate(latitude, longitude)) {
    return 'Please pick the station location on the map (search the area, use your current location, or drop the pin).';
  }
  if (!isInIndia(latitude as number, longitude as number)) {
    return 'The selected location is outside India. ElectraPath currently supports stations in India only.';
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) return forbidden();

    await connectToDatabase();
    const filter = user.role === 'ADMIN' ? {} : { ownerId: user._id };
    const stations = await Station.find(filter).sort({ createdAt: -1 }).lean();

    const chargers = await Charger.find({ stationId: { $in: stations.map((s) => s._id) } }).lean();
    const byStation = new Map<string, any[]>();
    for (const c of chargers) {
      const k = c.stationId.toString();
      byStation.set(k, [...(byStation.get(k) || []), c]);
    }

    return NextResponse.json({
      stations: stations.map((st) => ({ ...st, chargers: byStation.get(st._id.toString()) || [] })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch owner stations' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  let createdStationId: any = null;
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) return forbidden();

    const body = await req.json();
    const name = String(body.name || '').trim();
    const address = String(body.address || '').trim();
    const city = String(body.city || '').trim();
    const operator = String(body.operator || '').trim();
    const contactPhone = String(body.contactPhone || '').trim();
    const operatingHours = String(body.operatingHours || '').trim() || '24/7';
    const { latitude, longitude } = body;

    if (!name || !address || !city) {
      return NextResponse.json({ error: 'Station name, address and city are required.' }, { status: 400 });
    }
    if (!/^[+\d][\d\s-]{6,17}$/.test(contactPhone)) {
      return NextResponse.json({ error: 'A valid contact phone number is required.' }, { status: 400 });
    }
    const coordError = validateCoordinates(latitude, longitude);
    if (coordError) return NextResponse.json({ error: coordError }, { status: 400 });

    // Validate every charger bay BEFORE creating anything
    const rawChargers: any[] = Array.isArray(body.chargers) ? body.chargers : [];
    if (rawChargers.length === 0) {
      return NextResponse.json({ error: 'Add at least one charger bay.' }, { status: 400 });
    }
    const chargers = [];
    for (let i = 0; i < rawChargers.length; i++) {
      const c = rawChargers[i];
      const label = `Charger ${i + 1}`;
      const cName = String(c.name || '').trim();
      const powerKw = Number(c.powerKw);
      const pricingPerKwh = Number(c.pricingPerKwh);
      const fixedFee = c.fixedFee === '' || c.fixedFee == null ? 0 : Number(c.fixedFee);
      if (!cName) return NextResponse.json({ error: `${label}: name is required.` }, { status: 400 });
      if (!CONNECTORS.includes(c.connectorType)) {
        return NextResponse.json({ error: `${label}: choose a valid connector type.` }, { status: 400 });
      }
      if (!(powerKw > 0 && powerKw <= 1000)) {
        return NextResponse.json({ error: `${label}: power must be between 1 and 1000 kW.` }, { status: 400 });
      }
      if (!(pricingPerKwh > 0 && pricingPerKwh <= 500)) {
        return NextResponse.json({ error: `${label}: enter the price per kWh in INR.` }, { status: 400 });
      }
      if (!(fixedFee >= 0 && fixedFee <= 5000)) {
        return NextResponse.json({ error: `${label}: fixed fee must be 0 or more.` }, { status: 400 });
      }
      chargers.push({ name: cName, connectorType: c.connectorType, powerKw, pricingPerKwh, fixedFee });
    }

    await connectToDatabase();

    // Guard against double-submit (same owner, same name, within ~100 m)
    const duplicate = await Station.findOne({
      ownerId: user._id,
      name,
      location: {
        $nearSphere: { $geometry: { type: 'Point', coordinates: [longitude, latitude] }, $maxDistance: 100 },
      },
    }).lean();
    if (duplicate) {
      return NextResponse.json(
        { error: 'You have already submitted a station with this name at this location.', stationId: duplicate._id },
        { status: 409 }
      );
    }

    const station = await Station.create({
      name,
      address,
      city,
      location: { type: 'Point', coordinates: [longitude, latitude] }, // GeoJSON order: [lng, lat]
      operator: operator || user.name,
      contactPhone,
      ownerId: user._id,
      verificationStatus: 'PENDING', // must be approved by Admin before it becomes public/bookable
      operatingHours,
      amenities: Array.isArray(body.amenities) ? body.amenities.slice(0, 20).map(String) : [],
    });
    createdStationId = station._id;

    const createdChargers = await Charger.insertMany(
      chargers.map((c) => ({ ...c, stationId: station._id, status: 'AVAILABLE' }))
    );

    await audit(user._id, 'STATION_SUBMITTED', `${user.email} submitted "${name}" (${city}) at ${latitude.toFixed(6)},${longitude.toFixed(6)}`);
    await notifyAdmins('New station awaiting approval', `${name} (${city}) was submitted by ${user.name}.`, 'SYSTEM');

    return NextResponse.json({ station, chargers: createdChargers }, { status: 201 });
  } catch (err: any) {
    // Roll back a half-created station so nothing orphaned is left behind
    if (createdStationId) await Station.findByIdAndDelete(createdStationId).catch(() => {});
    return NextResponse.json({ error: err.message || 'Station registration failed' }, { status: 500 });
  }
}

// Update station details / location. Any changes by the owner need admin re-verification.
export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || (user.role !== 'OWNER' && user.role !== 'ADMIN')) return forbidden();

    const body = await req.json();
    if (!body.stationId) return NextResponse.json({ error: 'stationId is required' }, { status: 400 });

    await connectToDatabase();
    const station = await Station.findById(body.stationId);
    if (!station) return NextResponse.json({ error: 'Station not found' }, { status: 404 });
    if (user.role !== 'ADMIN' && station.ownerId?.toString() !== user._id.toString()) {
      return NextResponse.json({ error: 'This station does not belong to you.' }, { status: 403 });
    }

    const changes: string[] = [];
    const previousData: any = {};

    if (typeof body.name === 'string' && body.name.trim() && body.name.trim() !== station.name) {
      previousData.name = station.name;
      changes.push(`Name changed from "${station.name}" to "${body.name.trim()}"`);
      station.name = body.name.trim();
    }
    if (typeof body.operator === 'string' && body.operator.trim() && body.operator.trim() !== station.operator) {
      previousData.operator = station.operator;
      changes.push(`Operator updated to "${body.operator.trim()}"`);
      station.operator = body.operator.trim();
    }
    if (typeof body.address === 'string' && body.address.trim() && body.address.trim() !== station.address) {
      previousData.address = station.address;
      changes.push(`Address updated to "${body.address.trim()}"`);
      station.address = body.address.trim();
    }
    if (typeof body.city === 'string' && body.city.trim() && body.city.trim() !== station.city) {
      previousData.city = station.city;
      changes.push(`City updated to "${body.city.trim()}"`);
      station.city = body.city.trim();
    }
    if (typeof body.contactPhone === 'string' && body.contactPhone.trim() && body.contactPhone.trim() !== station.contactPhone) {
      previousData.contactPhone = station.contactPhone;
      changes.push(`Contact phone updated`);
      station.contactPhone = body.contactPhone.trim();
    }
    if (typeof body.operatingHours === 'string' && body.operatingHours.trim() && body.operatingHours.trim() !== station.operatingHours) {
      previousData.operatingHours = station.operatingHours;
      changes.push(`Operating hours updated to "${body.operatingHours.trim()}"`);
      station.operatingHours = body.operatingHours.trim();
    }
    if (Array.isArray(body.amenities)) {
      previousData.amenities = station.amenities;
      station.amenities = body.amenities.map(String);
      changes.push(`Amenities updated`);
    }

    let locationChanged = false;
    if (body.latitude !== undefined && body.longitude !== undefined) {
      const coordError = validateCoordinates(body.latitude, body.longitude);
      if (coordError) return NextResponse.json({ error: coordError }, { status: 400 });
      previousData.coordinates = station.location?.coordinates;
      station.location = { type: 'Point', coordinates: [body.longitude, body.latitude] } as any;
      locationChanged = true;
      changes.push(`Location moved on map`);
    }

    const wasLive = station.verificationStatus === 'APPROVED';
    const isOwner = user.role !== 'ADMIN';

    // If owner made changes to a station, send to PENDING for admin review
    if (changes.length > 0 && isOwner) {
      station.verificationStatus = 'PENDING';
      station.rejectionReason = undefined;
      station.updateRequest = {
        requestedAt: new Date(),
        status: 'PENDING',
        notes: changes.join('; '),
        previousData,
      };

      await audit(
        user._id,
        'STATION_UPDATE_REQUESTED',
        `${user.email} submitted update request for "${station.name}": ${changes.join(', ')}`
      );

      await notifyAdmins(
        'Station Update Request from Owner',
        `Owner ${user.name} requested changes for "${station.name}" (${changes.join(', ')}). Awaiting admin approval.`,
        'SYSTEM'
      );
    }

    await station.save();

    return NextResponse.json({
      station,
      changes,
      sentForReverification: changes.length > 0 && wasLive && isOwner,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update station' }, { status: 500 });
  }
}
