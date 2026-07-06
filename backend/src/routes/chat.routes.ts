import express, { Router } from 'express';
import AuthMiddleware from '../middleware/AuthMiddleware';
import ChatHandler from '../handlers/ChatHandler';

class ChatRoutes {
  public readonly router: Router;

  constructor() {
    this.router = express.Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // Get chat history (public)
    this.router.get('/history', ChatHandler.getHistory);

    // Suggest reply - free feature (requires auth)
    this.router.post(
      '/suggest-reply',
      AuthMiddleware.verifyToken,
      ChatHandler.suggestReply
    );

    // Summarize chat - premium feature
    this.router.post(
      '/summarize',
      AuthMiddleware.verifyToken,
      AuthMiddleware.requirePremium,
      ChatHandler.summarizeChat
    );
  }
}

export default ChatRoutes;
