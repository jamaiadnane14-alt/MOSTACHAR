import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const EMBEDDING_DIM = 384;

function normalizeVector(values: number[]) {
  let sumSquares = 0;
  for (const v of values) sumSquares += v * v;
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

async function huggingFaceEmbedding(text: string) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) {
    console.error('[/api/embed] HUGGINGFACE_API_KEY is not set');
    return null;
  }

  const response = await fetch(
    'https://api-inference.huggingface.co/pipeline/feature-extraction/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ inputs: text, options: { wait_for_model: true } }),
    }
  );

  if (!response.ok) {
    const body = await response.text();
    console.error(`[/api/embed] HuggingFace error ${response.status}:`, body);
    throw new Error(`HuggingFace embedding error (${response.status}): ${body}`);
  }
  const json = await response.json();
  if (!Array.isArray(json) || !Array.isArray(json[0])) return null;

  if (Array.isArray(json[0][0])) {
    const tokenEmbeddings = json as number[][][];
    const width = tokenEmbeddings[0][0].length;
    const pooled = new Array<number>(width).fill(0);
    for (const token of tokenEmbeddings[0])
      for (let i = 0; i < width; i++) pooled[i] += token[i] || 0;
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
  const hf = await huggingFaceEmbedding(text).catch((err) => {
    console.error('[/api/embed] HuggingFace failed, falling back to local hash:', err.message);
    return null;
  });
  if (hf) {
    console.log('[/api/embed] Used HuggingFace embedding');
    return hf;
  }
  console.warn('[/api/embed] Using local hash embedding fallback');
  return localHashEmbedding(text);
}

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query)
      return NextResponse.json({ error: 'query is required' }, { status: 400 });

    const embedding = await embedText(query);
    return NextResponse.json({ embedding });

  } catch (err: unknown) {
    console.error('[/api/embed] error:', err);
    const message = err instanceof Error ? err.message : 'Unexpected embed error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
