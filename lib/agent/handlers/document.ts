import type { AgentInput, AgentResult } from '../types';
import { handleLegal } from './legal';

export async function handleDocument(input: AgentInput): Promise<AgentResult> {
  const legalResult = await handleLegal(input);
  return { text: `Voici un brouillon de document :\n\n${legalResult.text}` };
}

