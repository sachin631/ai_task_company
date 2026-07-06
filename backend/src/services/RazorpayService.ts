import Razorpay from 'razorpay';
import crypto from 'crypto';
import Config from '../config/Config';
import { IPaymentOrder } from '../types';

class RazorpayService {
  private static instance: RazorpayService;
  private readonly razorpay: Razorpay;
  private readonly config: Config;

  private constructor() {
    this.config = Config.getInstance();
    this.razorpay = new Razorpay({
      key_id: this.config.RAZORPAY_KEY_ID,
      key_secret: this.config.RAZORPAY_KEY_SECRET,
    });
  }

  public static getInstance(): RazorpayService {
    if (!RazorpayService.instance) {
      RazorpayService.instance = new RazorpayService();
    }
    return RazorpayService.instance;
  }

  public async createOrder(userId: string): Promise<IPaymentOrder> {
    try {
      const options = {
        amount: this.config.PREMIUM_AMOUNT,
        currency: 'INR',
        receipt: `receipt_${userId}_${Date.now()}`,
        notes: {
          userId,
          feature: 'premium_chat',
        },
      };

      const order = await this.razorpay.orders.create(options);

      return {
        orderId: order.id,
        amount: order.amount as number,
        currency: order.currency,
        receipt: order.receipt || '',
      };
    } catch (error) {
      console.error('Razorpay createOrder error:', error);
      throw new Error('Failed to create payment order');
    }
  }

  public verifyPayment(
    orderId: string,
    paymentId: string,
    signature: string
  ): boolean {
    try {
      const body = `${orderId}|${paymentId}`;
      const expectedSignature = crypto
        .createHmac('sha256', this.config.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest('hex');

      return expectedSignature === signature;
    } catch (error) {
      console.error('Razorpay verifyPayment error:', error);
      return false;
    }
  }
}

export default RazorpayService;
