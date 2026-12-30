# Changelog

## 0.1.1

- Every interview question now uses the native question card, including vague tasks and genuinely open questions. Open questions omit `options` and use the card's write-in field; plain-text fallback happens only when `ask_user_question` is unavailable or fails for a non-cancellation reason.
- Added one-command CLI install instructions for DSH Desktop and DSH CLI / Web profiles.

## 0.1.0

- Initial public release.
- Bundled `grill-me` skill for Antigravity-style one-question-at-a-time interviews with DSH native question cards.
- `/grill-me` skill invocation and `/plan /grill-me` plan-mode workflow.
- `/grill` alias command: accepts `/grill <task>`, `/grill me <task>`, and bare `/grill` / `/grill me`; forwards attachments.
- skips are treated as non-approval with extra care for high-impact decisions; cancellation/stop ends the interview instead of falling back to text.
