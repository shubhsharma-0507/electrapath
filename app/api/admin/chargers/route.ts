import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Charger } from '@/models/Charger';
import { AuditLog } from '@/models/AuditLog';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    await connectToDatabase();

    const chargers = await Charger.find()
      .populate('stationId', 'name city operator verificationStatus')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, chargers });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch chargers' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const { chargerId, status } = await req.json();

    if (!chargerId || !status) {
      return NextResponse.json({ error: 'chargerId and status are required' }, { status: 400 });
    }

    await connectToDatabase();

    const charger = await Charger.findByIdAndUpdate(chargerId, { status }, { new: true });
    if (!charger) {
      return NextResponse.json({ error: 'Charger not found' }, { status: 404 });
    }

    // Audit log
    await AuditLog.create({
      userId: user._id,
      action: 'ADMIN_OVERRIDE_CHARGER_STATUS',
      details: `Admin ${user.email} changed charger ${charger.name} (${charger._id}) status to ${status}`,
    });

    return NextResponse.json({ success: true, charger });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update charger' }, { status: 500 });
  }
}

