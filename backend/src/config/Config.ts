import dotenv from 'dotenv';
dotenv.config();

class Config {
  private static instance: Config;

  public readonly PORT: number;
  public readonly NODE_ENV: string;
  public readonly CLIENT_URL: string;

  // Google OAuth
  public readonly GOOGLE_CLIENT_ID: string;
  public readonly GOOGLE_CLIENT_SECRET: string;
  public readonly GOOGLE_CALLBACK_URL: string;

  // JWT
  public readonly JWT_SECRET: string;

  // Session
  public readonly SESSION_SECRET: string;

  // Gemini
  public readonly GEMINI_API_KEY: string;

  // Razorpay
  public readonly RAZORPAY_KEY_ID: string;
  public readonly RAZORPAY_KEY_SECRET: string;
  public readonly PREMIUM_AMOUNT: number;

  private constructor() {
    this.PORT = parseInt(process.env.PORT || '5000', 10);
    this.NODE_ENV = process.env.NODE_ENV || 'development';
    this.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

    this.GOOGLE_CLIENT_ID = this.requireEnv('GOOGLE_CLIENT_ID');
    this.GOOGLE_CLIENT_SECRET = this.requireEnv('GOOGLE_CLIENT_SECRET');
    this.GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/auth/google/callback';

    this.JWT_SECRET = this.requireEnv('JWT_SECRET');
    this.SESSION_SECRET = process.env.SESSION_SECRET || 'default-session-secret';

    this.GEMINI_API_KEY = this.requireEnv('GEMINI_API_KEY');

    this.RAZORPAY_KEY_ID = this.requireEnv('RAZORPAY_KEY_ID');
    this.RAZORPAY_KEY_SECRET = this.requireEnv('RAZORPAY_KEY_SECRET');
    this.PREMIUM_AMOUNT = parseInt(process.env.PREMIUM_AMOUNT || '9900', 10);
  }

  private requireEnv(key: string): string {
    const value = process.env[key];
    if (!value) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
  }

  public static getInstance(): Config {
    if (!Config.instance) {
      Config.instance = new Config();
    }
    return Config.instance;
  }
}

export default Config;
