/**
 * dsh-grill-me — Antigravity-style /grill-me interview for DeepSeek Harness.
 *
 * Host half only:
 * - registers the bundled `grill-me` skill (user- and model-invocable), and
 * - registers a `/grill` command that forwards `/grill me <task>` to the
 *   canonical `/grill-me <task>` invocation.
 *
 * The interview itself runs through the native `ask_user_question` tool, so
 * this plugin adds no client UI and no model provider code.
 */
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export const name = 'grill-me'
export const inject = ['skills']

const SKILL_NAME = 'grill-me'
const PROVIDER_NAME = 'dsh-grill-me'
// DSH 0.4.0-rc.2 bundled-skill precedence rank. User-level skills outrank it,
// so the old ~/.agents/skills/grill-me was migrated out of that root.
const BUNDLED_SKILL_RANK = 600
const SKILL_BODY_URL = new URL('./assets/grill-me.md', import.meta.url)
const RESOURCE_BASE = {
  kind: 'directory',
  path: fileURLToPath(new URL('./assets/', import.meta.url)),
}
const INVOCATION = { modelInvocable: true, userInvocable: true }
const SKILL_DESCRIPTION =
  'Antigravity 风格的 /grill-me 需求访谈：先探索代码库，再一次只问一个问题，所有访谈问题都用 DSH 原生问题卡片（有选项时推荐答案排第一并标 (Recommended)；开放问题用无选项卡片直接填写），逐层追问直到与用户达成共识；共识后再开始工作，用 /plan /grill-me <任务> 时先产出实施计划供审批。当用户输入 /grill-me、/grill 或 /grill me、说“grill me”、或要求在动手前被逐项追问需求时使用。'

const CANDIDATE = {
  name: SKILL_NAME,
  description: SKILL_DESCRIPTION,
  invocation: INVOCATION,
  provider: PROVIDER_NAME,
  source: 'bundled',
  resourceBase: RESOURCE_BASE,
  rank: BUNDLED_SKILL_RANK,
  locator: SKILL_BODY_URL,
}

const provider = {
  name: PROVIDER_NAME,
  list: () => Promise.resolve([CANDIDATE]),
  async get(_candidate) {
    return {
      name: CANDIDATE.name,
      description: CANDIDATE.description,
      invocation: CANDIDATE.invocation,
      provider: CANDIDATE.provider,
      source: CANDIDATE.source,
      resourceBase: RESOURCE_BASE,
      content: await readFile(SKILL_BODY_URL, 'utf8'),
    }
  },
}

/**
 * `/grill me` and `/grill` are both accepted aliases. A leading standalone
 * `me` is stripped when present; any other input is the task itself.
 */
const ALIAS_INPUT = /^me(?:\s+([\s\S]*))?$/

function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value
  Object.freeze(value)
  for (const key of Reflect.ownKeys(value)) deepFreeze(value[key])
  return value
}

/**
 * Build a user-role message without depending on a runtime import of Harness
 * packages. Mirrors `createUserMessage` from @deepseek-ai/dsh-llm/message:
 * fresh identity, user role, cloned and deeply frozen input.
 */
function createUserMessage(input) {
  return deepFreeze(structuredClone({
    ...input,
    id: randomUUID(),
    role: 'user',
  }))
}

export function apply(ctx) {
  // The registry owns the provider lifecycle (registration is tied to this
  // plugin's layer/fiber and unregisters with it).
  ctx.skills.registerProvider(() => provider)

  // Optional: only active where a human command surface is composed.
  ctx.inject(['commands'], (commandCtx) => {
    commandCtx.commands.register({
      name: 'grill',
      description: '别名：/grill 或 /grill me <任务>，转发到 /grill-me 访谈',
      input: { hint: '[me] [任务]', attachments: true },
      handler: ({ agent, rawInput, attachments }) => {
        const text = rawInput.trim()
        const alias = ALIAS_INPUT.exec(text)
        // `/grill me <task>` and `/grill me` strip the alias word; `/grill <task>`
        // and bare `/grill` use the whole input as the task.
        const task = alias === null ? text : (alias[1] ?? '').trim()
        const forwarded = task === '' ? '/grill-me' : `/grill-me ${task}`
        const content = [
          ...attachments,
          ...(forwarded === '' ? [] : [{ type: 'text', text: forwarded }]),
        ]

        // Steering a user message that starts with `/grill-me` makes the
        // normal user-explicit skill gesture inject the bundled skill on the
        // next step, exactly as if the user had typed `/grill-me` directly.
        agent.steer(createUserMessage({ content, source: { kind: 'user' } }))
        return { kind: 'success', text: '正在开始 /grill-me 访谈…' }
      },
    })
  })
}
