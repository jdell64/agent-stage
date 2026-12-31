import { describe, expect, it } from 'vitest';
import { restartHiveIdentity, restorableAfterPtyLoss } from '../../src/shared/actingBossRestore';

describe('acting orchestrator restart', () => {
  it('restores the acting boss with the orchestrator role while the original stays standby', () => {
    const standby = { id: 'orchestrator', ptyId: 'pty-orchestrator', isOrchestrator: false, description: 'Standby Orchestrator' };
    const acting = { id: 'agent-data', ptyId: 'pty-agent-data', isOrchestrator: true, description: 'Acting Orchestrator — runs the floor' };
    const previousRoster = [acting, standby];
    const livePtys = new Set<string>();
    const restorable = previousRoster.filter((agent) =>
      !livePtys.has(agent.ptyId) && restorableAfterPtyLoss(agent)
    );

    expect(restorable.map((agent) => agent.id)).toEqual(['agent-data']);
    const restored = { ...restorable[0], ...restartHiveIdentity(restorable[0], 'agent-data') };
    expect(restored.isOrchestrator).toBe(true);
    expect(restored.role).toBe('orchestrator');
    expect(restartHiveIdentity(standby, 'agent-data')).toEqual({
      isOrchestrator: false,
      role: 'standby-orchestrator'
    });
  });

  it('never promotes a stale roster flag over the registry boss id', () => {
    const stale = { id: 'agent-old', isOrchestrator: true, description: 'Acting Orchestrator' };
    const identity = restartHiveIdentity(stale, 'agent-current');
    expect(identity.isOrchestrator).toBe(false);
    expect(identity.role).not.toBe('orchestrator');
  });

  it('keeps the ordinary fixed orchestrator on its dedicated boot path', () => {
    expect(restorableAfterPtyLoss({ id: 'orchestrator', isOrchestrator: true })).toBe(false);
    expect(restorableAfterPtyLoss({ id: 'assistant', isAssistant: true })).toBe(false);
    expect(restartHiveIdentity({ id: 'orchestrator' }, 'orchestrator')).toEqual({
      isOrchestrator: true,
      role: 'orchestrator'
    });
  });
});
