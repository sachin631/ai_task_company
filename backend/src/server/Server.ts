import express, { Application, Request, Response } from 'express';
import http from 'http';
import cors from 'cors';
import passport from 'passport';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import Config from '../config/Config';
import AuthHandler from '../handlers/AuthHandler';
import SocketManager from '../socket/SocketManager';
import AuthRoutes from '../routes/auth.routes';
import ChatRoutes from '../routes/chat.routes';
import PaymentRoutes from '../routes/payment.routes';

class Server {
  private readonly app: Application;
  private readonly httpServer: http.Server;
  private readonly config: Config;
  private readonly socketManager: SocketManager;

  constructor() {
    this.config = Config.getInstance();
    this.app = express();
    this.httpServer = http.createServer(this.app);
    this.socketManager = SocketManager.getInstance();

    this.configureMiddleware();
    this.initializePassport();
    this.mountRoutes();
    this.initializeSocket();
    this.setupHealthCheck();
  }

  private configureMiddleware(): void {
    // CORS
    this.app.use(
      cors({
        origin: this.config.CLIENT_URL,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
      })
    );

    // Body parsers
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));
    this.app.use(cookieParser());

    // Session (needed for passport)
    this.app.use(
      session({
        secret: this.config.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
          secure: this.config.NODE_ENV === 'production',
          httpOnly: true,
          maxAge: 24 * 60 * 60 * 1000, // 1 day
        },
      })
    );
  }

  private initializePassport(): void {
    AuthHandler.initializePassport();
    this.app.use(passport.initialize());
    this.app.use(passport.session());
  }

  private mountRoutes(): void {
    const authRoutes = new AuthRoutes();
    const chatRoutes = new ChatRoutes();
    const paymentRoutes = new PaymentRoutes();

    this.app.use('/auth', authRoutes.router);
    this.app.use('/chat', chatRoutes.router);
    this.app.use('/payment', paymentRoutes.router);
  }

  private initializeSocket(): void {
    this.socketManager.initialize(this.httpServer);
  }

  private setupHealthCheck(): void {
    this.app.get('/health', (_req: Request, res: Response) => {
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        env: this.config.NODE_ENV,
      });
    });

    // 404 handler
    this.app.use((_req: Request, res: Response) => {
      res.status(404).json({ success: false, message: 'Route not found' });
    });
  }

  public async start(): Promise<void> {
    return new Promise((resolve) => {
      this.httpServer.listen(this.config.PORT, () => {
        console.log(`🚀 Server running on port ${this.config.PORT}`);
        console.log(`📡 WebSocket server ready`);
        console.log(`🌍 Environment: ${this.config.NODE_ENV}`);
        console.log(`🔗 Client URL: ${this.config.CLIENT_URL}`);
        resolve();
      });
    });
  }
}

export default Server;
