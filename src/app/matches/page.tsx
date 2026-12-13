import { MatchTicker } from '@/components/dashboard/MatchTicker';
import { Swords } from 'lucide-react';

export default function MatchesIndexPage() {
  return (
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#FF4655] mb-1">
          <Swords className="w-3.5 h-3.5" />
          Match Center
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
          Live, Upcoming &amp; Completed Matches
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Filter matches by Territory, Sub-region, Tier, or your personalized My Feed watchlist.
        </p>
      </div>

      <MatchTicker />
    </div>
  );
}
