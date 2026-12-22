# Agent Stage v0.10.0 incident, December 22

Source and games floor logs reviewed. The source patch on fix/codex-resume-nudge has not been run against the packaged app. Line references and proposals below describe the original incident.

## Implementation

Codex resumes move generated writable roots to the workspace-write configuration override. Fresh starts keep their original flags. Single-line nudges use bracketed paste and a bounded quiet period before Enter. The main process coalesces overlapping nudges until UserPromptSubmit, inbox clearance or PTY exit. It does not issue blind extra Enters. A missed submit with no hook can still require manual Enter.

Direct messages bypass the quota notification filter. Broadcast filtering remains active. Generated Node hook senders compact oversized payloads to lifecycle fields and shorten large tool inputs. The socket limit stays in place. No historical messages were replayed.

## Resume

All four 01:27 UTC crash logs match the Codex refusal to confirm --add-dir before resume. src/main/hive.ts:1043 adds writable roots. src/main/index.ts:3996 passes those arguments to src/shared/commandLine.ts:188–191, which retains every flag after resume and the session ID.

On Codex resume only, omit generated --add-dir pairs when the saved workspace already covers the required roots. Keep fresh launches unchanged. If additional access requires confirmation, surface that before launching and preserve the agent for recovery. Verify both explicit and restart resume with the original session ID and actual inbox, outbox and project access, including a root outside the project.

## Unsent nudges

src/renderer/src/hooks/useHive.ts:758,891–903 enqueues and removes the nudge after IPC success. queueDelivery.ts:8–9 and useHive.ts:91–94 accept a successful PTY write as acknowledgement. src/main/index.ts:4129–4140 already sends a separate carriage return after 450 ms for Codex (140 ms otherwise). Only multiline payloads get paste markers. An accepted write can leave an unsent draft. Manual Enter worked. The exact TUI timing remains unproven.

Bracket single-line Codex nudges too. Track one pending nudge per PTY until a matching turn starts or its inbox files clear. If still idle with exactly that draft, unchanged user input, same PID and no modal, retry Enter alone once. Otherwise surface unconfirmed delivery. Exercise idle, busy-to-idle, delayed paste, user draft and modal cases on a disposable floor. Require one turn, no duplicates and no unintended submissions.

## Hook rejection

src/main/hooks.ts:26,348–362 rejects frames over 262144 bytes before parsing, including unterminated buffers. The log shows 327680 bytes in one rejection. Sender unknown. No demonstrated connection to either failure. Bound large optional fields before serialization and record sender metadata at the producer. Verify frames at and one byte over the limit and a subsequent valid connection.

## Missing orchestrator mail

Both 05:45 UTC IDs ending 78b183 and e5930c were inform messages. src/main/index.ts:384–389,686 suppresses all inform messages while the target is marked quotaExhausted, including human answers. src/main/hive.ts:2224–2226 skips the entire delivery before the inbox write. This explains delivered=[] regardless of whether the quota signal was accurate.

Persist direct mail before suppressing wakeups. Keep automated noise filtering separate and drain pending mail after quota clears. Replay both sender types with quota set, confirm two files and no wake, then clear quota and verify one wake and exactly one processing per file. Recover the original messages from sender records before replaying, as the event log contains only subjects.
