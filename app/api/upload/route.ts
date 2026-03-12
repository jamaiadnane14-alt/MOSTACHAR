import { NextRequest, NextResponse } from 'next/server';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const maxDuration = 300;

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

let _extractorPromise: Promise<any> | null = null;
async function getExtractor() {
  if (!_extractorPromise) {
    _extractorPromise = import('@xenova/transformers').then(({ pipeline }) =>
      pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2')
    );
  }
  return _extractorPromise;
}

let _pdfGlobalsReady = false;
async function ensurePdfGlobals() {
  if (_pdfGlobalsReady) {
    return;
  }

  const moduleFactory = process.getBuiltinModule?.('module');
  if (!moduleFactory) {
    throw new Error('Node module loader is unavailable in this runtime.');
  }

  const require = moduleFactory.createRequire(import.meta.url);
  const canvasModule = require('@napi-rs/canvas') as {
    DOMMatrix?: typeof globalThis.DOMMatrix;
    ImageData?: typeof globalThis.ImageData;
    Path2D?: typeof globalThis.Path2D;
  };

  if (!globalThis.DOMMatrix && canvasModule.DOMMatrix) {
    (globalThis as typeof globalThis & { DOMMatrix: typeof canvasModule.DOMMatrix }).DOMMatrix = canvasModule.DOMMatrix;
  }

  if (!globalThis.ImageData && canvasModule.ImageData) {
    (globalThis as typeof globalThis & { ImageData: typeof canvasModule.ImageData }).ImageData = canvasModule.ImageData;
  }

  if (!globalThis.Path2D && canvasModule.Path2D) {
    (globalThis as typeof globalThis & { Path2D: typeof canvasModule.Path2D }).Path2D = canvasModule.Path2D;
  }

  _pdfGlobalsReady = true;
}

async function extractPdfText(arrayBuffer: ArrayBuffer) {
  // Lazy import prevents module-load failures from crashing route initialization.
  await ensurePdfGlobals();
  const { PDFParse } = await import('pdf-parse');
  const pdf = new PDFParse({ data: new Uint8Array(arrayBuffer) });
  const textResult = await pdf.getText();
  return textResult.text?.trim() ?? '';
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
    const fullText    = await extractPdfText(arrayBuffer);

    if (!fullText || fullText.length < 50)
      return NextResponse.json({ error: 'PDF appears to be empty or unreadable (scanned image PDFs are not supported yet).' }, { status: 422 });

    // ── 2. Chunk the text ─────────────────────────────────────────────────────
    const chunks = chunkText(fullText);

    if (chunks.length === 0)
      return NextResponse.json({ error: 'No text chunks could be created from this PDF.' }, { status: 422 });

    // ── 3. Load local embedding model (Xenova/all-MiniLM-L6-v2, 384-dim) ─────
    const extractor = await getExtractor();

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
    const message = err?.message || 'An unexpected error occurred.';
    return NextResponse.json(
      {
        error: message,
        hint: 'If this happens in production, check function logs and increase timeout/resources for embedding-heavy uploads.',
      },
      { status: 500 }
    );
  }
}
