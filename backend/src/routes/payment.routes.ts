import express, { Router } from 'express';
import AuthMiddleware from '../middleware/AuthMiddleware';
import PaymentHandler from '../handlers/PaymentHandler';

class PaymentRoutes {
  public readonly router: Router;

  constructor() {
    this.router = express.Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // Create Razorpay order (requires auth)
    this.router.post(
      '/create-order',
      AuthMiddleware.verifyToken,
      PaymentHandler.createOrder
    );

    // Verify payment & unlock premium (requires auth)
    this.router.post(
      '/verify',
      AuthMiddleware.verifyToken,
      PaymentHandler.verifyPayment
    );
  }
}

export default PaymentRoutes;
