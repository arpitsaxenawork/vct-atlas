import { AgentRole } from '@/types/vct';

export interface AgentMeta {
  name: string;
  role: AgentRole;
  accent: string;
}

export const AGENTS: Record<string, AgentMeta> = {
  Jett: { name: 'Jett', role: 'Duelist', accent: '#38BDF8' },
  Raze: { name: 'Raze', role: 'Duelist', accent: '#FB923C' },
  Neon: { name: 'Neon', role: 'Duelist', accent: '#60A5FA' },
  Yoru: { name: 'Yoru', role: 'Duelist', accent: '#818CF8' },
  Iso: { name: 'Iso', role: 'Duelist', accent: '#A78BFA' },
  Waylay: { name: 'Waylay', role: 'Duelist', accent: '#C084FC' },
  Omen: { name: 'Omen', role: 'Controller', accent: '#6366F1' },
  Viper: { name: 'Viper', role: 'Controller', accent: '#34D399' },
  Brimstone: { name: 'Brimstone', role: 'Controller', accent: '#F97316' },
  Astra: { name: 'Astra', role: 'Controller', accent: '#C084FC' },
  Clove: { name: 'Clove', role: 'Controller', accent: '#F472B6' },
  Sova: { name: 'Sova', role: 'Initiator', accent: '#38BDF8' },
  Fade: { name: 'Fade', role: 'Initiator', accent: '#94A3B8' },
  Breach: { name: 'Breach', role: 'Initiator', accent: '#F59E0B' },
  Skye: { name: 'Skye', role: 'Initiator', accent: '#4ADE80' },
  'KAY/O': { name: 'KAY/O', role: 'Initiator', accent: '#60A5FA' },
  Gekko: { name: 'Gekko', role: 'Initiator', accent: '#A3E635' },
  Tejo: { name: 'Tejo', role: 'Initiator', accent: '#FBBF24' },
  Killjoy: { name: 'Killjoy', role: 'Sentinel', accent: '#FACC15' },
  Cypher: { name: 'Cypher', role: 'Sentinel', accent: '#94A3B8' },
  Vyse: { name: 'Vyse', role: 'Sentinel', accent: '#A855F7' },
  Deadlock: { name: 'Deadlock', role: 'Sentinel', accent: '#CBD5E1' },
  Sage: { name: 'Sage', role: 'Sentinel', accent: '#2DD4BF' },
};

export function getAgentMeta(agentName: string): AgentMeta {
  return (
    AGENTS[agentName] ?? {
      name: agentName,
      role: 'Duelist',
      accent: '#94A3B8',
    }
  );
}
