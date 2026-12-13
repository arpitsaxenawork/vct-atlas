import { Suspense } from 'react';
import { getRoadmapGraph } from '@/lib/data';
import { EcosystemDag } from '@/components/roadmap/EcosystemDag';

async function RoadmapLoader() {
  const graph = await getRoadmapGraph();
  return <EcosystemDag tournaments={graph.tournaments} links={graph.links} />;
}

export default function RoadmapPage() {
  return (
    <div className="space-y-4">
      <div className="border-b border-[var(--border-hairline)] pb-3">
        <h1 className="text-lg font-bold text-[var(--text-primary)]">
          2027 VCT Qualification Roadmap
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Interactive DAG tracing Open Qualifiers → Open Play-Ins → Open Playoffs → Kickoff / Cups → Masters → Champions Austin.
        </p>
      </div>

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
