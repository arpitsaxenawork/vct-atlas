'use client';

import React, { useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  Node,
  Edge,
  MarkerType,
  NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { vctService } from '@/services/vctService';
import { STATUS_STYLES, TERRITORY_COLORS, TIER_STYLES } from '@/lib/formatters';
import { Territory, Tournament } from '@/types/vct';
import { Radio, ArrowUpRight } from 'lucide-react';

interface TournamentNodeData extends Record<string, unknown> {
  tournament: Tournament;
  isHighlighted: boolean;
  isDimmed: boolean;
}

function TournamentNode({ data }: NodeProps<Node<TournamentNodeData>>) {
  const { tournament, isHighlighted, isDimmed } = data;
  const statusMeta = STATUS_STYLES[tournament.status];
  const territoryMeta = TERRITORY_COLORS[tournament.territory];

  return (
    <div
      className={`w-[230px] rounded-xl bg-[#121620] border p-3 transition-all cursor-pointer shadow-lg ${
        isHighlighted
          ? 'border-[#FF4655] ring-2 ring-[#FF4655]/30 scale-[1.02]'
          : isDimmed
          ? 'border-[#1E2433] opacity-35'
          : 'border-[#262E40] hover:border-slate-400'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !bg-slate-400 !border-[#0B0E14]"
      />

      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <span
          className={`text-[9px] font-medium px-1.5 py-0.5 rounded border ${TIER_STYLES[tournament.tier]}`}
        >
          {tournament.tier}
        </span>
        <span
          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
        >
          {tournament.status === 'live' && <Radio className="w-2 h-2" />}
          {statusMeta.label}
        </span>
      </div>

      <div className="text-xs font-semibold text-slate-100 leading-snug flex items-start justify-between gap-1">
        <span>{tournament.shortName}</span>
        <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px]">
        <span className={`px-1.5 py-0.5 rounded border ${territoryMeta.badge}`}>
          {tournament.subRegion}
        </span>
        <span className="font-mono text-slate-400">{tournament.format.split('-')[0]}</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !bg-[#FF4655] !border-[#0B0E14]"
      />
    </div>
  );
}

const nodeTypes = { tournamentNode: TournamentNode };

const TERRITORY_FILTERS: (Territory | 'All')[] = [
  'All',
  'Americas',
  'EMEA',
  'Pacific',
  'China',
];

export function EcosystemDag() {
  const router = useRouter();
  const [territoryFilter, setTerritoryFilter] = useState<Territory | 'All'>('All');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const allTournaments = useMemo(() => vctService.getTournaments(), []);
  const allLinks = useMemo(() => vctService.getAllTournamentLinks(), []);

  // Filter tournaments by territory + include connected Global events (Masters / Champions)
  const visibleTournaments = useMemo(() => {
    if (territoryFilter === 'All') return allTournaments;
    const baseIds = new Set(
      allTournaments
        .filter((t) => t.territory === territoryFilter)
        .map((t) => t.id)
    );
    // Add Global events reachable from this territory
    allLinks.forEach((l) => {
      if (baseIds.has(l.fromTournamentId)) {
        const target = allTournaments.find((t) => t.id === l.toTournamentId);
        if (target?.territory === 'Global') baseIds.add(target.id);
      }
      if (baseIds.has(l.toTournamentId)) {
        const src = allTournaments.find((t) => t.id === l.fromTournamentId);
        if (src?.territory === 'Global') baseIds.add(src.id);
      }
    });
    // Ensure Champions Austin is included if Masters is included
    allLinks.forEach((l) => {
      if (baseIds.has(l.fromTournamentId)) {
        const target = allTournaments.find((t) => t.id === l.toTournamentId);
        if (target?.territory === 'Global') baseIds.add(target.id);
      }
    });
    return allTournaments.filter((t) => baseIds.has(t.id));
  }, [territoryFilter, allTournaments, allLinks]);

  // Compute upstream + downstream connected set for hovered node
  const connectedIds = useMemo(() => {
    if (!hoveredId) return null;
    const related = new Set<string>([hoveredId]);

    // BFS upstream
    const upQueue = [hoveredId];
    while (upQueue.length > 0) {
      const curr = upQueue.shift()!;
      for (const l of allLinks) {
        if (l.toTournamentId === curr && !related.has(l.fromTournamentId)) {
          related.add(l.fromTournamentId);
          upQueue.push(l.fromTournamentId);
        }
      }
    }

    // BFS downstream
    const downQueue = [hoveredId];
    while (downQueue.length > 0) {
      const curr = downQueue.shift()!;
      for (const l of allLinks) {
        if (l.fromTournamentId === curr && !related.has(l.toTournamentId)) {
          related.add(l.toTournamentId);
          downQueue.push(l.toTournamentId);
        }
      }
    }

    return related;
  }, [hoveredId, allLinks]);

  const nodes: Node<TournamentNodeData>[] = useMemo(() => {
    return visibleTournaments.map((t, idx) => {
      const isHighlighted = connectedIds ? connectedIds.has(t.id) : false;
      const isDimmed = connectedIds ? !connectedIds.has(t.id) : false;
      return {
        id: t.id,
        type: 'tournamentNode',
        position: t.dagPosition ?? { x: (idx % 5) * 280, y: Math.floor(idx / 5) * 140 },
        data: {
          tournament: t,
          isHighlighted,
          isDimmed,
        },
      };
    });
  }, [visibleTournaments, connectedIds]);

  const visibleIdSet = useMemo(
    () => new Set(visibleTournaments.map((t) => t.id)),
    [visibleTournaments]
  );

  const edges: Edge[] = useMemo(() => {
    return allLinks
      .filter((l) => visibleIdSet.has(l.fromTournamentId) && visibleIdSet.has(l.toTournamentId))
      .map((l) => {
        const isHighlighted = connectedIds
          ? connectedIds.has(l.fromTournamentId) && connectedIds.has(l.toTournamentId)
          : false;
        const isDimmed = connectedIds ? !isHighlighted : false;

        const strokeColor =
          l.type === 'drop'
            ? '#F59E0B'
            : l.type === 'invite'
            ? '#A855F7'
            : l.type === 'points'
            ? '#38BDF8'
            : '#FF4655';

        return {
          id: l.id,
          source: l.fromTournamentId,
          target: l.toTournamentId,
          label: l.label,
          animated: isHighlighted || l.type === 'advance',
          style: {
            stroke: strokeColor,
            strokeWidth: isHighlighted ? 2.5 : 1.5,
            opacity: isDimmed ? 0.15 : isHighlighted ? 1 : 0.65,
          },
          labelStyle: {
            fill: '#CBD5E1',
            fontSize: 10,
            fontWeight: 500,
          },
          labelBgStyle: {
            fill: '#0B0E14',
            fillOpacity: 0.85,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
          },
        };
      });
  }, [allLinks, visibleIdSet, connectedIds]);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node<TournamentNodeData>) => {
      router.push(`/tournaments/${node.data.tournament.slug}`);
    },
    [router]
  );

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#121620] border border-[#232938] rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {TERRITORY_FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTerritoryFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                territoryFilter === t
                  ? 'bg-[#FF4655] text-white'
                  : 'bg-[#0B0E14] text-slate-400 border border-[#232938] hover:text-slate-200'
              }`}
            >
              {t === 'All' ? 'All Territories' : t}
            </button>
          ))}
        </div>

        {/* Edge Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#FF4655]" /> Advance
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-500" /> Drop / LCQ
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-400" /> Points / Seed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-purple-500" /> Invite
          </span>
        </div>
      </div>

      {/* DAG Canvas */}
      <div className="h-[680px] w-full rounded-xl bg-[#0B0E14] border border-[#232938] overflow-hidden relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeMouseEnter={(_, node) => setHoveredId(node.id)}
          onNodeMouseLeave={() => setHoveredId(null)}
          onNodeClick={onNodeClick}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.35}
          maxZoom={1.6}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#1E2536" gap={24} size={1} />
          <Controls />
          <MiniMap
            nodeColor={(n) => {
              const t = (n.data as TournamentNodeData)?.tournament;
              return t ? TERRITORY_COLORS[t.territory].hex : '#64748B';
            }}
            maskColor="rgba(11, 14, 20, 0.75)"
          />
        </ReactFlow>

        <div className="absolute bottom-3 left-3 pointer-events-none px-3 py-1.5 rounded-lg bg-[#121620]/90 border border-[#232938] text-[11px] text-slate-400">
          Hover any event to trace upstream feeders &amp; downstream destinations · Click to open tournament
        </div>
      </div>
    </div>
  );
}
