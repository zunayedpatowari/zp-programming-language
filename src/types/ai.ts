export type AiRole = 'user' | 'assistant';

export interface AiIdeContext {
  filename?: string;
  selectedCode?: string;
  fileCode?: string;
  lastError?: string;
  docTopic?: string;
  lessonTitle?: string;
}

export interface AiMessage {
  id: string;
  role: AiRole;
  content: string;
  createdAt: number;
  error?: string;
  contextLabel?: string;
}

export interface AiConversation {
  id: string;
  title: string;
  messages: AiMessage[];
  updatedAt: number;
}
