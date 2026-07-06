import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import Config from '../config/Config';
import { IMessage } from '../types';

class GeminiService {
  private static instance: GeminiService;
  private readonly model: GenerativeModel;

  private constructor() {
    const config = Config.getInstance();
    const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);
    this.model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }

  public static getInstance(): GeminiService {
    if (!GeminiService.instance) {
      GeminiService.instance = new GeminiService();
    }
    return GeminiService.instance;
  }

  public async suggestReply(messages: IMessage[]): Promise<string> {
    try {
      const chatHistory = messages
        .slice(-10) // last 10 messages for context
        .map((m) => `${m.userName}: ${m.content}`)
        .join('\n');

      const prompt = `You are a helpful assistant in a real-time group chat. Based on the following recent chat messages, suggest ONE short, natural, and friendly reply that continues the conversation. Only provide the reply text, nothing else.\n\nChat History:\n${chatHistory}\n\nSuggested reply:`;

      const result = await this.model.generateContent(prompt);
      const response = result.response;
      return response.text().trim();
    } catch (error) {
      console.error('Gemini suggestReply error:', error);
      throw new Error('Failed to generate reply suggestion');
    }
  }

  public async summarizeChat(messages: IMessage[]): Promise<string> {
    try {
      if (messages.length === 0) {
        return 'No messages to summarize yet.';
      }

      const chatHistory = messages
        .map((m) => `${m.userName} (${new Date(m.timestamp).toLocaleTimeString()}): ${m.content}`)
        .join('\n');

      const prompt = `Please provide a concise summary (3-5 bullet points) of the following group chat conversation. Focus on key topics discussed, decisions made, and action items if any.\n\nChat:\n${chatHistory}\n\nSummary:`;

      const result = await this.model.generateContent(prompt);
      const response = result.response;
      return response.text().trim();
    } catch (error) {
      console.error('Gemini summarizeChat error:', error);
      throw new Error('Failed to summarize chat');
    }
  }
}

export default GeminiService;
