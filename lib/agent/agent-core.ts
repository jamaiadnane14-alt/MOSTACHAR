import { detectIntent } from './intent-detector';
import type { AgentInput, AgentResult } from './types';
import { handleLegal } from './handlers/legal';
import { handleAppointment } from './handlers/appointment';
import { handleHandoff } from './handlers/handoff';
import { handleDocument } from './handlers/document';

export async function runAgent(input: AgentInput): Promise<AgentResult> {
  const intent = detectIntent(input.message);

  switch (intent) {
    case 'legal_question':
      return handleLegal(input);
    case 'appointment':
      return handleAppointment(input);
    case 'handoff':
      return handleHandoff(input);
    case 'document_request':
      return handleDocument(input);
    default:
      return { text: 'Pouvez-vous preciser votre demande ?' };
  }
}

