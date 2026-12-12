import { NextRequest, NextResponse } from 'next/server';
import { askEVALAssistant } from '@/services/openrouter';

export async function POST(req: NextRequest) {
  try {
    const { prompt, userContext } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const aiResponse = await askEVALAssistant(prompt, userContext);
    return NextResponse.json({ response: aiResponse });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'AI request failed' }, { status: 500 });
  }
}
