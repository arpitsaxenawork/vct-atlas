import { Suspense } from 'react';
import { getRoadmapGraph } from '@/lib/data';
import { EcosystemDag } from '@/components/roadmap/EcosystemDag';

async function RoadmapLoader() {
  const graph = await getRoadmapGraph();
  return <EcosystemDag tournaments={graph.tournaments} links={graph.links} />;
}

export default function RoadmapPage() {
  return (
    <div className="space-y-10">
      <header className="space-y-2 pb-6 border-b border-[var(--border-hairline)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          Ecosystem DAG
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text-primary)]">
          2027 VCT Qualification Roadmap
        </h1>
        <p className="text-sm font-normal leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          Interactive DAG tracing Open Qualifiers → Open Play-Ins → Open Playoffs → Kickoff / Cups → Masters → Champions Austin.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-[640px] rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-center text-xs text-[var(--text-secondary)]">
            Loading qualification graph...
          </div>
        }
      >
        <RoadmapLoader />
      </Suspense>
    </div>
  );
}
