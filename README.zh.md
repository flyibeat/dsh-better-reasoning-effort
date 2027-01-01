# DSH Better Reasoning Effort

## 首先感谢

- [HaoyueQin/dsh-better-reasoning-effort](https://github.com/HaoyueQin/dsh-better-reasoning-effort/tree/v0.5.6)（[MIT](LICENSE)）：本项目直接 Fork 自该仓库，沿用其模型与思考强度同屏的菜单、会话档位记忆、第三方模型适配和请求兼容实现。
- [HanaAyane/dsh-reasoning-effort](https://github.com/HanaAyane/dsh-reasoning-effort/tree/v1.0.2)（[MIT](LICENSE-HanaAyane)）：移植了角色精灵图、模型家族匹配、16 帧跑步动画、配色轨道、拖尾、粒子和冬装飘雪。感谢 [xihucuyudaichi](https://github.com/HanaAyane/dsh-reasoning-effort/pull/9) 贡献多模型形象的初版精灵图。

[English](README.md) · **中文**

## 快速上手

打开输入框的模型菜单，直接拖动滑块，或用方向键、Home 和 End 调档。模型行同步显示档位；松手后才提交，失败时回到原档位。换模型仍用原生列表和搜索。支持本版菜单标记的宿主在确认切到可调模型后会回到滑块，主动关闭、切换失败或可选档位不足两档时不强行打开。

打开 **插件 → 动态思考滑块 → 设置**，在「包含的组件」上方可预览全部十个跑动角色。点选卡片即可固定形象，选「跟随模型」恢复自动匹配，选「普通滑块」换回圆钮。这里和 **设置 → 模型 → 思考强度滑块** 共用同一组偏好，可设普通/冬装默认形象并调整大小（50%–125%）。预览只改本地显示，不向模型发请求。启用系统「减少动态效果」后显示静态形象。第三方模型仍由原插件的适配逻辑管理，不新增推理档位。

## 为什么需要它

`llm-pi-ai` 适配器接受每模型声明 `reasoningEfforts` 与 `input`，但没有任何东西告诉你第三方模型到底支持什么。当前内核的官方「模型」页有**「推理等级」**开关和**「输入类型」**复选框，而开关首次打开时给的是一份通用阶梯——`low` / `medium` / `high`，0.2.1 线另加 `off`——与模型本身毫无关系。在这些控件出现之前（「输入类型」在 `0.1.6-alpha.2`，「推理等级」在 `0.2.1-alpha.4`），这两个字段则完全够不着。无论哪种情况，未声明的第三方模型在 Composer 里**没有思考档位选择器**，手工声明的模型被当作**纯文本**；要声明就得读厂商文档、逐行手敲，或者手写 `settings.yaml` 块。本插件替你读文档：内置知识库给出档位、线上取值与模态，**自动适配直接通过官方控件本身把它们填进去**，由官方卡片自己的「保存」落盘。

## 特性

- **官方页内注入** — 官方「模型」页每个模型行的「模型选项」展开区内出现插件区块。行上带官方**「推理等级」**与**「输入类型」**控件时，自动适配直接驱动它们，区块只保留每模型默认档位与端点兼容项；没有这两个控件的内核上，区块自带档位网格与模态开关。所有改动随卡片自身的**「保存」**统一提交，**「取消」**则与卡片字段一起丢弃。
- **自动适配** — 一键把推荐档位、线上取值与输入类型**填进官方控件**，方式与手动操作一致：打开开关，逐行改名、填值、增删，并勾选**「图片」**。来源是内置模型知识库（15 家厂商 108 个条目，见[支持的模型](docs/supported-models.md)）、线协议推断，以及对供应商原始 `/models` 列表的同源探测；每条建议标注置信度。控件写不进的值会被报告，绝不静默丢弃；参考容量以只读提示出现、自行照抄。
- **自动填充** — 只有命中官方知识库的模型才会在启动时或会话中新增时自动补写（`autofill: false` / `modalityAutofill: false` 可关）；未知模型保持原样，直到你在它的行上点「自动适配」。
- **三种意图（仅限没有官方区块的内核）** — 在插件自带的档位网格里：全不勾 = 取消声明（回到继承）；只勾 off = 禁用推理；勾选档位 = 写入声明。有官方区块时，它的开关与各行就是唯一的操作面：关掉开关并保存即回到继承。
- **目录安全写入** — 使用 DSH 官方 `modelOverrides` 的路由保留已安装模型目录，只写入当前编辑模型的覆盖项。
- **Composer 思考强度滑块** — 官方模型菜单的弹出体被替换为上游风格的档位滑块（拖动 / 键盘，乐观提交、被拒回滚），附一行模型条目打开官方模型列表；右下角触发钮保持原样。切换模型会通过会话记忆链沿用你的档位（issue #4 的每模型默认档跨会话优先）。
- **每模型默认思考强度** — 模型行上的「默认思考强度」选择器，存在设置文档里，每个新会话打开该模型即用它。候选就是该行声明的档位——包括自动适配刚填进去、卡片尚未保存的那些。
- **请求头与 User-Agent** — 提供商卡片内编辑官方的 `headers` 字段（掩码显示、路径合并、随卡片保存），并在 fetch 层按 origin 精确接管 `user-agent` 的覆盖（官方适配器保留该名称）；同源 `/models` 探测一并覆盖，冲突时提示而不猜。
- **防御式注入** — 一切锚定官方页 DOM；官方升级改变结构时注入自动暂停，官方页不受影响。推理等级的驱动同样如此：驱动不了的区块原样保留，改为显示建议文本。
- 双语文案（中文 / English）。

## 支持的模型

自动适配知识库内置 **15 家厂商 108 个条目**（DeepSeek、OpenAI、Anthropic Claude、Gemini、Grok、Qwen、GLM、Kimi、Mistral、MiniMax、MiMo、豆包、混元、阶跃、文心——2026-08/09 与 2026-12-26 逐条对照官方文档复核，含视觉变体与无档位控制家族）。完整表格——匹配写法、档位 → 线上取值阶梯、默认档、模态、参考容量——见 **[docs/supported-models.md](docs/supported-models.md)**（由 [`src/knowledge.ts`](src/knowledge.ts) 生成，代码是权威数据源）。未列出的模型不会被自动填充；自动适配仍会为它们给出按路由协议推断的低置信度阶梯（`off` / `low` / `medium` / `high`；连协议都未知时为 `low` / `medium` / `high`），保存前请核对。

## 安装

本分支在 Git 中跟踪构建后的 `lib/`，干净检出即包含 host 与浏览器代码。包名 `dsh-better-reasoning-effort-flyibeat`，与原包分开。保持两款原插件禁用，勿让多个滑块或请求改写器同时运行。用 DSH 插件管理器添加本地构建的 `.tgz`。本 Fork 并非上游 npm 发布版。

保留原包的兼容范围，新增 `>=0.4.0-rc.1 <0.5.0-0`。版本声明不代表未来版本均已实测；无需为本版额外申请 0.4.0-rc.2 豁免。更新或回退前先备份模型设置。启用本版仍会按下文说明运行原有自动填充等功能，禁用不会撤销已保存的模型声明。

## 使用

1. 在官方「模型」页配置第三方供应商（API Key 等），点它的**「编辑」**。
2. 点行尾箭头展开某个模型行（**「模型选项」**）：
   - 点「思考强度」区块里的**「自动适配」**。官方**「推理等级」**开关打开，各行填入该模型的档位与 API 参数值（如 `off` / `low` / `high` / `xhigh`）；模型支持图片时，**「输入类型」**里的**「图片」**被勾选。参考容量以只读提示出现，可自行照抄进官方输入框；
   - 需要微调就在官方控件里改——档位下拉、「API 参数值」输入框、「添加档位」与删除按钮——并为新会话选一个**「默认思考强度」**；
   - 任何改动都处于**待写入**状态，点卡片自身的**「保存」**时一并落盘；**「取消」**（或刷新）则与卡片字段一起丢弃。
3. 协议兼容时会出现「端点兼容」分区——`openai-completions` 上设思考预算字段 / vLLM 优先级，`openai-responses` 上设 `max_output_tokens` 的处理方式。
4. 想撤销阶梯，把官方**「推理等级」**开关关掉并保存，模型即回到继承。没有官方区块的内核上则由插件自带的档位网格承担——全不勾 + 保存 = 取消声明；只勾 off + 保存 = 禁用推理（`false`）；模态行「清除声明」+ 保存 = 回到继承提供方默认。

保存后的档位在 Composer 里立即可选；声明了图片输入的模型可以端到端传附件。

## 配置

host 侧接受可选配置项（以下为默认值）：

```yaml
- insert:
    - id: dsh-better-reasoning-effort-flyibeat
      name: dsh-better-reasoning-effort-flyibeat
      config:
        autofill: true          # 启动时自动填充未声明的模型
        modalityAutofill: true  # 上述填充是否连带输入模态声明
        probeTimeoutMs: 15000   # /models 探测请求超时（毫秒）
        bootRetryDelaysMs: [1000, 2000, 4000, 8000, 16000, 30000]
        defaultGuard: true      # 强制思考梯子上的无档位调用落厂商默认档
```

## 工作方式（架构）

```
Browser (lib/client.js)                  Host (lib/index.js)
├─ DOM injector                          └─ Auto-fill
│   MutationObserver on the models page      settings/document-updated →
│   → mounts EffortEditor in each            invalidates the host cache;
│     model row's disclosure                 browser idle pass fills models
│   → sniffs the official Input-types     (knowledge base + inference)
│     and Reasoning-levels controls
├─ Composer injection
│   MutationObserver on the document
│   → ComposerSlider (root pane)
├─ EffortEditor (React component)
│   default effort / endpoint compatibility /
│   auto-adapt (zoned suggestions) / committed with the card's Save
│   └─ drives the official controls on rows that ship them:
│       Input-types checkboxes · Reasoning-levels switch and rows
│   └─ level checkboxes / wire values / modality toggle on older kernels
│   └─ writes settings.mutate (llm-pi-ai)
```

- `src/knowledge.ts` 的 `suggestEfforts()` 是知识库 + 推断引擎——host 与浏览器共用的纯函数。
- `src/client/injection/models-page-editor.ts` 的 `reconcile()` 定位模型行并挂载编辑器；浏览器侧由 `src/client/index.ts` 组装，每个注入缝一个模块（`src/client/injection/`）。
- `src/client/injection/official-reasoning.ts` 的 `driveOfficialReasoningLevels()` 把建议阶梯填进官方「推理等级」区块——每轮只做一个动作、动作前重读区块，因为它的行按位置标识。
- `src/client/ops.ts` 的 `createEditorApi()` 经 `settings.mutate` 写声明，保留行上其他字段，版本冲突时重读并重试一次。

## 开发

```bash
npm run typecheck   # tsc 严格检查
npm test            # vitest：知识库 / 推断 / 自动填充 / DOM 注入 / 写入
npm run build       # lib/*.js + lib/client.js（module-loader bundle）
```

锁文件保留上游的 `0.3.0-rc.2` 开发基线。干净检出后，`npm ci` 会安装依赖并执行构建；也可使用 `npm ci --ignore-scripts`，再运行 `npm run typecheck`、`npm test`、`npm run build`，最后用 `npm pack --ignore-scripts` 生成安装包。本分支跟踪生成的 `lib/`；修改源码后请重新构建并提交它，保持 GitHub 分支可直接使用。原项目早期各版本的结果见[上游兼容记录](docs/compatibility-notes.md)，不代表本分支实测。

## 已知限制

- 注入依赖官方「模型」页的 DOM（aria-label / class）；官方升级可能让注入暂停直至适配——期间官方页不受影响。
- 自动适配探测路由只应答**回环与 IP 字面量 host**（核心 `/api` 的 Host 白名单纪律、无 `trustedHosts` 旁路），且**从不跟随重定向**——只在 30x 后面列模型的网关拿不到端点证据，自动适配回退到知识库与协议推断。
- `reasoningEfforts` 声明是建议——端点真正接受什么以它的文档为准，请在 UI 里微调；知识库不追求穷尽，没有档位阶梯的家族不设条目。档位来自知识库而非端点的模型列表——列表能说明模型是否会推理，给不出它支持哪些档。
- 官方**「推理等级」**控件接受什么，是按页面实况读出的能力，而不是按版本号判断。`0.3.0-rc.5` 及更早的内核上 off 行不填 API 参数值，带取值的 off（如 DeepSeek 的 `none`；知识库 98 条阶梯里有 25 条）会不带值写入并在报告中点名；pi-ai 的 Gemini 路由固定五档、值即档位名，没有 off 与 max。这些情况按最接近的方式填写并报告——见[兼容性记录](docs/compatibility-notes.md)。
- 端点兼容开关刻意永不自动填充：它们描述的是网关行为而非模型能力。
- 模态词汇跟随 pi-ai 核心（当前 `text` / `image`）；更宽的网关支持（PDF / 音频 / 视频）按家族记录在案，核心词汇扩充前声明不了是设计使然。
- 命名启发式的模态建议（视觉风味 id）刻意标注低置信度，使用前请核对。
- 自建中转：对没有官方 host 认领的路由，自动填充会钉 `supportsDeveloperRole: false`（部分上游拒绝 `developer` 角色）；显式值永不被覆盖。
- 强制思考模型（无 `off` 的梯子，如 GLM-5.3）：无档位调用自动落厂商默认档而不是发 `thinking: disabled`——设 `defaultGuard: false` 可恢复原行为。路由级 `reasoning` 默认档可用官方式覆盖同一批调用、无需 guard：适配器取 `options.reasoningEffort ?? profile.reasoning`，配了默认档的路由不会走到关闭档（guard 也会为它让路）。
- guard 的活动情况在请求头区域内报告（已改写 N 次无档位调用、最近一次是哪个模型），因此「已安装但闲置」与「正在工作」可以区分；同一份报告也由 `/dsh-better-reasoning-effort-flyibeat/headers-config` 提供。
- **`headers` 中的凭据在磁盘上不脱敏**：只读视图会掩码，但设置文档仍明文保存——请当 API key 对待。
- **请求头区域的编辑态检测读取非官方信号**（官方行没有编辑器状态的 data 属性）；官方若改名该类词根，区域会停止出现——绝不弄坏页面。
- **同一时间只应有一个 `user-agent` 改写器**：同类 header 插件落在同一层，后写者赢；插件会检测并提示已知同类，但不覆盖未知情况。
- 请求层接管依赖官方适配器每请求新建 SDK 客户端——有端到端测试守护该边界，变化时会响亮地失败而不是静默失效。

## 许可

主项目沿用 [HaoyueQin 的 MIT 许可](LICENSE)；动画相关代码与素材一并保留 [HanaAyane 的 MIT 许可](LICENSE-HanaAyane)。
