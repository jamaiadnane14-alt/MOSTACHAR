import { createServerClient as createSsrClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export const runtime = 'nodejs';

type UnavailableSlot = {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  status: 'available' | 'busy';
};

async function listUnavailableSlots() {
  const supabase = createServerClient();
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from('admin_availability')
    .select('id, title, start_time, end_time, status')
    .eq('status', 'busy')
    .gte('end_time', nowIso)
    .order('start_time', { ascending: true })
    .limit(200);

  if (error) {
    return [] as UnavailableSlot[];
  }

  return (data ?? []) as UnavailableSlot[];
}

function buildAuthClient(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase public configuration.');
  }

  return createSsrClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll() {
        // No cookie writes needed
      },
    },
  });
}

async function getAuthUser(req: NextRequest) {
  const supabase = buildAuthClient(req);
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    return { ok: false, error: 'Authentication required.' };
  }

  return { ok: true, user: authData.user };
}

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthUser(req);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const view = req.nextUrl.searchParams.get('view');
    if (view === 'unavailable') {
      const unavailableSlots = await listUnavailableSlots();
      return NextResponse.json(unavailableSlots);
    }

    const supabase = createServerClient();
    const { data, error } = await supabase
      .from('client_appointments')
      .select('*')
      .eq('user_id', auth.user!.id)
      .order('scheduled_at', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data ?? []);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser(req);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: 401 });
    }

    const body = (await req.json()) as { title?: string; scheduled_at?: string };
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const scheduled_at = typeof body.scheduled_at === 'string' ? body.scheduled_at : '';

    if (!title) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    if (!scheduled_at) {
      return NextResponse.json({ error: 'Scheduled time is required.' }, { status: 400 });
    }

    const scheduledDate = new Date(scheduled_at);
    if (Number.isNaN(scheduledDate.getTime())) {
      return NextResponse.json({ error: 'Scheduled time is invalid.' }, { status: 400 });
    }

    if (scheduledDate.getTime() < Date.now()) {
      return NextResponse.json({ error: 'Scheduled time must be in the future.' }, { status: 400 });
    }

    const supabase = createServerClient();

    const normalizedScheduledAt = scheduledDate.toISOString();
    const { data: overlapRows, error: overlapError } = await supabase
      .from('admin_availability')
      .select('id')
      .eq('status', 'busy')
      .lte('start_time', normalizedScheduledAt)
      .gt('end_time', normalizedScheduledAt)
      .limit(1);

    if (overlapError) {
      return NextResponse.json({ error: overlapError.message }, { status: 500 });
    }

    if ((overlapRows ?? []).length > 0) {
      const unavailableSlots = await listUnavailableSlots();
      return NextResponse.json(
        {
          error: 'Le créneau choisi est indisponible.',
          code: 'UNAVAILABLE_SLOT',
          unavailable_slots: unavailableSlots,
        },
        { status: 409 }
      );
    }

    const { data, error } = await supabase
      .from('client_appointments')
      .insert({
        user_id: auth.user!.id,
        title,
        scheduled_at: normalizedScheduledAt,
        status: 'pending',
      })
      .select('*')
      .single();

    if (error) {
      console.error('Appointment insert error:', error);
      return NextResponse.json({
        error: error.message,
        details: error.code || error.hint || 'Database error'
      }, { status: 500 });
    }

    // Create associated reminder
    const reminderResult = await supabase
      .from('user_reminders')
      .insert({
        user_id: auth.user!.id,
        title: `📅 Rendez-vous: ${title}`,
        reminder_at: normalizedScheduledAt,
        status: 'pending',
      });

    if (reminderResult.error) {
      console.warn('Reminder creation warning (appointment still created):', reminderResult.error);
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected error.';
    console.error('Appointment POST error:', message, err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
