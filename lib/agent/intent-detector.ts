import type { IntentType } from './types';

const APPOINTMENT_KEYWORDS = ['rdv', 'rendez-vous', 'rendez vous', 'appointment', 'meeting'];
const HANDOFF_KEYWORDS = ['avocat', 'lawyer', 'urgent', 'help', 'aide'];
const DOCUMENT_KEYWORDS = ['plainte', 'document', 'write', 'lettre', 'demande'];

export function detectIntent(message: string): IntentType {
  const text = message.toLowerCase();

  if (APPOINTMENT_KEYWORDS.some(word => text.includes(word))) return 'appointment';
  if (HANDOFF_KEYWORDS.some(word => text.includes(word))) return 'handoff';
  if (DOCUMENT_KEYWORDS.some(word => text.includes(word))) return 'document_request';

  return 'legal_question';
}

