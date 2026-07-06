import { Request, Response } from 'express';
import GeminiService from '../services/GeminiService';
import MessageStore from '../store/MessageStore';

const DEFAULT_ROOM = 'general';

class ChatHandler {
  private static readonly geminiService = GeminiService.getInstance();
  private static readonly messageStore = MessageStore.getInstance();

  public static getHistory(req: Request, res: Response): void {
    try {
      const room = (req.query.room as string) || DEFAULT_ROOM;
      const messages = ChatHandler.messageStore.getMessages(room, 50);
      res.json({ success: true, messages, room });
    } catch (error) {
      console.error('getHistory error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch messages' });
    }
  }

  public static async suggestReply(req: Request, res: Response): Promise<void> {
    try {
      const room = (req.body.room as string) || DEFAULT_ROOM;
      const messages = ChatHandler.messageStore.getMessages(room, 10);

      if (messages.length === 0) {
        res.json({ success: true, suggestion: 'Hello everyone! 👋' });
        return;
      }

      const suggestion = await ChatHandler.geminiService.suggestReply(messages);
      res.json({ success: true, suggestion });
    } catch (error) {
      console.error('suggestReply error:', error);
      res.status(500).json({ success: false, message: 'Failed to generate reply suggestion' });
    }
  }

  public static async summarizeChat(req: Request, res: Response): Promise<void> {
    try {
      const room = (req.body.room as string) || DEFAULT_ROOM;
      const messages = ChatHandler.messageStore.getMessages(room, 100);
      const summary = await ChatHandler.geminiService.summarizeChat(messages);
      res.json({ success: true, summary });
    } catch (error) {
      console.error('summarizeChat error:', error);
      res.status(500).json({ success: false, message: 'Failed to summarize chat' });
    }
  }
}

export default ChatHandler;
