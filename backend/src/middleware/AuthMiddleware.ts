import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import Config from '../config/Config';
import { IJwtPayload } from '../types';

export interface AuthRequest extends Request {
  user?: IJwtPayload;
}

class AuthMiddleware {
  private static readonly config = Config.getInstance();

  public static verifyToken(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ')
        ? authHeader.slice(7)
        : req.cookies?.token;

      if (!token) {
        res.status(401).json({ success: false, message: 'No token provided' });
        return;
      }

      const decoded = jwt.verify(
        token,
        AuthMiddleware.config.JWT_SECRET
      ) as IJwtPayload;

      (req as any).user = decoded;
      next();
    } catch (error) {
      res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
  }

  public static requirePremium(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const user = (req as any).user as IJwtPayload | undefined;
    if (!user?.isPremium) {
      res.status(403).json({
        success: false,
        message: 'Premium subscription required',
        requiresUpgrade: true,
      });
      return;
    }
    next();
  }

  public static generateToken(payload: Omit<IJwtPayload, 'iat' | 'exp'>): string {
    return jwt.sign(payload, AuthMiddleware.config.JWT_SECRET, {
      expiresIn: '7d',
    });
  }
}

export default AuthMiddleware;
