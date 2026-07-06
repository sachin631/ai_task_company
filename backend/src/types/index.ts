export interface IMessage {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  content: string;
  timestamp: Date;
  room: string;
}

export interface IUser {
  id: string;
  email: string;
  name: string;
  avatar: string;
  isPremium: boolean;
  googleId: string;
}

export interface IJwtPayload {
  userId: string;
  email: string;
  name: string;
  avatar: string;
  isPremium: boolean;
  iat?: number;
  exp?: number;
}

export interface ISocketUser {
  socketId: string;
  userId: string;
  name: string;
  avatar: string;
  room: string;
}

export interface IPaymentOrder {
  orderId: string;
  amount: number;
  currency: string;
  receipt: string;
}
