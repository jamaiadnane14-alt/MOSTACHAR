import type { AgentInput, AgentResult } from '../types';

const QUERY_TIMEOUT_MS = 25000;

export async function handleLegal(input: AgentInput): Promise<AgentResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), QUERY_TIMEOUT_MS);

  try {
    const response = await fetch(`${input.baseUrl}/api/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: input.message,
        user_id: input.userId,
        channel: input.channel || 'whatsapp',
        language: 'fr',
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    const rawResponse = typeof data?.response === 'string' ? data.response : '';

    if (!response.ok || !rawResponse) {
      return { text: 'Le service est temporairement indisponible. Veuillez reessayer plus tard.' };
    }

    return { text: rawResponse };
  } catch {
    return { text: 'Le service est temporairement indisponible. Veuillez reessayer plus tard.' };
  } finally {
    clearTimeout(timeout);
  }
}

