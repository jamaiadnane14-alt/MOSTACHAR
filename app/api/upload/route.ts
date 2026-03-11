import { NextRequest, NextResponse } from 'next/server';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { PDFParse } from 'pdf-parse';

let _supabase: SupabaseClient | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  }
  return _supabase;
}

// ─── Chunk text into overlapping windows ────────────────────────────────────
function chunkText(text: string, chunkSize = 500, overlap = 50): string[] {
  const words = text.split(/\s+/);
  const chunks: string[] = [];

  for (let i = 0; i < words.length; i += chunkSize - overlap) {
    const chunk = words.slice(i, i + chunkSize).join(' ').trim();
    if (chunk) chunks.push(chunk);
  }

  return chunks;
}

// ─── POST /api/upload ────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const file       = formData.get('file')       as File;
    const lawName    = formData.get('law_name')    as string;
    const domain     = formData.get('domain')      as string;
    const language   = formData.get('language')    as string;
    const sourceUrl  = formData.get('source_url')  as string | null;

    // ── Validate ─────────────────────────────────────────────────────────────
    if (!file || !file.name.endsWith('.pdf'))
      return NextResponse.json({ error: 'A valid PDF file is required.' }, { status: 400 });

    if (!lawName?.trim())
      return NextResponse.json({ error: 'law_name is required.' }, { status: 400 });

    if (!domain?.trim())
      return NextResponse.json({ error: 'domain is required.' }, { status: 400 });

    // ── 1. Extract text from PDF ──────────────────────────────────────────────
    const arrayBuffer = await file.arrayBuffer();
    const pdf         = new PDFParse({ data: new Uint8Array(arrayBuffer) });
    const textResult  = await pdf.getText();
    const fullText    = textResult.text?.trim();

    if (!fullText || fullText.length < 50)
      return NextResponse.json({ error: 'PDF appears to be empty or unreadable (scanned image PDFs are not supported yet).' }, { status: 422 });

    // ── 2. Chunk the text ─────────────────────────────────────────────────────
    const chunks = chunkText(fullText);

    if (chunks.length === 0)
      return NextResponse.json({ error: 'No text chunks could be created from this PDF.' }, { status: 422 });

    // ── 3. Load local embedding model (Xenova/all-MiniLM-L6-v2, 384-dim) ─────
    const { pipeline } = await import('@xenova/transformers');
    const extractor    = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

    // ── 4. Embed each chunk ───────────────────────────────────────────────────
    const rows: {
      text: string;
      law_name: string;
      domain: string;
      language: string;
      source_url: string | null;
      embedding: number[];
    }[] = [];

    for (const chunk of chunks) {
      const output    = await extractor(chunk, { pooling: 'mean', normalize: true });
      const embedding = Array.from(output.data) as number[];

      rows.push({
        text:       chunk,
        law_name:   lawName.trim(),
        domain:     domain.trim(),
        language:   language || 'ar',
        source_url: sourceUrl?.trim() || null,
        embedding,
      });
    }

    // ── 5. Batch insert into Supabase ─────────────────────────────────────────
    const supabase = getSupabase();
    const BATCH_SIZE = 50;
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch         = rows.slice(i, i + BATCH_SIZE);
      const { error }     = await supabase.from('legal_chunks').insert(batch);
      if (error) throw new Error(`Supabase insert error: ${error.message}`);
    }

    // ── 6. Return success ─────────────────────────────────────────────────────
    return NextResponse.json({
      success:  true,
      law_name: lawName.trim(),
      domain:   domain.trim(),
      language: language || 'ar',
      chunks:   chunks.length,
    });

  } catch (err: any) {
    console.error('[/api/upload] Error:', err);
    return NextResponse.json(
      { error: err?.message || 'An unexpected error occurred.' },
      { status: 500 }
    );
  }
}
