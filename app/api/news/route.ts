import { NextResponse } from 'next/server';
import { getNewsFeed } from '@/lib/news/fetch';

export const revalidate = 1800;

/** GET /api/news?category=lab|research|media|community&limit=50 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');
  const limit = Math.min(Math.max(Number(searchParams.get('limit')) || 50, 1), 500);

  const feed = await getNewsFeed();
  const items = (category ? feed.items.filter((i) => i.category === category) : feed.items).slice(0, limit);

  return NextResponse.json(
    { fetchedAt: feed.fetchedAt, count: items.length, sources: feed.sources, items },
    { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } }
  );
}
