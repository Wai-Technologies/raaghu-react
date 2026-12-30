export type RdsAiRole = 'user' | 'assistant';

export type RdsAiMessageStatus = 'submitted' | 'streaming' | 'complete' | 'stopped' | 'error';

export type RdsAiToolStatus = 'running' | 'complete' | 'error';

export type RdsAiPart =
  | { type: 'text'; id: string; text: string }
  | { type: 'reasoning'; id: string; text: string; durationMs?: number }
  | {
      type: 'tool-call';
      id: string;
      name: string;
      title?: string;
      status: RdsAiToolStatus;
      input?: unknown;
      output?: unknown;
      errorText?: string;
    }
  | { type: 'file'; id: string; name: string; mediaType: string; url: string; size?: number }
  | { type: 'custom'; id: string; name: string; data: unknown };

export interface RdsAiMessage {
  id: string;
  role: RdsAiRole;
  parts: RdsAiPart[];
  status?: RdsAiMessageStatus;
  errorText?: string;
  createdAt?: Date;
  feedback?: 'up' | 'down';
}
