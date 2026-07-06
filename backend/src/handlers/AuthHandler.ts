import passport from 'passport';
import { Strategy as GoogleStrategy, Profile } from 'passport-google-oauth20';
import { Request, Response } from 'express';
import Config from '../config/Config';
import AuthMiddleware from '../middleware/AuthMiddleware';
import { IJwtPayload } from '../types';

class AuthHandler {
  private static readonly config = Config.getInstance();

  public static initializePassport(): void {
    passport.use(
      new GoogleStrategy(
        {
          clientID: AuthHandler.config.GOOGLE_CLIENT_ID,
          clientSecret: AuthHandler.config.GOOGLE_CLIENT_SECRET,
          callbackURL: AuthHandler.config.GOOGLE_CALLBACK_URL,
        },
        async (
          _accessToken: string,
          _refreshToken: string,
          profile: Profile,
          done: (error: unknown, user?: IJwtPayload) => void
        ) => {
          try {
            const user: IJwtPayload = {
              userId: profile.id,
              email: profile.emails?.[0]?.value || '',
              name: profile.displayName,
              avatar: profile.photos?.[0]?.value || '',
              isPremium: false,
            };
            done(null, user);
          } catch (error) {
            done(error);
          }
        }
      )
    );

    passport.serializeUser((user, done) => done(null, user));
    passport.deserializeUser((user: Express.User, done) => done(null, user));
  }

  public static googleCallback(req: Request, res: Response): void {
    try {
      const user = req.user as IJwtPayload;
      const token = AuthMiddleware.generateToken(user);

      const clientUrl = AuthHandler.config.CLIENT_URL;
      res.redirect(`${clientUrl}/auth/callback?token=${token}&name=${encodeURIComponent(user.name)}&avatar=${encodeURIComponent(user.avatar)}&isPremium=${user.isPremium}&userId=${user.userId}&email=${encodeURIComponent(user.email)}`);
    } catch (error) {
      console.error('Google callback error:', error);
      res.redirect(`${AuthHandler.config.CLIENT_URL}/login?error=auth_failed`);
    }
  }

  public static getProfile(req: Request, res: Response): void {
    res.json({ success: true, user: (req as any).user });
  }

  public static logout(_req: Request, res: Response): void {
    res.json({ success: true, message: 'Logged out successfully' });
  }
}

export default AuthHandler;
