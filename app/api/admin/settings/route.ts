import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
    }

    const mongoStatus = mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED';
    const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    const openRouterConfigured = Boolean(process.env.OPENROUTER_API_KEY);
    const openChargeMapConfigured = Boolean(process.env.OPENCHARGEMAP_API_KEY);

    return NextResponse.json({
      success: true,
      settings: {
        database: {
          status: mongoStatus,
          name: mongoose.connection.name || 'electrapath',
          host: mongoose.connection.host || '127.0.0.1',
        },
        services: {
          razorpay: {
            configured: razorpayConfigured,
            mode: razorpayConfigured ? 'PRODUCTION' : 'TEST_SIMULATION',
            keyId: process.env.RAZORPAY_KEY_ID ? `${process.env.RAZORPAY_KEY_ID.substring(0, 8)}...` : 'Not Set',
          },
          openRouterAI: {
            configured: openRouterConfigured,
            status: openRouterConfigured ? 'ONLINE' : 'FALLBACK_HEURISTIC_ACTIVE',
            model: 'meta-llama/llama-3-8b-instruct:free',
          },
          openChargeMap: {
            configured: openChargeMapConfigured,
            status: openChargeMapConfigured ? 'LIVE_PROVIDER_CONNECTED' : 'INTERNAL_VERIFIED_ONLY',
          },
        },
        platform: {
          name: 'ElectraPath',
          version: '1.0.0',
          baseFeeInr: 50,
          kwhBasePriceInr: 18,
          defaultReservePercent: 15,
        },
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch settings' }, { status: 500 });
  }
}

