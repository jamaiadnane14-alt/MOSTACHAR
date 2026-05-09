import type { AgentInput, AgentResult } from '../types';
import { createServerClient } from '@/lib/supabase-server';

function parseReminderAt(message: string) {
  const lower = message.toLowerCase();
  const now = new Date();

  if (lower.includes('demain')) {
    const reminder = new Date(now);
    reminder.setDate(reminder.getDate() + 1);
    reminder.setHours(10, 0, 0, 0);
    return reminder;
  }

  const isoMatch = message.match(/(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2}))?/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const hour = isoMatch[4] ? Number(isoMatch[4]) : 10;
    const minute = isoMatch[5] ? Number(isoMatch[5]) : 0;
    return new Date(year, month, day, hour, minute, 0, 0);
  }

  const frMatch = message.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (frMatch) {
    const day = Number(frMatch[1]);
    const month = Number(frMatch[2]) - 1;
    const year = Number(frMatch[3]);
    const hour = frMatch[4] ? Number(frMatch[4]) : 10;
    const minute = frMatch[5] ? Number(frMatch[5]) : 0;
    return new Date(year, month, day, hour, minute, 0, 0);
  }

  const reminder = new Date(now);
  reminder.setDate(reminder.getDate() + 2);
  reminder.setHours(10, 0, 0, 0);
  return reminder;
}

export async function handleAppointment(input: AgentInput): Promise<AgentResult> {
  if (input.channel === 'whatsapp') {
    return { text: "Pour prendre un rendez-vous, veuillez creer un compte sur notre plateforme web a l'adresse https://lexia-maroc.vercel.app/client/register" };
  }

  const supabase = createServerClient();
  const reminderAt = parseReminderAt(input.message);

  const { error } = await supabase.from('user_reminders').insert({
    user_id: input.userId,
    source_log_id: null,
    title: 'Consultation juridique',
    notes: input.message,
    reminder_at: reminderAt.toISOString(),
    status: 'pending',
    created_by: input.userId,
  });

  if (error) {
    return { text: 'Nous avons rencontre un probleme pour enregistrer votre rendez-vous.' };
  }

  return { text: 'Votre rendez-vous est enregistre. Nous vous contacterons bientot.' };
}

