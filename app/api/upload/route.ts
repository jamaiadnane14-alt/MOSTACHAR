import { NextRequest, NextResponse } from 'next/server';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const maxDuration = 300;

let _supabase: SupabaseClient | null = null;

function decodeJwtPayload(token: string) {
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = Buffer.from(padded, 'base64').toString('utf8');
    return JSON.parse(json) as { role?: string };
  } catch {
    return null;
  }
}

function assertServiceRoleKey(serviceRoleKey: string) {
  const payload = decodeJwtPayload(serviceRoleKey);
  if (payload?.role && payload.role !== 'service_role') {
    throw new Error(
      `Invalid Supabase admin key role '${payload.role}'. Use SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_KEY) with service_role permissions.`
    );
  }
}

function getSupabase() {
  if (!_supabase) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Missing Supabase configuration. Expected NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_KEY).');
    }

    assertServiceRoleKey(serviceRoleKey);

    _supabase = createClient(
      supabaseUrl,
      serviceRoleKey
    );
  }
  return _supabase;
}

const EMBEDDING_DIM = 384;

type PdfTextItem = { str?: string };
type PdfTextContent = { items: PdfTextItem[] };
type PdfGlobal = typeof globalThis & {
  DOMMatrix?: typeof DOMMatrix;
  pdfjsWorker?: { WorkerMessageHandler?: unknown };
};

function normalizeVector(values: number[]) {
  let sumSquares = 0;
  for (const v of values) {
    sumSquares += v * v;
  }
  const norm = Math.sqrt(sumSquares) || 1;
  return values.map(v => v / norm);
}

function hashString32(input: string, seed: number) {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function localHashEmbedding(text: string, dim = EMBEDDING_DIM) {
  const vec = new Array<number>(dim).fill(0);
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  for (const token of tokens) {
    const h1 = hashString32(token, 2166136261);
    const h2 = hashString32(token, 374761393);
    const i1 = h1 % dim;
    const i2 = h2 % dim;
    const s1 = (h1 & 1) === 0 ? 1 : -1;
    const s2 = (h2 & 1) === 0 ? 1 : -1;
    vec[i1] += s1;
    vec[i2] += 0.5 * s2;
  }

  return normalizeVector(vec);
}

async function openAIEmbedding(text: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
      input: text,
      dimensions: EMBEDDING_DIM,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI embedding error (${response.status})`);
  }

  const json = await response.json();
  return json?.data?.[0]?.embedding as number[];
}

async function huggingFaceEmbedding(text: string) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) return null;

  const response = await fetch(
    'https://api-inference.huggingface.co/pipeline/feature-extraction/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: text,
        options: { wait_for_model: true },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`HuggingFace embedding error (${response.status})`);
  }

  const json = await response.json();
  if (!Array.isArray(json) || !Array.isArray(json[0])) {
    return null;
  }

  // HF feature-extraction may return token-level embeddings; mean pool and trim/pad to 384.
  if (Array.isArray(json[0][0])) {
    const tokenEmbeddings = json as number[][][];
    const width = tokenEmbeddings[0][0].length;
    const pooled = new Array<number>(width).fill(0);

    for (const token of tokenEmbeddings[0]) {
      for (let i = 0; i < width; i++) pooled[i] += token[i] || 0;
    }
    for (let i = 0; i < width; i++) pooled[i] /= Math.max(1, tokenEmbeddings[0].length);

    const resized = pooled.slice(0, EMBEDDING_DIM);
    while (resized.length < EMBEDDING_DIM) resized.push(0);
    return normalizeVector(resized);
  }

  const vec = (json[0] as number[]).slice(0, EMBEDDING_DIM);
  while (vec.length < EMBEDDING_DIM) vec.push(0);
  return normalizeVector(vec);
}

async function embedText(text: string) {
  const provider = (process.env.EMBEDDING_PROVIDER || '').toLowerCase();

  if (provider === 'openai') {
    const vec = await openAIEmbedding(text);
    if (vec) return normalizeVector(vec.slice(0, EMBEDDING_DIM));
  }

  if (provider === 'huggingface') {
    const vec = await huggingFaceEmbedding(text);
    if (vec) return vec;
  }

  // Auto mode: try OpenAI, then HuggingFace, then deterministic local fallback.
  const openAiAuto = await openAIEmbedding(text).catch(() => null);
  if (openAiAuto) return normalizeVector(openAiAuto.slice(0, EMBEDDING_DIM));

  const hfAuto = await huggingFaceEmbedding(text).catch(() => null);
  if (hfAuto) return hfAuto;

  return localHashEmbedding(text);
}

async function extractPdfText(arrayBuffer: ArrayBuffer) {
  // Polyfill DOMMatrix for pdfjs-dist in Node environment.
  const pdfGlobal = globalThis as PdfGlobal;
  if (!pdfGlobal.DOMMatrix) {
    class LocalDOMMatrix {
      a: number = 1;
      b: number = 0;
      c: number = 0;
      d: number = 1;
      e: number = 0;
      f: number = 0;
      constructor(transform?: number[] | LocalDOMMatrix) {
        if (Array.isArray(transform)) {
          [this.a, this.b, this.c, this.d, this.e, this.f] = transform;
        } else if (transform) {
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
    }
    pdfGlobal.DOMMatrix = LocalDOMMatrix as unknown as typeof DOMMatrix;
  }

  // Preload worker handler so pdfjs can run in fake-worker mode without resolving workerSrc from bundled chunks.
  const workerModule = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  pdfGlobal.pdfjsWorker = {
    WorkerMessageHandler: workerModule.WorkerMessageHandler,
  };

  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

  const pdf = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    disableWorker: true,
  } as { data: Uint8Array; disableWorker: boolean });
  const doc = await pdf.promise;
  const texts: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    try {
      const page = await doc.getPage(i);
      const content = (await page.getTextContent()) as PdfTextContent;
      const pageText = content.items
        .filter((item) => typeof item.str === 'string')
        .map((item) => item.str ?? '')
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

    // ── 3. Embed each chunk ───────────────────────────────────────────────────
    const rows: {
      text: string;
      law_name: string;
      domain: string;
      language: string;
      source_url: string | null;
      embedding: number[];
    }[] = [];

    for (const chunk of chunks) {
      const embedding = await embedText(chunk);

      rows.push({
        text:       chunk,
        law_name:   lawName.trim(),
        domain:     domain.trim(),
        language:   language || 'ar',
        source_url: sourceUrl?.trim() || null,
        embedding,
      });
    }

    // ── 4. Batch insert into Supabase ─────────────────────────────────────────
    const supabase = getSupabase();
    const BATCH_SIZE = 50;
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch         = rows.slice(i, i + BATCH_SIZE);
      const { error }     = await supabase.from('legal_chunks').insert(batch);
      if (error) {
        if (/row-level security policy/i.test(error.message)) {
          throw new Error(
            'Supabase insert blocked by RLS. Upload route must use a service_role key. Check Vercel env: SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_KEY) should be the Service Role key, not the anon/publishable key.'
          );
        }
        throw new Error(`Supabase insert error: ${error.message}`);
      }
    }

    // ── 5. Return success ─────────────────────────────────────────────────────
    return NextResponse.json({
      success:  true,
      law_name: lawName.trim(),
      domain:   domain.trim(),
      language: language || 'ar',
      chunks:   chunks.length,
    });

  } catch (err: unknown) {
    console.error('[/api/upload] Error:', err);
    const message = err instanceof Error ? err.message : 'An unexpected error occurred.';
    return NextResponse.json(
      {
        error: message,
        hint: 'If this happens in production, check function logs and increase timeout/resources for embedding-heavy uploads.',
      },
      { status: 500 }
    );
  }
}
