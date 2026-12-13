import { GitFork } from 'lucide-react';
import { EcosystemDag } from '@/components/roadmap/EcosystemDag';

export default function RoadmapPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#FF4655] mb-1">
            <GitFork className="w-3.5 h-3.5" />
            Directed Acyclic Graph (DAG)
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
            Path to Champions Austin 2027
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Interactive qualification map connecting Open Qualifiers, Open Play-Ins, Open Playoffs, Kickoffs, Territory Cups, LCQs, Masters, and Champions.
          </p>
        </div>
      </div>

      <EcosystemDag />
    </div>
  );
}
