import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { Review } from '@/models/Review';
import { Station } from '@/models/Station';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const stationId = searchParams.get('stationId');

    if (!stationId) {
      return NextResponse.json({ error: 'stationId is required' }, { status: 400 });
    }

    await connectToDatabase();

    const reviews = await Review.find({ stationId })
      .populate('userId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, reviews });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { stationId, rating, comment } = await req.json();

    if (!stationId || !rating || !comment) {
      return NextResponse.json({ error: 'stationId, rating, and comment are required' }, { status: 400 });
    }

    await connectToDatabase();

    const review = await Review.create({
      stationId,
      userId: user._id,
      userName: user.name,
      rating: Number(rating),
      comment,
    });

    // Recalculate Station Average Rating
    const allReviews = await Review.find({ stationId });
    const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await Station.findByIdAndUpdate(stationId, {
      rating: parseFloat(avgRating.toFixed(1)),
      reviewCount: allReviews.length,
    });

    return NextResponse.json({ success: true, review }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to post review' }, { status: 500 });
  }
}

