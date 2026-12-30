import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { apply, inject, name } from '../index.js'

function createFakeContext() {
  const providers = []
  const commands = []
  const ctx = {
    skills: {
      registerProvider(create) {
        const provider = create({ signal: new AbortController().signal, invalidate() {} })
        providers.push(provider)
        return () => {}
      },
    },
    inject(deps, callback) {
      if (deps.includes('commands')) {
        callback({
          commands: {
            register(definition) {
              commands.push(definition)
              return () => {}
            },
          },
        })
      }
    },
  }
  return { ctx, providers, commands }
}

test('exports the expected Cordis plugin shape', () => {
  assert.equal(name, 'grill-me')
  assert.deepEqual(inject, ['skills'])
  assert.equal(typeof apply, 'function')
})

test('registers one bundled, user- and model-invocable grill-me skill', async () => {
  const { ctx, providers } = createFakeContext()
  apply(ctx)

  assert.equal(providers.length, 1)
  const provider = providers[0]
  assert.equal(provider.name, 'dsh-grill-me')

  const candidates = await provider.list()
  assert.equal(candidates.length, 1)
  const candidate = candidates[0]
  assert.equal(candidate.name, 'grill-me')
  assert.equal(candidate.provider, 'dsh-grill-me')
  assert.equal(candidate.source, 'bundled')
  assert.equal(candidate.rank, 600)
  assert.equal(candidate.invocation.modelInvocable, true)
  assert.equal(candidate.invocation.userInvocable, true)
  assert.match(candidate.description, /\/grill-me/)
  assert.match(candidate.description, /\(Recommended\)/)
  assert.match(candidate.description, /\/plan \/grill-me/)
  assert.match(candidate.description, /所有访谈问题都用 DSH 原生问题卡片/)

  const skill = await provider.get(candidate)
  assert.equal(skill.name, 'grill-me')
  assert.equal(skill.invocation.userInvocable, true)
  assert.match(skill.content, /ask_user_question/)
  assert.match(skill.content, /one question at a time/i)
  assert.match(skill.content, /\(Recommended\)/)
  assert.match(skill.content, /exit_plan_mode/)
  assert.match(skill.content, /Do not modify workspace files during the interview/)
  assert.match(skill.content, /not an answer or approval/)
  assert.match(skill.content, /Every interview question uses the native question card/)
  assert.match(skill.content, /never ask an interview question as plain chat text while the tool is available/)
  assert.match(skill.content, /Omit `options`/)
  assert.doesNotMatch(skill.content, /ask it as one plain-text question instead/)
  assert.match(skill.content, /aborted, cancelled, or dismissed/)
  assert.match(skill.content, /attachments as part of the task material/)
  assert.match(skill.content, /\/plan \/grill-me <task>/)
})

test('user-facing metadata and README describe the real card dismissal and plan form', async () => {
  const en = JSON.parse(await readFile(new URL('../locale/en.json', import.meta.url), 'utf8'))
  const zh = JSON.parse(await readFile(new URL('../locale/zh.json', import.meta.url), 'utf8'))
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8')

  assert.ok(en.meta.description.includes('/plan /grill-me <task>'))
  assert.ok(zh.meta.description.includes('/plan /grill-me <任务>'))
  assert.ok(en.meta.description.includes('closing a card dismisses the pending batch'))
  assert.ok(en.meta.description.includes('optionless card with a write-in field'))
  assert.ok(zh.meta.description.includes('放弃整组问题'))
  assert.ok(zh.meta.description.includes('无选项卡片'))
  assert.ok(readme.includes('放弃整组问题'))
  assert.ok(readme.includes('dsh plugin --profile desktop add github:william1hall/dsh-grill-me'))
  assert.ok(readme.includes('dsh plugin --profile web add github:william1hall/dsh-grill-me'))
  assert.ok(readme.includes('github:william1hall/dsh-grill-me#v0.1.1'))
  assert.ok(!readme.includes('纯开放、没有真实可选项的问题（例如无任务时问“想做什么”）会直接用文字'))
  assert.ok(!en.meta.description.includes('only hides'))
  assert.ok(!zh.meta.description.includes('仅隐藏'))
  assert.ok(!readme.includes('只是隐藏卡片'))
  assert.ok(!readme.includes('关闭卡片 ≠ 取消访谈'))
})

test('registers the /grill alias command', () => {
  const { ctx, commands } = createFakeContext()
  apply(ctx)

  assert.equal(commands.length, 1)
  const command = commands[0]
  assert.equal(command.name, 'grill')
  assert.equal(command.input.attachments, true)
  assert.equal(command.input.hint, '[me] [任务]')
  assert.match(command.description, /\/grill/)
  assert.match(command.description, /\/grill me/)
})

test('/grill me forwards the task as a user message starting with /grill-me', () => {
  const { ctx, commands } = createFakeContext()
  apply(ctx)
  const command = commands[0]

  const steered = []
  const agent = { steer(message) { steered.push(message) } }
  const result = command.handler({
    agent,
    rawInput: ' me Add per-user rate limiting',
    attachments: [],
  })

  assert.equal(result.kind, 'success')
  assert.equal(steered.length, 1)
  const message = steered[0]
  assert.equal(message.role, 'user')
  assert.deepEqual(message.source, { kind: 'user' })
  assert.deepEqual(message.content, [{ type: 'text', text: '/grill-me Add per-user rate limiting' }])
  assert.equal(typeof message.id, 'string')
  assert.ok(message.id.length >= 32)
  assert.equal(Object.isFrozen(message), true)
})

test('/grill me, bare /grill, and empty input forward the bare /grill-me command', () => {
  const { ctx, commands } = createFakeContext()
  apply(ctx)
  const command = commands[0]

  const steered = []
  const agent = { steer(message) { steered.push(message) } }
  for (const rawInput of [' me', ' me   ', '', '   ', 'me']) {
    const result = command.handler({ agent, rawInput, attachments: [] })
    assert.equal(result.kind, 'success')
  }
  assert.equal(steered.length, 5)
  for (const message of steered) {
    assert.deepEqual(message.content, [{ type: 'text', text: '/grill-me' }])
  }
})

test('/grill accepts a task directly without the literal "me"', () => {
  const { ctx, commands } = createFakeContext()
  apply(ctx)
  const command = commands[0]

  const steered = []
  const agent = { steer(message) { steered.push(message) } }
  const result = command.handler({
    agent,
    rawInput: ' Add per-user rate limiting',
    attachments: [],
  })

  assert.equal(result.kind, 'success')
  assert.deepEqual(steered[0].content, [{ type: 'text', text: '/grill-me Add per-user rate limiting' }])
})

test('/grill strips "me" only when it is a standalone leading word', () => {
  const { ctx, commands } = createFakeContext()
  apply(ctx)
  const command = commands[0]

  const steered = []
  const agent = { steer(message) { steered.push(message) } }
  command.handler({ agent, rawInput: ' meeting notes', attachments: [] })
  command.handler({ agent, rawInput: ' me, please', attachments: [] })
  command.handler({ agent, rawInput: ' me Fix it', attachments: [] })

  assert.deepEqual(steered[0].content, [{ type: 'text', text: '/grill-me meeting notes' }])
  assert.deepEqual(steered[1].content, [{ type: 'text', text: '/grill-me me, please' }])
  assert.deepEqual(steered[2].content, [{ type: 'text', text: '/grill-me Fix it' }])
})

test('/grill me forwards attachments in order before the forwarded text', () => {
  const { ctx, commands } = createFakeContext()
  apply(ctx)
  const command = commands[0]

  const steered = []
  const agent = { steer(message) { steered.push(message) } }
  const attachment = { type: 'image', mediaType: 'image/png', data: 'AA==' }
  const result = command.handler({
    agent,
    rawInput: ' me Plan the upload flow',
    attachments: [attachment],
  })

  assert.equal(result.kind, 'success')
  assert.deepEqual(steered[0].content, [
    attachment,
    { type: 'text', text: '/grill-me Plan the upload flow' },
  ])
})

test('/grill forwards a direct task with attachments in order', () => {
  const { ctx, commands } = createFakeContext()
  apply(ctx)
  const command = commands[0]
  const steered = []
  const agent = { steer(message) { steered.push(message) } }
  const attachment = { type: 'image', mediaType: 'image/png', data: 'AA==' }

  const result = command.handler({
    agent,
    rawInput: ' Plan the upload flow',
    attachments: [attachment],
  })

  assert.equal(result.kind, 'success')
  assert.deepEqual(steered[0].content, [
    attachment,
    { type: 'text', text: '/grill-me Plan the upload flow' },
  ])
})
