import { NextRequest, NextResponse } from 'next/server';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const maxDuration = 300;

let _supabase: SupabaseClient | null = null;
function getSupabase() {
  if (!_supabase) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Missing Supabase configuration. Expected NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_KEY).');
    }

    _supabase = createClient(
      supabaseUrl,
      serviceRoleKey
    );
  }
  return _supabase;
}

let _extractorPromise: Promise<any> | null = null;
async function getExtractor() {
  if (!_extractorPromise) {
    _extractorPromise = import('@xenova/transformers').then(async (mod: any) => {
      const { env, pipeline } = mod;

      // Force pure WASM backend on serverless to avoid native onnxruntime-node dependency.
      env.allowLocalModels = false;
      env.useFS = false;
      env.useFSCache = false;
      env.backends.onnx.wasm.proxy = false;
      env.backends.onnx.wasm.numThreads = 1;

      return pipeline(
        'feature-extraction',
        'Xenova/all-MiniLM-L6-v2',
        { device: 'wasm' }
      );
    });
  }
  return _extractorPromise;
}

async function extractPdfText(arrayBuffer: ArrayBuffer) {
  // Polyfill DOMMatrix for pdfjs-dist in Node environment.
  if (!globalThis.DOMMatrix) {
    (globalThis as any).DOMMatrix = class DOMMatrix {
      a: number = 1;
      b: number = 0;
      c: number = 0;
      d: number = 1;
      e: number = 0;
      f: number = 0;
      constructor(transform?: DOMMatrix | string | number[]) {
        if (transform && Array.isArray(transform)) {
          [this.a, this.b, this.c, this.d, this.e, this.f] = transform;
        } else if (transform instanceof (globalThis as any).DOMMatrix) {
          Object.assign(this, transform);
        }
      }
      multiplySelf() {
        return this;
      }
      preMultiplySelf() {
        return this;
      }
      translateSelf() {
        return this;
      }
      scaleSelf() {
        return this;
      }
    };
  }

  // Preload worker handler so pdfjs can run in fake-worker mode without resolving workerSrc from bundled chunks.
  const workerModule = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  (globalThis as typeof globalThis & { pdfjsWorker?: { WorkerMessageHandler?: unknown } }).pdfjsWorker = {
    WorkerMessageHandler: workerModule.WorkerMessageHandler,
  };

  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

  const pdf = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    disableWorker: true,
  } as any);
  const doc = await pdf.promise;
  const texts: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    try {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .filter((item: any) => 'str' in item)
        .map((item: any) => item.str)
        .join(' ');
      if (pageText.trim()) {
        texts.push(pageText);
      }
    } catch (pageErr) {
      console.warn(`[extractPdfText] Failed to extract page ${i}:`, pageErr);
    }
  }

  return texts.join('\n').trim();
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
