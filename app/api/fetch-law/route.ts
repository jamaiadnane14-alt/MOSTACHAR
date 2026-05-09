import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

type PdfTextItem = { str?: string };
type PdfTextContent = { items: PdfTextItem[] };
type PdfGlobal = typeof globalThis & {
  DOMMatrix?: typeof DOMMatrix;
  pdfjsWorker?: { WorkerMessageHandler?: unknown };
};

const STOP_WORDS = new Set([
  // Arabic
  'في', 'من', 'إلى', 'على', 'عن', 'مع', 'هل', 'ما', 'ماذا', 'كيف', 'متى', 'أين',
  'هو', 'هي', 'هم', 'هن', 'أنا', 'نحن', 'أنت', 'أنتم', 'و', 'أو', 'لكن', 'إذا',
  'لو', 'بعد', 'قبل', 'عند', 'حتى', 'لأن', 'كان', 'يكون', 'كانت', 'هذا', 'هذه',
  'ذلك', 'تلك', 'هؤلاء', 'أولئك', 'التي', 'الذي', 'الذين', 'أن', 'إن', 'لا',
  'لم', 'لن', 'قد', 'سوف', 'يمكن', 'يجب', 'حق', 'حقوق',
  // French
  'le', 'la', 'les', 'de', 'du', 'des', 'un', 'une', 'et', 'ou', 'dans', 'sur',
  'par', 'pour', 'avec', 'qui', 'que', 'est', 'sont', 'avoir', 'être',
  // English
  'the', 'is', 'are', 'was', 'were', 'a', 'an', 'of', 'in', 'on', 'at', 'to',
  'for', 'and', 'or', 'not', 'can', 'has', 'have',
]);

async function extractPdfText(arrayBuffer: ArrayBuffer): Promise<string> {
  const pdfGlobal = globalThis as PdfGlobal;
  if (!pdfGlobal.DOMMatrix) {
    class LocalDOMMatrix {
      a = 1;
      b = 0;
      c = 0;
      d = 1;
      e = 0;
      f = 0;
      constructor(transform?: number[] | LocalDOMMatrix) {
        if (Array.isArray(transform)) {
          [this.a, this.b, this.c, this.d, this.e, this.f] = transform;
        } else if (transform) {
          Object.assign(this, transform);
        }
      }
      multiplySelf() { return this; }
      preMultiplySelf() { return this; }
      translateSelf() { return this; }
      scaleSelf() { return this; }
    }
    pdfGlobal.DOMMatrix = LocalDOMMatrix as unknown as typeof DOMMatrix;
  }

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
      if (pageText.trim()) texts.push(pageText);
    } catch {
      // skip failed pages
    }
  }

  return texts.join('\n').trim();
}

function extractKeywords(query: string): string[] {
  return query
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .map(w => w.toLowerCase())
    .filter(w => w.length > 2 && !STOP_WORDS.has(w));
}

function findRelevantChunks(text: string, keywords: string[], maxChunks = 10): string[] {
  // Split on article/chapter markers or double newlines
  const paragraphs = text
    .split(/\n{2,}|(?=الفصل\s+\d+)|(?=المادة\s+\d+)|(?=الباب\s+)|(?=Article\s+\d+)/i)
    .map(p => p.trim())
    .filter(p => p.length > 40);

  const scored = paragraphs.map(p => {
    const lower = p.toLowerCase();
    const score = keywords.reduce((sum, kw) => {
      return sum + (lower.split(kw).length - 1);
    }, 0);
    return { text: p, score };
  });

  const relevant = scored
    .filter(p => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxChunks)
    .map(p => p.text);

  // Fallback: return first 3 paragraphs if no keyword matches
  return relevant.length > 0 ? relevant : paragraphs.slice(0, 3);
}

async function fetchAndExtract(url: string): Promise<string> {
  const pdfResponse = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LegalBot/1.0)' },
  });
  if (!pdfResponse.ok) {
    console.warn(`[/api/fetch-law] Failed to fetch ${url} (${pdfResponse.status})`);
    return '';
  }
  const arrayBuffer = await pdfResponse.arrayBuffer();
  return extractPdfText(arrayBuffer);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query: string = body.query;

    // Accept either a single url or an array of urls
    const urls: string[] = Array.isArray(body.urls)
      ? body.urls
      : body.url
      ? [body.url]
      : [];

    if (urls.length === 0) return NextResponse.json({ error: 'url or urls is required' }, { status: 400 });
    if (!query) return NextResponse.json({ error: 'query is required' }, { status: 400 });

    const keywords = extractKeywords(query);

    // Fetch all PDFs in parallel and collect chunks from each
    const allChunks: string[] = [];
    await Promise.all(
      urls.map(async (url) => {
        const text = await fetchAndExtract(url);
        if (text.length > 50) {
          const chunks = findRelevantChunks(text, keywords);
          allChunks.push(...chunks);
          console.log(`[/api/fetch-law] url=${url} chunks=${chunks.length}`);
        }
      })
    );

    // Re-rank combined chunks and keep top 10
    const scored = allChunks.map(p => {
      const lower = p.toLowerCase();
      const score = keywords.reduce((sum, kw) => sum + (lower.split(kw).length - 1), 0);
      return { text: p, score };
    });

    const finalChunks = scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map(p => p.text);

    return NextResponse.json({ chunks: finalChunks, keywords });

  } catch (err: unknown) {
    console.error('[/api/fetch-law] Error:', err);
    const message = err instanceof Error ? err.message : 'Unexpected fetch-law error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
