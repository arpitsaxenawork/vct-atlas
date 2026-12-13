import { NextRequest, NextResponse } from 'next/server';
import { fetchVlrEventsPage } from '@/lib/connectors/vlrEvents';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') === 'upcoming' ? 'upcoming' : 'completed';
  const rawPage = Number(searchParams.get('page') || '1');
  const page = Number.isFinite(rawPage) && rawPage >= 1 && rawPage <= 25 ? Math.floor(rawPage) : 1;

  const result = await fetchVlrEventsPage(page);
  const events = type === 'upcoming' ? result.upcoming : result.completed;
  const hasMore = type === 'completed' ? result.hasMoreCompleted : false;

  return NextResponse.json(
    {
      events,
      type,
      page,
      hasMore,
    },
    {
      headers: {
        'Cache-Control': 's-maxage=900, stale-while-revalidate=1800',
      },
    }
  );
}
