import { IMessage } from '../types';

class MessageStore {
  private static instance: MessageStore;
  private readonly MAX_MESSAGES = 100;
  private messages: Map<string, IMessage[]>;

  private constructor() {
    this.messages = new Map();
  }

  public static getInstance(): MessageStore {
    if (!MessageStore.instance) {
      MessageStore.instance = new MessageStore();
    }
    return MessageStore.instance;
  }

  public addMessage(room: string, message: IMessage): void {
    if (!this.messages.has(room)) {
      this.messages.set(room, []);
    }

    const roomMessages = this.messages.get(room)!;
    roomMessages.push(message);

    // Keep only last MAX_MESSAGES
    if (roomMessages.length > this.MAX_MESSAGES) {
      roomMessages.splice(0, roomMessages.length - this.MAX_MESSAGES);
    }
  }

  public getMessages(room: string, limit = 50): IMessage[] {
    const roomMessages = this.messages.get(room) || [];
    return roomMessages.slice(-limit);
  }

  public clearRoom(room: string): void {
    this.messages.delete(room);
  }

  public getAllRooms(): string[] {
    return Array.from(this.messages.keys());
  }
}

export default MessageStore;
