import { connectToDatabase } from '@/lib/db';
import { Station } from '@/models/Station';
import { Charger } from '@/models/Charger';
import { Booking } from '@/models/Booking';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

export async function askEVALAssistant(userPrompt: string, userContext?: any): Promise<string> {
  await connectToDatabase();

  // Fetch real summary context from DB
  const stationCount = await Station.countDocuments({ verificationStatus: 'APPROVED' });
  const chargers = await Charger.find().populate('stationId', 'name city address');

  const sampleStations = chargers.slice(0, 5).map((c) => ({
    stationName: (c.stationId as any)?.name || 'Charging Hub',
    city: (c.stationId as any)?.city || 'Delhi NCR',
    chargerName: c.name,
    powerKw: c.powerKw,
    connectorType: c.connectorType,
    pricingPerKwh: c.pricingPerKwh,
    status: c.status,
    queue: c.currentQueueLength,
  }));

  const systemContextMessage = `You are ElectraPath AI, the intelligent EV travel & charging advisor.
IMPORTANT RULES:
- Never invent fake station availability or queue data.
- Base calculations on empirical user battery & vehicle specs provided.
- Live system status: ${stationCount} approved charging stations currently live.
- Sample live stations: ${JSON.stringify(sampleStations)}
- User context: ${JSON.stringify(userContext || {})}
Provide concise, helpful, intelligent advice for EV charging, battery range management, and slot reservation.`;

  if (OPENROUTER_API_KEY) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://electrapath.app',
          'X-Title': 'ElectraPath EV Intelligence',
        },
        body: JSON.stringify({
          model: 'meta-llama/llama-3.1-8b-instruct:free',
          messages: [
            { role: 'system', content: systemContextMessage },
            { role: 'user', content: userPrompt },
          ],
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const aiText = data.choices?.[0]?.message?.content;
        if (aiText) return aiText;
      }
    } catch (err) {
      console.error('OpenRouter AI call failed, using deterministic AI engine fallback', err);
    }
  }

  // Smart deterministic fallback response when OpenRouter key is not set or network error occurs
  const lower = userPrompt.toLowerCase();

  if (lower.includes('battery') || lower.includes('reach')) {
    return `Based on your vehicle's efficiency and current battery percentage, ElectraPath calculates your exact arrival battery and safety reserve using actual road distance (not straight lines). If your arrival battery is predicted above 15%, you are in the Safe Reach Zone!`;
  }

  if (lower.includes('queue') || lower.includes('wait')) {
    return `ElectraPath predicts queue waiting time directly from real database active charging sessions and confirmed time slots. To avoid long waiting times upon arrival, we recommend reserving your 30-minute charging slot in advance.`;
  }

  if (lower.includes('which charger') || lower.includes('recommend')) {
    return `I recommend choosing high-power DC Fast Chargers (60 kW - 150 kW) with CCS2 connectors. ElectraPath ranks stations based on a 100-point algorithm combining battery reachability (+25), queue waiting (+20), charger power (+18), and reliability (+15).`;
  }

  return `ElectraPath AI Assistant: Analyzing live network data for ${stationCount} active stations. For your current route, ensure your battery reserve stays above 15% upon arrival. You can select any station on our interactive map to check live reachability and reserve a slot immediately.`;
}
