export type AgentInput = {
  message: string;
  userId: string;
  channel?: string;
  baseUrl: string;
};

export type AgentResult = {
  text: string;
};

export type IntentType =
  | 'legal_question'
  | 'appointment'
  | 'handoff'
  | 'document_request'
  | 'unknown';

