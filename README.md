# dsh-grill-me

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 添加 [Google Antigravity](https://antigravity.google/docs/commands/grill-me) 风格的 `/grill-me` 需求访谈：先把问题问清楚，再开始动手。

> 社区插件，与 Google / Antigravity 无隶属关系；交互设计参考了 Antigravity 的 `/grill-me` 文档。

- `/grill-me <任务>`：内置技能，输入 `/` 也能找到
- `/grill <任务>` / `/grill me <任务>`：别名命令；单独输入时从“要做什么”开始
- `/plan /grill-me <任务>`：访谈后先产出实施计划，等你审批
- 一次一题、DSH 原生问题卡片、推荐答案第一并标 `(Recommended)`
- 先探索代码库，只问代码回答不了的问题
- 纯 Host 插件，无第三方依赖、无构建步骤、无额外网络请求

## English quick start

`dsh-grill-me` adds an Antigravity-style `/grill-me` interview to DeepSeek Harness. The agent explores the codebase first, then asks one question at a time using DSH's native question cards: decision questions offer options with a `(Recommended)` choice first, and genuinely open questions use an optionless card with a write-in field. When the task is understood it continues; `/plan /grill-me <task>` produces an implementation plan for approval before code changes.

**Requirements:** DSH `^0.4.0-rc.2`, and the `ask_user_question` tool for cards (most presets include it; plain-text fallback happens only when the tool is unavailable or fails non-cancellation).

**Install with one command (DSH Desktop):** install the app's `dsh` command first via **Application → Manage dsh Command… → Install** (Windows) or **DeepSeek Harness → Manage dsh Command… → Install** (macOS), then run:

```bash
dsh plugin --profile desktop add github:william1hall/dsh-grill-me
```

DSH CLI / Web profile users: `dsh plugin --profile web add github:william1hall/dsh-grill-me` (replace `web` with your profile name).

**Or install from the UI:** open **Plugins → Add plugin** in DSH and enter `github:william1hall/dsh-grill-me` (or `https://github.com/william1hall/dsh-grill-me`). Enable the bundle if DSH asks. If the `/` menu has not updated, refresh the page or open a new session.

**Use:** `/grill-me <task>` · `/grill <task>` · `/grill me <task>` · `/plan /grill-me <task>`. A bare `/grill` or `/grill-me` starts with no task.

**Notes:** skipped answers are not approval; high-impact skips pause for confirmation. In the default blocking card mode the X button dismisses the whole pending question batch (like Antigravity's X); timed/keyed presets may only hide the card, and Stop always interrupts. The `/` menu descriptions are Chinese for now; the interview follows the user's language. MIT licensed.

## 安装

**要求**：DSH `^0.4.0-rc.2`（在 0.4.0-rc.2 上开发测试）。问题卡片依赖会话具备 `ask_user_question` 工具；缺少该工具或调用因非取消原因失败时，会退回文字提问。

### 一键安装（命令行）

DSH Desktop 用户需要先安装应用自带的 `dsh` 命令：Windows 菜单栏 **应用 → 管理 dsh 命令… → 安装**；macOS 菜单栏 **DeepSeek Harness → Manage dsh Command… → Install**。重开终端后运行：

```powershell
dsh plugin --profile desktop add github:william1hall/dsh-grill-me
```

DSH CLI / Web profile 用户（把 `web` 换成你的 profile 名）：

```powershell
dsh plugin --profile web add github:william1hall/dsh-grill-me
```

固定版本：

```powershell
dsh plugin --profile desktop add github:william1hall/dsh-grill-me#v0.1.1
```

> 只有桌面端安装的 `dsh` 命令能管理 `desktop` profile；从 npm 单独安装的 `dsh` 会拒绝该 profile。也可以用下面的图形界面方式安装。

### 从 GitHub 安装

1. 在 DSH 侧边栏打开 **Plugins → Add plugin**（中文界面为“插件 → 添加插件”）。
2. 输入 `github:william1hall/dsh-grill-me`，或粘贴 `https://github.com/william1hall/dsh-grill-me`。
3. 如果安装完成后没有自动启用，点击 **Enable now** / 启用。
4. 刷新页面或新建会话，让 `/` 菜单拿到最新目录。

> 从 Git 安装需要 DSH 能访问 GitHub。若网络访问 GitHub 不稳定，可把仓库镜像到其他 Git 托管，或下载 zip 解压后用本地目录安装。

### 本地目录安装（开发）

把仓库克隆到本地后，在 **Plugins → Add plugin** 中粘贴该目录的绝对路径（或按界面提示选择本地目录）。修改本地源码后，在插件页对插件行执行一次启用操作即可触发 profile 重新组合，无需重启。

安装或更新后，如果 `/` 菜单没有立即出现新条目，刷新页面或重开会话即可。

## 用法

- 输入 `/grill-me <任务>`：直接触发访谈；技能也会出现在输入框的 `/` 菜单里。
- 输入 `/grill <任务>`：等价别名（由 `/grill` 命令转发到 `/grill-me`，附件也会一并转发）。也兼容原来的 `/grill me <任务>` 写法；单独输入 `/grill` 等同于 `/grill-me`。
- 输入 `/plan /grill-me <任务>`：先访谈，达成共识后产出实施计划并进入 DSH 的计划审批，批准前不改代码。
- 不带任务直接输入 `/grill-me`：先探索工作区，再通过问题卡片问你想做什么；有真实候选项就给选项，否则用无选项卡片让你直接填写。

示例：

```text
/grill-me 给 bookmarks API 加上按用户限流
```

## 访谈体验

- 先探索代码库、文档、测试和现有模式，只问代码回答不了的问题。
- 一次只问一个问题。所有访谈问题都用 DSH 原生问题卡片呈现；决策题提供 2–4 个选项。
- 推荐答案排在第一位并标记 `(Recommended)`（DSH 会默认预选）；可点选、自由输入或跳过。
- 真正开放、没有真实可选项的问题（例如无任务时问“想做什么”）使用无选项卡片（仍由同一张卡片提供输入框），不会退回纯聊天提问，也不编造推荐任务。
- 沿决策树逐层追问，每个回答决定下一题，直到没有会影响结果的关键分歧。
- 跳过不等于批准：不重复问；低风险、可逆的决定可以采用推荐默认值并写明假设，高风险或不可逆的决定先说明假设并停下确认。
- 只有在没有 `ask_user_question` 工具，或调用因非取消原因失败时，才退回为一次一题的聊天文字提问；若用户停止、取消或放弃整组问题，则结束访谈并等待下一步。
- 访谈语言跟随用户；`/` 菜单说明目前为中文，插件页（Plugins）的标题与描述提供中英文。

## 收尾行为

- 若关键的高影响问题被跳过，或访谈被取消，先说明尚未确认的点并等待，不把它当作已达成共识。
- 默认（未处于计划模式）：简短复述已确认的决定和假设，然后按共识继续任务。
- 计划模式（例如 `/plan /grill-me <任务>`）：访谈后写出以 `#` 开头的完整 Markdown 计划，通过 `exit_plan_mode` 等待批准；批准前不修改工作区文件。
- 如果只是讨论或评审设计、没有要求实现：共识摘要后停下，询问下一步。
- 访谈期间不修改工作区文件（探索性读取除外）。

## 限制与注意事项

- **问题卡片依赖 `ask_user_question` 工具**：会话具备该工具时自动使用；缺少该工具或调用因非取消原因失败时退回聊天文字提问；用户取消、停止或关闭（放弃整组问题）则结束访谈。
- **卡片关闭行为取决于预设**：当前 desktop 默认的 blocking `ask_user_question` 卡片的 X 是“放弃整组问题 / Dismiss all questions”，会取消该次提问等待，效果类似 Antigravity 的 X；如果预设把 `ask_user_question` 配成 timed/keyed 模式，X 会变成“收起卡片，可从工具调用重新打开”。需要中断整个访谈时，停止按钮始终可用。
- **别名与 `/plan`**：`/grill <任务>` 和 `/grill me <任务>` 都会被转发成 `/grill-me`；与计划模式组合请用 `/plan /grill-me <任务>`。`/plan /grill`、`/plan /grill me` 不属于承诺用法。
- 停用或卸载本插件会同时移除 `/grill-me` 技能与 `/grill` 命令。
- 插件不额外发起模型请求，也不向外部发送数据。`/grill` 别名只是把一条普通用户消息交给 DSH（效果与直接输入 `/grill-me` 相同），该消息按 DSH 常规方式进入会话日志。
- `/grill-me` 依赖 DSH 的“用户显式技能调用”机制；如果 `/` 菜单暂时没显示新条目，直接输入命令仍会加载技能，刷新页面或重开会话后菜单应恢复。

## 工作原理

- Host 插件（`index.js`）注册一个内置技能 provider 和一个可选的 `/grill` 命令。
- `/grill` 只负责把任务包装成一条以 `/grill-me` 开头的用户消息交给 DSH；随后 DSH 的技能注入机制加载 `assets/grill-me.md` 中的完整访谈指令。
- 所有访谈提问都通过会话已有的 `ask_user_question` 工具完成，因此没有自绘 UI；有明确选项的决策题给出选项，开放问题使用无选项卡片。卡片关闭、跳过和取消行为遵循当前预设下的 DSH 原生实现。
- `/plan /grill-me <任务>` 依赖 DSH 的 plan mode：`/plan` 先进入计划模式并提交后面的任务消息，技能在计划模式下走 `exit_plan_mode` 审批流程。

## 常见问题

**输入 `/grill` 需要带 `me` 吗？**
不需要。`/grill <任务>`、`/grill me <任务>` 和单独 `/grill` 都可以。

**`/` 菜单里看不到 `/grill-me` 或 `/grill`？**
先确认插件已在 **Plugins** 中安装并启用，然后刷新页面（`Ctrl+R`）或打开一个新会话。旧的已打开会话可能仍缓存着旧的命令/技能目录。

**没有出现问题卡片，只看到文字提问？**
`/grill-me` 在工具可用时应始终通过问题卡片提问，包括开放问题。只有当前会话的 preset 没有 `ask_user_question` 工具，或该工具因非取消原因不可用时，才会退回一次一题的文字提问。若工具已启用却仍只看到文字问题，通常是指令没有被模型遵守；请刷新/重试，并可以把该次会话反馈给我。

**关闭问题卡片后访谈继续了吗？**
在当前默认 blocking 模式下，卡片 X 是“放弃整组问题”，会取消这次提问等待；技能也会结束访谈并等你下一步指示。需要立即停止整个运行时，仍可使用 DSH 的停止按钮。若预设使用 timed/keyed 模式，关闭卡片可能只是收起，问题仍可回答。

**`/plan /grill me <任务>` 不行？**
请使用 `/plan /grill-me <任务>`。别名命令 `/grill` 会先被 DSH 解释为命令，不能被 `/plan` 再次堆叠。

## 文件

| 文件 | 作用 |
|---|---|
| `index.js` | Host 插件：注册内置技能与 `/grill` 别名命令 |
| `assets/grill-me.md` | 访谈技能正文（即模型收到的完整指令） |
| `cordis.patch.yml` | Bundle patch：插入 `grill-me` 插件行 |
| `locale/en.json`、`locale/zh.json` | 插件管理器标题与描述 |
| `icon.svg` | 原创图标（对话气泡 + 问号） |
| `test/plugin.test.mjs` | 无需依赖的 Node 测试 |
| `README.md` | 本说明 |
| `CHANGELOG.md` | 版本记录 |
| `LICENSE` | MIT 许可 |

## 开发与测试

测试只依赖 Node.js 标准库：

```powershell
npm test
# 或：node --test --test-isolation=none test/plugin.test.mjs
```

在 DSH 的沙箱环境中运行时，`--test-isolation=none` 可避免 Node 测试运行器派生子进程被限制。修改 `assets/grill-me.md` 后无需重启，下一次加载技能会读取新内容；修改 `index.js` 后重新启用插件行即可。

## 许可

MIT，见 [LICENSE](LICENSE)。
