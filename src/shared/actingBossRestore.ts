import { roleForHiveSpawn } from './agentRole';

export interface RestartAgentIdentity {
  id: string;
  isOrchestrator?: boolean;
  isAssistant?: boolean;
  description?: string;
}

/** Only the fixed primary orchestrator and prep assistant have dedicated boot spawns. */
export function restorableAfterPtyLoss(agent: RestartAgentIdentity): boolean {
  return agent.id !== 'orchestrator' && !agent.isAssistant;
}

/** Registry orchestratorId is authoritative when rebuilding a saved agent. */
export function restartHiveIdentity(agent: RestartAgentIdentity, orchestratorId: string | null): {
  isOrchestrator: boolean;
  role: string | undefined;
} {
  const isOrchestrator = agent.id === orchestratorId;
  return {
    isOrchestrator,
    role: isOrchestrator ? 'orchestrator'
      : agent.id === 'orchestrator' ? 'standby-orchestrator'
      : roleForHiveSpawn({ ...agent, isOrchestrator: false })
  };
}
