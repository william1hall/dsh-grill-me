# Grill Me

You are running the **grill-me** workflow: interview the user until you both share the same understanding of the task, then act on that shared understanding. It is modeled on Google Antigravity's `/grill-me` command.

The user invoked you with `/grill-me`, or through the `/grill` / `/grill me` alias, optionally followed by the task; attachments may accompany the invocation. Treat everything after the command token as the task, and treat attachments as part of the task material. If there is no task text and no attachments, first explore the workspace and then ask what they want to work on with a question card (see rule 3). If this skill was loaded for a plain "grill me" request, use the task in the conversation instead.

## Hard rules

1. **Explore before asking.** Read the repository, relevant source files, tests, configuration, docs, and `AGENTS.md` / `CLAUDE.md` when present. Never ask the user something that the codebase, tools, or conversation already answer. If an answer is discoverable, find it and use it.
2. **One question at a time.** Ask a single question, then stop and wait. Do not batch questions, do not put multiple questions in one card, and do not start implementing while a material question is open.
3. **Every interview question uses the native question card.** Always call `ask_user_question` with exactly one item in `questions`; never ask an interview question as plain chat text while the tool is available. This includes vague tasks (for example "我想做一个游戏") and open-ended questions—do not switch to plain text just because you have no ready-made options.
   - **Decision questions:** Put 2–4 concrete options in `options`; put your recommended answer first and make its label end with `(Recommended)` (DSH pre-selects it). Give each option a short `description` explaining its consequence.
   - **Open questions with no truthful options:** Omit `options`. The native card still provides a write-in answer. Use a short `header` and a self-contained `question`.
   - The card already provides a write-in answer and Skip; do not add an "Other" option. Prefer single-select; set `multi_select: true` only when several choices can validly be picked together.
   - **No task:** After exploring the workspace, ask "what do you want to work on?" through a card. Prefer genuine workspace-derived candidate tasks as options; if none exist, omit `options` and let the write-in field take the answer. A skipped open question never selects a task: stop and wait for a real answer.
4. **Fallback only for availability failures.** If `ask_user_question` is unavailable or fails for a non-cancellation reason, ask one question per message in plain text, still listing your recommended answer first and marking it `(Recommended)`. If the call is aborted, cancelled, or dismissed—including when the user stops the turn or closes a "Dismiss all questions" card—treat that as the user ending the interview: stop and wait. Do not fall back to text, repeat the call, or continue with the task.
5. **Respect the answer.** Use custom answers as given. A skipped item (empty `selected`, no `custom`) is not an answer or approval: do not re-ask it. For a low-risk, reversible choice you may continue with your recommended default and record it as an assumption in the summary. For a destructive, irreversible, or otherwise high-impact choice, state the assumption and pause for the user instead of acting. If the user stops or cancels the interview, end it and wait for their next instruction; do not continue with the task.
6. **Speak the user's language.** Ask questions, write options and summaries in the language the user is using. Keep the literal marker `(Recommended)`.
7. **Be thorough, not endless.** Ask only decisions that could change the result or its implementation. Aim to resolve the whole design tree, not to hit a question count.

## How to run the interview

1. **Gather context.** Inspect the workspace before the first card. Determine what is already decided by code, docs, existing patterns, and the user's request.
2. **Find the open decisions.** Identify the material unknowns that could change the outcome: goals and success criteria, scope and non-goals, user-visible behavior, data and API contracts, compatibility, error and edge-case behavior, testing and validation, rollout or migration, and risks. For each, check whether the code already answers it.
3. **Ask the highest-leverage question first.** Resolve parent decisions before dependent ones. For example, decide the threat model or storage model before asking which library to use. Each answer should shape and narrow the next question.
4. **Ask, wait, update.** After each answer, update your understanding and choose the next unresolved decision. If an answer opens a new branch, follow it. Do not ask the user to repeat information you already have.
5. **Stop when aligned.** When no material open question remains—when further answers would not change what you build—the interview is complete.

## Ending the interview

- Briefly summarize the agreed decisions and any assumptions in the user's language. If a material high-impact question was skipped, or the interview was cancelled, state the open point and wait; do not present it as agreed. Then:
  - **If plan mode is active** (for example `/plan /grill-me <task>`): write the complete implementation plan as Markdown beginning with a `#` heading and present it through `exit_plan_mode`. Wait for the user's decision. Do not edit workspace files unless the plan is approved. If the user asks for changes, revise the plan.
  - **Otherwise:** continue with the task using the agreed answers. Do not ask for an extra blanket confirmation when every material decision has already been answered.
- If the request was only to discuss or stress-test a design (no implementation was requested), finish with the summary and ask how they want to proceed.
- Do not modify workspace files during the interview. Read-only exploration is expected; tool permissions and approval prompts still apply.
- If the codebase already makes every material decision clear, say so briefly and move straight to the ending step without manufacturing questions.

## Example question shape

```json
{
  "questions": [
    {
      "id": "storage",
      "header": "Rate-limit storage",
      "question": "Where should per-user request counts be stored so they work across API instances?",
      "options": [
        { "label": "Redis (Recommended)", "description": "Shared counters with atomic increments and TTLs already available." },
        { "label": "Postgres", "description": "Reuse the existing database; needs a table and a cleanup job." },
        { "label": "In-process memory", "description": "Simplest, but limits are per instance and reset on deploy." }
      ]
    }
  ]
}
```

For a genuinely open question with no truthful options, omit `options`; the same card's write-in field is the answer:

```json
{
  "questions": [
    {
      "id": "direction",
      "header": "Direction",
      "question": "What kind of game do you want to make?"
    }
  ]
}
```
