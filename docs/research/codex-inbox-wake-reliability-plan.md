# Codex Inbox Wake Reliability Plan

## Summary

Prevent inbox wakes from getting stranded as unsent Codex prompt text, make wake outcomes visible in logs, correct Codex roster activity, and stop the process still emitting outboxes for retired agent `dwight-mve57ev`.

## Implementation changes

- **Wake delivery:** Keep inbox wakes on the serialized submit path. Wait until Codex is idle before typing, confirm the prompt was submitted, and retry safely if it was not. If the terminal contains the exact wake text Agent Stage previously typed, replace that text and retry when Codex is idle. Leave all other terminal drafts untouched.
- **Token exhaustion:** Do not automatically wake or notify agents when their provider is known to be out of tokens.
- **Diagnostics and roster:** Log wake attempts and outcomes (queued, held with reason, submitted, retried, or failed), without message bodies. Use available Codex lifecycle or terminal signals so working Codex agents do not show “no activity yet.”
- **Retired Dwight emitter:** Identify and terminate the live process producing outboxes under `dwight-mve57ev`, then prevent that retired agent process from restarting. Keep a clear log if any late outbox from that ID is dropped.

## Test plan

- Verify a wake waits for a busy Codex session, submits once idle, and recovers only Agent Stage’s exact stranded wake text.
- Verify user-authored terminal drafts remain untouched and quota-exhausted agents are not woken.
- Verify wake logs cover holds, retries, success, and failure without recording message bodies.
- Verify Codex activity appears without status-line telemetry.
- Confirm the Dwight emitter is stopped and cannot restart, and cover late outboxes from the retired ID.

## Assumptions

- Floor-wide delivery pause remains an intentional hold; inbox wakes do not bypass it.
- Stranded wake recovery touches only the exact text Agent Stage typed.
- “Kill it” means terminate the process producing the retired Dwight outboxes and prevent that emitter from restarting.
