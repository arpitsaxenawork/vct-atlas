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
import { STATUS_STYLES, TERRITORY_COLORS, TIER_STYLES } from '@/lib/formatters';
import { Territory, Tournament, TournamentLink } from '@/types/vct';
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
      className={`w-[224px] rounded bg-[var(--bg-surface)] border p-2.5 transition-all cursor-pointer ${
        isHighlighted
          ? 'border-[#FF4655] ring-1 ring-[#FF4655]'
          : isDimmed
          ? 'border-[var(--border-hairline)] opacity-35'
          : 'border-[var(--border-hairline)] hover:border-[var(--text-secondary)]'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !bg-[var(--text-secondary)] !border-[var(--bg-canvas)]"
      />

      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded border ${TIER_STYLES[tournament.tier]}`}>
          {tournament.tier}
        </span>
        <span
          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border flex items-center gap-1 ${statusMeta.className}`}
        >
          {tournament.status === 'live' && <Radio className="w-2 h-2" />}
          {statusMeta.label}
        </span>
      </div>

      <div className="text-xs font-semibold text-[var(--text-primary)] leading-snug flex items-start justify-between gap-1">
        <span>{tournament.shortName}</span>
        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px]">
        <span className={`px-1.5 py-0.5 rounded border ${territoryMeta.badge}`}>
          {tournament.subRegion}
        </span>
        <span className="font-mono text-[var(--text-secondary)]">{tournament.format.split('-')[0]}</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !bg-[#FF4655] !border-[var(--bg-canvas)]"
      />
    </div>
  );
}

const nodeTypes = { tournamentNode: TournamentNode };
const TERRITORY_FILTERS: (Territory | 'All')[] = ['All', 'Americas', 'EMEA', 'Pacific', 'China'];

interface EcosystemDagProps {
  tournaments: Tournament[];
  links: TournamentLink[];
}

export function EcosystemDag({ tournaments, links }: EcosystemDagProps) {
  const router = useRouter();
  const [territoryFilter, setTerritoryFilter] = useState<Territory | 'All'>('All');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visibleTournaments = useMemo(() => {
    if (territoryFilter === 'All') return tournaments;
    const baseIds = new Set(
      tournaments.filter((t) => t.territory === territoryFilter).map((t) => t.id)
    );
    links.forEach((l) => {
      if (baseIds.has(l.fromTournamentId)) {
        const target = tournaments.find((t) => t.id === l.toTournamentId);
        if (target?.territory === 'Global') baseIds.add(target.id);
      }
      if (baseIds.has(l.toTournamentId)) {
        const src = tournaments.find((t) => t.id === l.fromTournamentId);
        if (src?.territory === 'Global') baseIds.add(src.id);
      }
    });
    links.forEach((l) => {
      if (baseIds.has(l.fromTournamentId)) {
        const target = tournaments.find((t) => t.id === l.toTournamentId);
        if (target?.territory === 'Global') baseIds.add(target.id);
      }
    });
    return tournaments.filter((t) => baseIds.has(t.id));
  }, [territoryFilter, tournaments, links]);

  const connectedIds = useMemo(() => {
    if (!hoveredId) return null;
    const related = new Set<string>([hoveredId]);

    const upQueue = [hoveredId];
    while (upQueue.length > 0) {
      const curr = upQueue.shift()!;
      for (const l of links) {
        if (l.toTournamentId === curr && !related.has(l.fromTournamentId)) {
          related.add(l.fromTournamentId);
          upQueue.push(l.fromTournamentId);
        }
      }
    }

    const downQueue = [hoveredId];
    while (downQueue.length > 0) {
      const curr = downQueue.shift()!;
      for (const l of links) {
        if (l.fromTournamentId === curr && !related.has(l.toTournamentId)) {
          related.add(l.toTournamentId);
          downQueue.push(l.toTournamentId);
        }
      }
    }
    return related;
  }, [hoveredId, links]);

  const nodes: Node<TournamentNodeData>[] = useMemo(() => {
    return visibleTournaments.map((t, idx) => ({
      id: t.id,
      type: 'tournamentNode',
      position: t.dagPosition ?? { x: (idx % 5) * 260, y: Math.floor(idx / 5) * 130 },
      data: {
        tournament: t,
        isHighlighted: connectedIds ? connectedIds.has(t.id) : false,
        isDimmed: connectedIds ? !connectedIds.has(t.id) : false,
      },
    }));
  }, [visibleTournaments, connectedIds]);

  const visibleIdSet = useMemo(
    () => new Set(visibleTournaments.map((t) => t.id)),
    [visibleTournaments]
  );

  const edges: Edge[] = useMemo(() => {
    return links
      .filter((l) => visibleIdSet.has(l.fromTournamentId) && visibleIdSet.has(l.toTournamentId))
      .map((l) => {
        const isHighlighted = connectedIds
          ? connectedIds.has(l.fromTournamentId) && connectedIds.has(l.toTournamentId)
          : false;
        const isDimmed = connectedIds ? !isHighlighted : false;

        const strokeColor =
          l.type === 'drop'
            ? '#D97706'
            : l.type === 'invite'
            ? '#9333EA'
            : l.type === 'points'
            ? '#0284C7'
            : '#FF4655';

        return {
          id: l.id,
          source: l.fromTournamentId,
          target: l.toTournamentId,
          label: l.label,
          animated: isHighlighted,
          style: {
            stroke: strokeColor,
            strokeWidth: isHighlighted ? 2.2 : 1.5,
            opacity: isDimmed ? 0.15 : isHighlighted ? 1 : 0.65,
          },
          labelStyle: {
            fill: 'var(--text-secondary)',
            fontSize: 10,
            fontWeight: 500,
          },
          labelBgStyle: {
            fill: 'var(--bg-canvas)',
            fillOpacity: 0.9,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
          },
        };
      });
  }, [links, visibleIdSet, connectedIds]);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node<TournamentNodeData>) => {
      router.push(`/tournaments/${node.data.tournament.slug}`);
    },
    [router]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {TERRITORY_FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTerritoryFilter(t)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                territoryFilter === t
                  ? 'bg-[#FF4655] text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t === 'All' ? 'All Territories' : t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3.5 text-[11px] text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#FF4655]" /> Advance
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-600" /> Drop / LCQ
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-600" /> Points / Seed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-purple-600" /> Invite
          </span>
        </div>
      </div>

      <div className="h-[640px] w-full rounded bg-[var(--bg-canvas)] border border-[var(--border-hairline)] overflow-hidden relative">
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
          <Background color="var(--border-hairline)" gap={24} size={1} />
          <Controls />
          <MiniMap
            nodeColor={(n) => {
              const t = (n.data as TournamentNodeData)?.tournament;
              return t ? TERRITORY_COLORS[t.territory].hex : '#64748B';
            }}
            maskColor="rgba(0, 0, 0, 0.25)"
          />
        </ReactFlow>
      </div>
    </div>
  );
}
