import { Server as HttpServer } from 'http';
import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import Config from '../config/Config';
import MessageStore from '../store/MessageStore';
import { IMessage, ISocketUser, IJwtPayload } from '../types';

const DEFAULT_ROOM = 'general';

class SocketManager {
  private static instance: SocketManager;
  private io!: SocketServer;
  private readonly config: Config;
  private readonly messageStore: MessageStore;
  private readonly connectedUsers: Map<string, ISocketUser>;

  private constructor() {
    this.config = Config.getInstance();
    this.messageStore = MessageStore.getInstance();
    this.connectedUsers = new Map();
  }

  public static getInstance(): SocketManager {
    if (!SocketManager.instance) {
      SocketManager.instance = new SocketManager();
    }
    return SocketManager.instance;
  }

  public initialize(httpServer: HttpServer): void {
    this.io = new SocketServer(httpServer, {
      cors: {
        origin: this.config.CLIENT_URL,
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });

    // JWT Auth middleware for Socket.IO
    this.io.use((socket, next) => {
      try {
        const token = socket.handshake.auth.token;
        if (!token) {
          return next(new Error('Authentication required'));
        }
        const decoded = jwt.verify(token, this.config.JWT_SECRET) as IJwtPayload;
        (socket as any).user = decoded;
        next();
      } catch {
        next(new Error('Invalid token'));
      }
    });

    this.io.on('connection', (socket: Socket) => {
      const user = (socket as any).user as IJwtPayload;
      console.log(`[Socket] User connected: ${user.name} (${socket.id})`);
      this.handleConnection(socket, user);
    });
  }

  private handleConnection(socket: Socket, user: IJwtPayload): void {
    // Auto-join general room
    const room = DEFAULT_ROOM;
    socket.join(room);

    const socketUser: ISocketUser = {
      socketId: socket.id,
      userId: user.userId,
      name: user.name,
      avatar: user.avatar,
      room,
    };
    this.connectedUsers.set(socket.id, socketUser);

    // Send chat history to newly joined user
    const history = this.messageStore.getMessages(room, 50);
    socket.emit('chat:history', history);

    // Notify room of new user
    const onlineUsers = this.getOnlineUsers(room);
    this.io.to(room).emit('room:users', onlineUsers);
    socket.to(room).emit('user:joined', { name: user.name, avatar: user.avatar });

    // Handle incoming messages
    socket.on('chat:message', (data: { content: string; room?: string }) => {
      this.handleMessage(socket, user, data);
    });

    // Handle typing indicators
    socket.on('chat:typing', (data: { isTyping: boolean }) => {
      socket.to(room).emit('chat:typing', {
        userId: user.userId,
        name: user.name,
        isTyping: data.isTyping,
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`[Socket] User disconnected: ${user.name} (${socket.id})`);
      this.connectedUsers.delete(socket.id);
      const updatedUsers = this.getOnlineUsers(room);
      this.io.to(room).emit('room:users', updatedUsers);
      this.io.to(room).emit('user:left', { name: user.name });
    });
  }

  private handleMessage(
    socket: Socket,
    user: IJwtPayload,
    data: { content: string; room?: string }
  ): void {
    const room = data.room || DEFAULT_ROOM;
    const content = data.content?.trim();

    if (!content || content.length > 2000) return;

    const message: IMessage = {
      id: uuidv4(),
      userId: user.userId,
      userName: user.name,
      userAvatar: user.avatar,
      content,
      timestamp: new Date(),
      room,
    };

    this.messageStore.addMessage(room, message);
    this.io.to(room).emit('chat:message', message);
  }

  public emitPaymentSuccess(userId: string, newToken: string): void {
    // Find all sockets belonging to this user and notify them
    this.connectedUsers.forEach((socketUser, socketId) => {
      if (socketUser.userId === userId) {
        this.io.to(socketId).emit('payment:success', {
          message: '🎉 Premium unlocked! Enjoy AI-powered features.',
          token: newToken,
          isPremium: true,
        });
      }
    });
  }

  private getOnlineUsers(room: string): ISocketUser[] {
    const users: ISocketUser[] = [];
    this.connectedUsers.forEach((user) => {
      if (user.room === room) users.push(user);
    });
    return users;
  }

  public getIO(): SocketServer {
    return this.io;
  }
}

export default SocketManager;
