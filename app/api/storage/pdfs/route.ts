import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

const BUCKET = 'legal-docs';

export async function GET() {
  try {
    const supabase = createServerClient();

    const { data: rootItems, error: rootErr } = await supabase.storage
      .from(BUCKET)
      .list('', { limit: 100 });

    if (rootErr) {
      return NextResponse.json({ error: rootErr.message }, { status: 500 });
    }

    const results: {
      name: string;
      folder: string;
      path: string;
      publicUrl: string;
      size: number | null;
      updatedAt: string | null;
    }[] = [];

    for (const item of rootItems ?? []) {
      // Folders have id === null
      if (item.id !== null) continue;

      const { data: files, error: filesErr } = await supabase.storage
        .from(BUCKET)
        .list(item.name, { limit: 200 });

      if (filesErr || !files) continue;

      for (const file of files) {
        if (!file.name.toLowerCase().endsWith('.pdf')) continue;
        const path = `${item.name}/${file.name}`;
        const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(path);
        results.push({
          name: file.name,
          folder: item.name,
          path,
          publicUrl: urlData.publicUrl,
          size: file.metadata?.size ?? null,
          updatedAt: file.updated_at ?? null,
        });
      }
    }

    return NextResponse.json(results);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
