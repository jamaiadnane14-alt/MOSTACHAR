import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { query } = await req.json();

  if (!query)
    return NextResponse.json({ error: 'query is required' }, { status: 400 });

  const { pipeline } = await import('@xenova/transformers');
  const extractor = await pipeline(
    'feature-extraction',
    'Xenova/all-MiniLM-L6-v2'
  );

  const output = await extractor(query, { pooling: 'mean', normalize: true });
  const embedding = Array.from(output.data);

  return NextResponse.json({ embedding });
}
