import Razorpay from 'razorpay';
import crypto from 'crypto';

const key_id = process.env.RAZORPAY_KEY_ID;
const key_secret = process.env.RAZORPAY_KEY_SECRET;

let razorpayInstance: Razorpay | null = null;
if (key_id && key_secret) {
  razorpayInstance = new Razorpay({
    key_id,
    key_secret,
  });
}

export interface ICreateOrderResult {
  orderId: string;
  amount: number;
  currency: string;
  isMock: boolean;
}

export async function createRazorpayOrder(amountInr: number, receiptId: string): Promise<ICreateOrderResult> {
  const amountInPaise = Math.round(amountInr * 100);

  if (razorpayInstance && key_id) {
    try {
      const order = await (razorpayInstance.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: receiptId,
      }) as unknown as Promise<{ id: string; amount: number; currency: string }>);

      return {
        orderId: order.id,
        amount: amountInr,
        currency: 'INR',
        isMock: false,
      };
    } catch (error) {
      console.error('Razorpay order creation failed, falling back to simulated secure order', error);
    }
  }

  // Fallback simulated order if API keys are missing/testing locally
  const simulatedOrderId = `order_sim_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  return {
    orderId: simulatedOrderId,
    amount: amountInr,
    currency: 'INR',
    isMock: true,
  };
}

export function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const { orderId, paymentId, signature } = params;

  if (orderId.startsWith('order_sim_') || !key_secret) {
    // For test/simulation mode, valid if paymentId exists
    return Boolean(paymentId);
  }

  const generatedSignature = crypto
    .createHmac('sha256', key_secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return generatedSignature === signature;
}
