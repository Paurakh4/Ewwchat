export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  isStreaming?: boolean;
  image?: string; // base64 data string
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  model: string;
}

export enum AppView {
  LANDING = 'LANDING',
  CHAT = 'CHAT',
}