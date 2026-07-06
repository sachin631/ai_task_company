import express, { Router } from 'express';
import passport from 'passport';
import AuthHandler from '../handlers/AuthHandler';
import AuthMiddleware from '../middleware/AuthMiddleware';

class AuthRoutes {
  public readonly router: Router;

  constructor() {
    this.router = express.Router();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // Initiate Google OAuth
    this.router.get(
      '/google',
      passport.authenticate('google', {
        scope: ['profile', 'email'],
      })
    );

    // Google OAuth callback
    this.router.get(
      '/google/callback',
      passport.authenticate('google', { session: false, failureRedirect: '/auth/failure' }),
      AuthHandler.googleCallback
    );

    // Auth failure
    this.router.get('/failure', (_req, res) => {
      res.status(401).json({ success: false, message: 'Google authentication failed' });
    });

    // Get current user profile (protected)
    this.router.get('/me', AuthMiddleware.verifyToken, AuthHandler.getProfile);

    // Logout
    this.router.post('/logout', AuthMiddleware.verifyToken, AuthHandler.logout);
  }
}

export default AuthRoutes;
