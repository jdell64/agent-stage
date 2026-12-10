'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./load-ts.cjs');

const {
  buildRemoteControlSessionName,
  clearCommandForProvider,
  compactionCommandForProvider,
  contextCommandsForProvider,
  formatLaunchTimestamp,
  isCompactionCommand,
  remoteControlCommandForProvider,
  terminalReadySettleMs,
  terminalReadyToReceive
} = loadTs('src/shared/providerAutomation.ts');

// — the queue's one-pending-compact invariant depends entirely on this predicate —

test('isCompactionCommand matches every provider that has a compact verb', () => {
  for (const p of ['claude', 'codex', 'grok', 'kimi', 'qwen', 'opencode', 'pi', 'copilot', 'cursor']) {
    const cmd = compactionCommandForProvider(p, '');
    if (!cmd) continue; // provider has no typeable compaction — nothing to dedupe
    assert.equal(isCompactionCommand(cmd), true, `${p}: ${cmd}`);
  }
});

test('a focus suffix still reads as a compaction command', () => {
  // This is the real queued shape — the trigger appends the operator's focus
  // text, so matching the whole string instead of the verb would never dedupe.
  assert.equal(isCompactionCommand('/compact keep the auth decisions'), true);
  assert.equal(isCompactionCommand('  /compact   keep everything  '), true);
});

test('prose that merely mentions compaction is NOT a command', () => {
  // The queue carries human instructions too; dropping one as a duplicate
  // compact would silently lose real work.
  assert.equal(isCompactionCommand('please /compact when you are done'), false);
  assert.equal(isCompactionCommand('compact the context'), false);
  assert.equal(isCompactionCommand('summarise and compact'), false);
  assert.equal(isCompactionCommand(''), false);
});

test('a clear command is not a compaction command', () => {
  assert.equal(isCompactionCommand('/clear'), false);
  assert.equal(isCompactionCommand('/new'), false);
});
const { DEFAULT_COMPACTION_FOCUS } = loadTs('src/shared/triggers.ts');
const { AGENT_PROVIDER_PRESETS } = loadTs('src/shared/agentProvider.ts');

test('each provider receives only its supported compaction syntax', () => {
  // Verbs differ per CLI: qwen dropped gemini-cli's /compact alias for /compress.
  assert.equal(compactionCommandForProvider('claude', ''), '/compact');
  assert.equal(compactionCommandForProvider('codex', ''), '/compact');
  assert.equal(compactionCommandForProvider('grok', ''), '/compact');
  assert.equal(compactionCommandForProvider('kimi', ''), '/compact');
  assert.equal(compactionCommandForProvider('qwen', ''), '/compress');
  assert.equal(compactionCommandForProvider('opencode', ''), '/compact');
  assert.equal(compactionCommandForProvider('pi', ''), '/compact');

  // No command we can trust → no keystrokes at all.
  for (const p of ['antigravity', 'crush', 'copilot', 'cursor', 'custom']) {
    assert.equal(compactionCommandForProvider(p), null, p);
  }
});

test('the focus rides along only where the TUI parses it', () => {
  const focus = 'keep the auth decisions';
  assert.equal(compactionCommandForProvider('claude', focus), `/compact ${focus}`);
  assert.equal(compactionCommandForProvider('grok', focus), `/compact ${focus}`);
  assert.equal(compactionCommandForProvider('kimi', focus), `/compact ${focus}`);
  assert.equal(compactionCommandForProvider('pi', focus), `/compact ${focus}`);
  assert.equal(compactionCommandForProvider('qwen', focus), `/compress ${focus}`);

  // codex/opencode ignore trailing text, so it must be dropped, not typed.
  assert.equal(compactionCommandForProvider('codex', focus), '/compact');
  assert.equal(compactionCommandForProvider('opencode', focus), '/compact');

  // Omitting the message keeps the trigger default, not a bare command.
  assert.equal(
    compactionCommandForProvider('claude'),
    `/compact ${DEFAULT_COMPACTION_FOCUS}`
  );
  // A whitespace-only message counts as empty.
  assert.equal(compactionCommandForProvider('claude', '   '), '/compact');
});

test('clearing uses each CLI own verb, not a hardcoded /clear', () => {
  assert.equal(clearCommandForProvider('claude'), '/clear');
  assert.equal(clearCommandForProvider('codex'), '/clear');
  assert.equal(clearCommandForProvider('kimi'), '/clear');
  assert.equal(clearCommandForProvider('qwen'), '/clear');
  // agy's /clear resets the conversation; Ctrl+L is the screen-only one.
  assert.equal(clearCommandForProvider('antigravity'), '/clear');
  // These three start a fresh session instead — '/clear' is not a command there.
  assert.equal(clearCommandForProvider('grok'), '/new');
  assert.equal(clearCommandForProvider('opencode'), '/new');
  assert.equal(clearCommandForProvider('pi'), '/new');
  // Palette-only TUI, print-mode CLI, Cursor (unverified slash surface), unknown binary.
  for (const p of ['crush', 'copilot', 'cursor', 'custom']) {
    assert.equal(clearCommandForProvider(p), null, p);
  }
});

test('a non-empty clear message overrides the table verbatim', () => {
  assert.equal(clearCommandForProvider('grok', '/clear'), '/clear');
  // The operator escape hatch for providers the table answers null for.
  assert.equal(clearCommandForProvider('crush', '/reset'), '/reset');
});

test('every provider preset has a considered context-command entry', () => {
  // Guards the whole point of the table: a new provider must be looked up, not
  // silently defaulted. A missing key would fall back to the all-null entry.
  for (const preset of AGENT_PROVIDER_PRESETS) {
    const entry = contextCommandsForProvider(preset.id);
    assert.ok(entry, preset.id);
    assert.ok(entry.compact === null || entry.compact.startsWith('/'), preset.id);
    assert.ok(entry.clear === null || entry.clear.startsWith('/'), preset.id);
    assert.equal(typeof entry.compactTakesFocus, 'boolean', preset.id);
  }
});

test('Claude alone receives a remote-control slash command with distinguishable session name', () => {
  const fixedDate = new Date(2026, 9, 31, 11, 20); // 10-31 11:20
  assert.equal(formatLaunchTimestamp(fixedDate), '10-31-1120');
  const sessionName = buildRemoteControlSessionName('Picard', fixedDate);
  assert.equal(sessionName, 'Picard_10-31-1120');
  assert.equal(buildRemoteControlSessionName('the orchestrator', fixedDate), 'the-orchestrator_10-31-1120');
  assert.equal(buildRemoteControlSessionName('Picard', fixedDate, 'Floor 2'), 'Floor-2_Picard_10-31-1120');
  // Both the slash-command path and CLI flag share the captured session name
  assert.equal(remoteControlCommandForProvider('claude', sessionName), '/remote-control Picard_10-31-1120');
  assert.equal(remoteControlCommandForProvider('claude', buildRemoteControlSessionName('the orchestrator', fixedDate)), '/remote-control the-orchestrator_10-31-1120');
  assert.equal(remoteControlCommandForProvider('claude', ''), '/remote-control');
  assert.equal(remoteControlCommandForProvider('codex', sessionName), null);
  assert.equal(remoteControlCommandForProvider('grok', 'Grok'), null);
  assert.equal(remoteControlCommandForProvider('kimi', 'Pam'), null);
});

test('a captured launch session name is stable across minute boundaries and retries', () => {
  const launchTime = new Date(2026, 9, 31, 11, 59, 58); // 11:59:58
  const capturedName = buildRemoteControlSessionName('Picard', launchTime);
  assert.equal(capturedName, 'Picard_10-31-1159');

  // Simulated CLI spawn args:
  const cliArgs = ['--other-flag'];
  cliArgs.push('--remote-control-session-name-prefix', capturedName);

  // Subsequent check / retry at a later time (past minute boundary):
  const retryTime = new Date(2026, 9, 31, 12, 0, 5); // 12:00:05
  // Generating a new session name at retryTime would diverge:
  const divergentName = buildRemoteControlSessionName('Picard', retryTime);
  assert.equal(divergentName, 'Picard_10-31-1200');

  // But sharing capturedName ensures the slash command matches the CLI flag identically:
  const slashCommand = remoteControlCommandForProvider('claude', capturedName);
  assert.equal(slashCommand, '/remote-control Picard_10-31-1159');
  assert.equal(cliArgs[2], capturedName);
  assert.equal(slashCommand, `/remote-control ${cliArgs[2]}`);

  // Retrying the slash command reuses the same capturedName without divergence:
  const retriedSlashCommand = remoteControlCommandForProvider('claude', capturedName);
  assert.equal(retriedSlashCommand, slashCommand);
});

test('provider readiness policies allow each TUI to settle', () => {
  assert.equal(terminalReadySettleMs('claude'), 400);
  assert.equal(terminalReadySettleMs('codex'), 500);
  assert.equal(terminalReadySettleMs('grok'), 500);
  assert.equal(terminalReadySettleMs('kimi'), 650);
});

test('continuous TUI repainting cannot block terminal readiness', () => {
  assert.equal(terminalReadyToReceive(false, 10_000, 'codex'), false);
  assert.equal(terminalReadyToReceive(true, 499, 'codex'), false);
  assert.equal(terminalReadyToReceive(true, 500, 'codex'), true);
  assert.equal(terminalReadyToReceive(undefined, 500, 'codex'), true);
});
