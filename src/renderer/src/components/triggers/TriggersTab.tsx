import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SchedulesSection } from './SchedulesSection';
import { ContextSection } from './ContextSection';
import { WebhooksSection } from './WebhooksSection';
import { OrgSection } from './OrgSection';
import { Muted, Scroll, TriggerCard } from './ui';

/**
 * TRIGGERS — every way the floor gets woken up without a human typing, in one
 * tab. Four types (src/shared/triggers.ts is the contract): schedules, context,
 * webhooks and organisation. Schedules is the oldest and used to BE this tab.
 *
 * This panel is a sidebar, so four flat forms would open as a wall. Each type is
 * a collapsed card carrying its name, a one-line "what this is", and a live
 * summary chip; schedules opens expanded because it is the incumbent and the
 * office calendar deep-links here. Inside a card, each row collapses the same
 * way, so nothing is more than two disclosures from legible.
 */
export function TriggersTab() {
  const { t } = useTranslation();
  const [schedulesSummary, setSchedulesSummary] = useState('');
  const [contextSummary, setContextSummary] = useState('');
  const [webhooksSummary, setWebhooksSummary] = useState('');
  const [orgSummary, setOrgSummary] = useState('');
  const [memoryEnabled, setMemoryEnabled] = useState(true);
  const [memoryInterval, setMemoryInterval] = useState(10080);
  const [memoryResult, setMemoryResult] = useState('');
  const [memoryBusy, setMemoryBusy] = useState(false);

  useEffect(() => {
    void window.cth.getConfig().then((config) => {
      setMemoryEnabled(config.reflectEnabled !== false);
      setMemoryInterval(Math.round((config.reflectIntervalMs ?? 604_800_000) / 60_000));
    }).catch(() => setMemoryResult('Could not load memory cleanup settings.'));
  }, []);

  const scanMemory = async () => {
    setMemoryBusy(true);
    try {
      const results = await window.cth.reflectNow();
      const condensed = results.filter((result) => result.condensed).length;
      const failed = results.filter((result) => !result.condensed).length;
      setMemoryResult(`Scan complete: ${condensed} condensed${failed ? `, ${failed} could not be condensed` : ''}.`);
    } catch {
      setMemoryResult('Memory cleanup could not be started.');
    } finally {
      setMemoryBusy(false);
    }
  };

  return (
    <Scroll>
      <Muted>{t('triggersTab.intro')}</Muted>
      <div style={{ height: 8 }} />

      <TriggerCard
        title={t('triggersTab.schedules')}
        blurb={t('triggersTab.schedulesBlurb')}
        summary={schedulesSummary}
        defaultOpen
      >
        <SchedulesSection onSummary={setSchedulesSummary} />
      </TriggerCard>

      <TriggerCard
        title="Memory cleanup"
        blurb="Condense older agent memories when they grow large."
        summary={memoryEnabled ? (memoryInterval === 10080 ? 'Weekly' : `Every ${memoryInterval} min`) : 'Off'}
      >
        <Muted>{memoryEnabled ? `Checks this floor ${memoryInterval === 10080 ? 'weekly' : `every ${memoryInterval} minutes`} and condenses memories that exceed the size or section threshold.` : 'Automatic memory cleanup is disabled.'}</Muted>
        <button type="button" disabled={memoryBusy} onClick={() => void scanMemory()} style={{ marginTop: 10, cursor: memoryBusy ? 'wait' : 'pointer' }}>
          {memoryBusy ? 'Checking memories…' : 'Check memories now'}
        </button>
        {memoryResult && <div role="status" style={{ marginTop: 8 }}>{memoryResult}</div>}
      </TriggerCard>

      <TriggerCard
        title={t('triggersTab.context')}
        blurb={t('triggersTab.contextBlurb')}
        summary={contextSummary}
      >
        <ContextSection onSummary={setContextSummary} />
      </TriggerCard>

      <TriggerCard
        title={t('triggersTab.webhooks')}
        blurb={t('triggersTab.webhooksBlurb')}
        summary={webhooksSummary}
      >
        <WebhooksSection onSummary={setWebhooksSummary} />
      </TriggerCard>

      <TriggerCard
        title={t('triggersTab.organisation')}
        blurb={t('triggersTab.organisationBlurb')}
        summary={orgSummary}
      >
        <OrgSection onSummary={setOrgSummary} />
      </TriggerCard>
    </Scroll>
  );
}
