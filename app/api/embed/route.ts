import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query)
      return NextResponse.json({ error: 'query is required' }, { status: 400 });

    const { pipeline, env } = await import('@xenova/transformers');

    // Tell Transformers.js to always download from remote (no local cache on Vercel)
    env.allowLocalModels = false;
    env.useBrowserCache = false;

    const extractor = await pipeline(
      'feature-extraction',
      'Xenova/all-MiniLM-L6-v2'
    );

    const output = await extractor(query, { pooling: 'mean', normalize: true });
    const embedding = Array.from(output.data as Float32Array);

    return NextResponse.json({ embedding });

  } catch (err: any) {
    console.error('[/api/embed] error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
