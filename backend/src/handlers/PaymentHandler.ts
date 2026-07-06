import { Request, Response } from 'express';
import AuthMiddleware from '../middleware/AuthMiddleware';
import RazorpayService from '../services/RazorpayService';
import SocketManager from '../socket/SocketManager';
import Config from '../config/Config';
import { IJwtPayload } from '../types';

class PaymentHandler {
  private static readonly razorpayService = RazorpayService.getInstance();
  private static readonly config = Config.getInstance();

  public static async createOrder(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user as IJwtPayload;
      if (!user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }
      const order = await PaymentHandler.razorpayService.createOrder(user.userId);

      res.json({
        success: true,
        order,
        keyId: PaymentHandler.config.RAZORPAY_KEY_ID,
        user: {
          name: user.name,
          email: user.email,
        },
      });
    } catch (error) {
      console.error('createOrder error:', error);
      res.status(500).json({ success: false, message: 'Failed to create payment order' });
    }
  }

  public static async verifyPayment(req: Request, res: Response): Promise<void> {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
      const user = (req as any).user as IJwtPayload;

      if (!user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        res.status(400).json({ success: false, message: 'Missing payment details' });
        return;
      }

      const isValid = PaymentHandler.razorpayService.verifyPayment(
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      );

      if (!isValid) {
        res.status(400).json({ success: false, message: 'Payment verification failed' });
        return;
      }

      // Generate new token with isPremium: true
      const newToken = AuthMiddleware.generateToken({
        ...user,
        isPremium: true,
      });

      // Emit real-time payment success event via WebSocket
      const socketManager = SocketManager.getInstance();
      socketManager.emitPaymentSuccess(user.userId, newToken);

      res.json({
        success: true,
        message: 'Payment verified. Premium unlocked!',
        token: newToken,
      });
    } catch (error) {
      console.error('verifyPayment error:', error);
      res.status(500).json({ success: false, message: 'Payment verification error' });
    }
  }
}

export default PaymentHandler;
