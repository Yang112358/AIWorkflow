# 2026-07-06 Latest Progress Snapshot

## AIWorkflow Voice Provider Split

- UIAgentV6 has been moved into the new `C:\Users\cyrus\Desktop\AIWorkflow\UIAgentV6` workspace shape alongside provider folders.
- The main editor no longer exposes new Voice Input or Voice Output component buttons. Older saved workflows can still load legacy voice nodes, but new voice work should use the dedicated Voice Runtime path.
- The Model component group now includes `Voice Runtime`. Voice Runtime has only transcript/text, LLM, and narration-output ports, so the canvas represents orchestration while real speech I/O is delegated to provider services.
- Voice Output workflows now generate `Transcript/Text -> Voice LLM -> Voice Runtime -> Narration Output` instead of the older `Voice Input -> Voice Agent -> Voice Output` chain.
- API Settings now include a TTS Provider section with provider, URL, default voice, output format, and a Test TTS Provider button.
- Added `/api/voice/tts/health`, `/api/voice/tts/synthesize`, and `/api/voice-output/synthesize` as UIAgent bridges to the separate TTSProvider service.
- Added `C:\Users\cyrus\Desktop\AIWorkflow\TTSProvider`, a FastAPI TTS provider with CosyVoice-oriented endpoints, a default mock WAV backend for local pipeline verification, and optional `TTS_BACKEND=cosyvoice` / `COSYVOICE_UPSTREAM_URL=...` proxy mode.
- Added placeholder provider docs for future `LLMProvider` and `STTProvider` services.
- Updated smoke tests so voice-output workflow assertions match the new Voice Runtime structure, and added a browser-provider TTS bridge health check.
- Verified `TTSProvider` mock mode on `http://127.0.0.1:9880`: `/health`, `/api/tts/voices`, `/api/tts/synthesize`, and audio download all passed.
- Verified new `UIAgentV6` on `http://127.0.0.1:8066`: light smoke, full system smoke, in-app browser DOM check, and UIAgent-to-TTSProvider `/api/voice-output/synthesize` bridge all passed.

## Voice Workflow Cleanup And TTSProvider Config

- Cleaned the dedicated Voice Runtime Studio so it now focuses only on voice workflow work: source text/transcript, optional LLM narration rewrite, TTSProvider API configuration, voice output profile, generated audio, and trace output.
- Removed Browser fallback TTS controls from the Voice Runtime Studio and from the global TTS provider selector. Legacy browser voice code remains load-compatible, but the visible workflow path is now provider-first.
- Added UIAgent bridge endpoints for provider configuration: `GET /api/voice/tts/config` and `PUT/POST /api/voice/tts/config`.
- Added TTSProvider-side config endpoints: `GET /api/tts/config`, `PUT /api/tts/config`, and `POST /api/tts/config`, persisted under `TTSProvider/config/tts.local.json`.
- TTSProvider config now covers voice id, mode, language, emotion, style, speed, pitch, volume, output format, prompt text, reference audio URL, provider instruction, and sample rate.
- Voice Runtime Studio can read provider config, save provider config, test the provider connection, save the workflow profile, and call `/api/voice-output/synthesize` with the configured emotion/voice/style values.
- Verified again after cleanup: `python scripts\smoke_test.py http://127.0.0.1:9880`, `python scripts\smoke_test.py http://127.0.0.1:8066`, `python scripts\system_smoke.py --base-url http://127.0.0.1:8066`, and in-app browser DOM checks passed.

## Voice Runtime Studio

- Added a dedicated Voice Output workflow type for voice-output agents.
- The left workflow sidebar now includes `新建语音 Runtime workflow`. It creates a provider-first voice workflow with `Transcript/Text -> Voice LLM -> Voice Runtime -> Narration Output`, saves it, syncs it to `docs/workflows/`, and opens `/voice-output/{workflow_id}/studio`.
- Voice Runtime Studio is a dedicated tuning surface for persona, TTSProvider API URL, voice id, CosyVoice mode, language, emotion, style, speed, pitch, volume, output format, reference audio URL, prompt text, and provider instruction.
- Added `POST /api/voice-output/perform`. With `use_ai=false`, it returns the original transcript/text for smoke tests and plain playback. With `use_ai=true`, it uses the configured local/OpenAI-compatible or Google LLM to rewrite a voice transcript or text fallback into a natural narration script before TTS preview.
- Saved voice-output workflows use `voice.type = "voice-output-workflow"` and `interface.type = "voice-output-workflow"`, so the saved workflow list shows `调音` for this kind of workflow instead of the normal `语音` conversation action.
- Voice-output Runtime nodes now use `data-runtime-kind="voice-output"`, so restore/load only creates the clean provider-first ports: text/transcript input, Voice LLM, and narration output. Opening an older voice-output workflow through `调音` upgrades it to this clean canvas structure.
- Backend workflow persistence now preserves the full voice-output profile instead of reducing it to the generic Voice Agent fields, so persona/style/emotion/LLM/voice tuning settings survive reloads.
- Fixed the `新建语音 Runtime workflow` button appearing inert in cached browsers by bumping static asset versions and adding a system-smoke click assertion that verifies the generated canvas is voice-only and opens the Studio popup.
- The Studio now uses TTSProvider as the main audio generation path instead of browser-TTS preview.

## Published Voice Agent Runtime

- Added a standalone Voice Agent page for saved workflows: `/agents/{workflow_id}/voice`.
- Saved workflows are now synced to backend user data under `docs/workflows/` through `POST /api/workflows`; `GET /api/workflows` and `GET /api/workflows/{workflow_id}` expose saved workflow metadata and full workflow state.
- The editor left-sidebar saved workflow rows now include a `语音` action. It syncs the selected workflow to the backend, then opens the standalone Voice Agent page.
- The Voice Agent page loads a saved workflow, accepts typed fallback input or browser speech recognition, runs the saved Runtime chain through `/api/run`, supports stop-run and stop-speaking controls, and reads the answer with browser speech synthesis.
- Voice Agent settings currently cover browser STT, browser TTS, barge-in, continuous conversation mode, voice selection, and speech speed. This is the first working base for creating Doubao-style voice agents from UIAgent workflows.
- User-data boundary updated: saved workflow JSON lives in `docs/workflows/`; only `.gitkeep` is tracked.

## Verification

- `python -m py_compile app.py scripts\system_smoke.py scripts\smoke_test.py scripts\playwright_skill_smoke.py` passed.
- `node --check static\app.js` passed.
- `node --check static\voice-agent.js` passed.
- `node --check static\voice-output-studio.js` passed.
- `python scripts\smoke_test.py http://127.0.0.1:8066` passed, including the new Voice Agent page check.
- `python scripts\smoke_test.py http://127.0.0.1:8066` now also checks Voice Runtime Studio and `/api/voice-output/perform` with `use_ai=false`.
- `python scripts\system_smoke.py --base-url http://127.0.0.1:8066` passed: core HTTP smoke, API regressions, Playwright Browser Skill smoke, layout/theme smoke, Voice Agent page controls, and Voice Runtime Studio controls all passed.
- Codex in-app browser opened `http://127.0.0.1:8066/agents/smoke-voice-agent/voice` and confirmed the workflow name, manual input, send button, microphone button, and idle status render correctly.
- Codex in-app browser opened `http://127.0.0.1:8066/voice-output/browser-check/studio` and confirmed the new main-page creation button plus Studio generate/save/source/performance controls render correctly.

## Remaining Voice Work

- Add backend STT/TTS provider adapters for production-grade voice records instead of browser-only speech APIs.
- Add per-workflow voice profile settings in the editor UI, such as system prompt, persona, wake mode, voice provider, and transcript retention.
- Save conversation transcripts into workflow-scoped History with clear user/agent turn separation.
- Add a publish/share layer later if generated agents need URLs beyond local development.

# UIAgentV6 项目进度总结

更新日期：2026-06-13

## 结论

UIAgentV6 当前已经形成一个最小可运行模型：FastAPI 后端可以启动，静态前端可以访问，基础配置接口可用，画布可以完成模块添加、拖拽、端口连接、Runtime 选择与运行请求发送。当前本机 `http://127.0.0.1:8066` 服务处于可访问状态。

这版适合作为 V6 的重建基线：先保留最小可运行闭环，再逐步把 V5 中稳定的配置、知识库、执行历史、工作流能力迁移回来。

## 当前目录结构

```text
UIAgentV6/
├─ app.py
├─ README.md
├─ requirements.txt
├─ UIAgentV6_PROGRESS.md
├─ .gitignore
├─ config/
│  ├─ llm.example.json
│  └─ llm.local.json        # 本地私密配置，已被 .gitignore 忽略
└─ static/
   ├─ index.html
   ├─ app.js
   └─ styles.css
```

## 已完成能力

### 后端

- 使用 FastAPI 提供最小服务。
- `/` 返回前端页面。
- `/health` 提供健康检查。
- `/api/config` 返回安全的公开配置状态，不泄露 token 或 API key。
- `/api/settings/google` 与 `/api/config/google` 可保存 Google API key 和默认模型到 `config/llm.local.json`。
- `/api/run` 接收文字、图片、文件、语音转写、模型和 Runtime 信息，并调用对应 LLM provider。
- 支持 OpenAI-compatible Chat Completions 调用。
- 支持 Google Gemini/Gemma `generateContent` 调用。
- 支持从环境变量覆盖本地配置。
- 支持通过 `ollama list` 自动发现本机 Ollama 模型。
- PDF 文件在后端可选用 `pypdf` 提取文本。
- LLM 调用结果会返回 runtime trace，便于前端展示执行步骤。

### 前端

- 已有最小 Agent Canvas。
- 默认画布包含：文字输入、本地 LLM 接入、Agent Runtime、文本输出。
- 顶部模块库包含：
  - 输入端：文字输入、语音输入、图片输入、文件输入。
  - 模型端：本地 LLM 接入、Google LLM API、Agent Runtime。
  - 输出端：文本输出、图片输出、语音输出。
- 支持模块拖拽、删除、添加。
- 支持端口连接规则：非 Runtime 模块只能连接到 Runtime 对应端口，禁止普通模块互连。
- 支持多个 Runtime。
- 文本输出右侧端口可以作为 chat 输入连接到另一个 Runtime，用于简单串联。
- 下游 Runtime 运行时会自动合并上游文本输出与自身连接的文字输入，可继续串联到第三个 Runtime。
- 文字输入和文本输出的 chat 端口支持连接多个 Runtime，可用于一份输入驱动多条分支。
- 左侧新增可收起流程栏，包含 API 设置、新建流程、保存当前流程和已保存流程列表。
- 底部运行控制已从“运行当前 Runtime”升级为“上一步 / 下一步 / 全部运行”，按 Runtime 依赖顺序逐步执行并可回退输出状态。
- 全部运行会先执行上游 Runtime，确保第一段输出写入文本输出框后再传给下游 Runtime。
- 底部运行控制新增“停止”，可中断当前正在进行的 LLM 请求。
- 当前本机保存默认模型为 `qwen3:8b`，API 设置弹窗支持用户自定义本地模型、API URL 和 Token。
- API 设置弹窗新增本地 LLM 接口类型选择：Ollama 本地接口、OpenAI-compatible 自定义、MyAISat 接口。
- API 设置弹窗新增本地模型列表编辑框，保存后会直接更新本地 LLM 模块的模型 dropdown；删除默认模型时会把默认值切换到列表第一项，不再把已删除模型自动补回。
- 支持选择本地 Ollama 模型和 Google 模型。
- 支持 Google API 设置弹窗。
- 新增知识库模块：可在设置里把一个本地 folder 配置为知识库，连接到 Runtime 后会检索文本/PDF/JSON/CSV/代码等文件并注入 prompt。
- 新增 Slack 输出模块：设置里支持 Slack webhook、bot token 和 channel，连接到 Runtime 后可把本次文本输出发送到 Slack。
- Slack Output 已走通为真实输出能力：后端新增 `/api/settings/slack/test`，支持 Incoming Webhook 与 bot token + channel 两条发送路径；Runtime 最终响应统一经过 Slack finalize，普通 LLM 与 MySQL/Web/Chart/File/Playwright 等 direct skill 输出都可发送到 Slack；trace 记录 method/channel/ts/error，但不暴露 webhook URL 或 bot token。
- 新增 Skill 分类：包含 Auto Skill Detect 和 MySQL Skill。Auto Detect 会根据当前输入判断是否需要调用已连接 skill；MySQL Skill 当前作为 SQL/schema/query 规划能力接入 Runtime trace 和 prompt，并在 API 设置里提供 host、port、database、user、password 配置区。
- MySQL Skill prompt 现在会从 API Settings 动态读取并注入 host、port、database、user；示例命令必须使用当前配置里的端口值，不写死任何自定义端口。
- MySQL Skill 对“查看所有表 / SHOW TABLES”类请求增加直接执行路径：配置完整时后端用已保存连接执行 `SHOW TABLES`，配置不完整时直接返回缺失字段，不再把占位符交给 LLM。
- API 设置的 MySQL 区新增 Test MySQL 按钮和 `/api/settings/mysql/test`，可直接检查当前保存的 host、port、database、user、password 是否足够连接；空输入不再覆盖已保存的 host/database/user。
- MySQL Skill 模块新增 SQL Batch 输入框；连接 Runtime 后可不经过 LLM 直接执行 SQL batch 并把结果写入文本输出。默认允许 `SELECT`、`SHOW`、`DESCRIBE`、`EXPLAIN`、`WITH`；勾选模块内 `Allow write SQL` 后允许 `INSERT`、`UPDATE`、`DELETE`、`REPLACE` 并返回 affected rows；`DROP`、`ALTER`、`TRUNCATE` 等 schema/admin 操作继续拦截。
- 已验证 MySQL Skill 的基础数据库能力：`INSERT` 写入路径可执行并返回 affected rows，`SELECT` 可读取真实表，`SELECT ... JOIN ...` 可执行 join 查询；验证使用 `WHERE 1 = 0` 的零影响 INSERT，未写入测试垃圾数据。
- 新增真实 MySQL 测试库 `uiagent_skill_test`：包含 `customers`、`accounts`、`transactions`、`support_tickets` 四张表和测试数据；已通过 MySQL Skill 路径验证 `SHOW TABLES FROM uiagent_skill_test`、跨表 JOIN 查询，以及带 `Allow write SQL` 的 `INSERT ... ON DUPLICATE KEY UPDATE`。
- 移植 History Skill 到 V6 最小运行链路：画布新增 History Skill 模块，连接 Runtime 后可选择 `Use relevant history` 和 `Record this run`；后端会把运行摘要写入 `docs/history/runtime_records.jsonl`，把详细快照写入 `docs/history/runs/`，并在后续运行中按当前输入召回相关历史注入上下文。
- 明确 Docker/本地数据边界：用户相关文件统一放 `docs/`，其中 `docs/history` 保存历史记录，`docs/knowledge` 保存用户上传知识库文件，`docs/uploads` 保存 Runtime 文件输入；配置数据继续放 `config/`；UIAgent 应用代码与静态资源保持在应用目录。新增 `/api/docs/layout` 和 `/api/docs/knowledge/upload`，设置面板可上传知识库文件到 `docs/knowledge`。
- 知识库上传接口会在保存文件后自动把本地配置里的 `knowledge_base_path` 更新为 `docs/knowledge`，确保上传后的知识库文件能被后续 Runtime 读取。
- File & Document QA Skill 基础版补齐：知识库和文件输入新增 DOCX/PPTX/XLSX Office Open XML 文本抽取，PDF 继续走 `pypdf`；知识库检索从文件级提升为 chunk 级，返回 `[K1]` 等 citation markers、source、chunk、chars、extractor 和 preview；前端文本输出模块会在输出框下方显示 citation preview panel。
- Save File Output 文案已明确为最终文件名入口：File Export Skill 只负责选择格式；如果 Skill/LLM 文本里写了一个文件名、Save File Output 里写了另一个文件名，最终保存以 Save File Output 为准。
- 新增 Chart Skill：Runtime-only 模块，连接后自动补文字输入、文本输出和保存文件输出；后端使用 Python `matplotlib` 从文字或文件输入中的数字/CSV 数据生成 PNG，支持 Auto、Bar、Line、Scatter、Histogram、Pie，并保存到 `docs/outputs/charts/`。
- 新增 `requirements.txt`，记录 FastAPI 服务依赖和 Chart Skill 所需的 `numpy`、`matplotlib`。
- History 管理增强：左侧栏新增当前 workflow 的 History 管理区，可刷新并逐条删除 history；后端新增 workflow-scoped `GET /api/history`、`POST /api/history/delete` 与兼容 `DELETE /api/history/{record_id}`。每次 Runtime 请求都会带 `workflow_id/workflow_name`，History Skill 只召回当前 workflow 的历史记录，删除也限制在当前 workflow 范围内。
- History 刷新按钮已从左侧 History 管理区移动到底部运行控制条，和 `上一步 / 下一步 / 全部运行 / 停止` 放在一起，便于测试/运行时即时刷新当前 workflow history。
- History 管理区已从左侧流程栏迁移到右侧独立 History 边栏，支持像左侧流程栏一样收起/展开；主画布和底部运行控制条会同时避开左右两侧栏。顶部 components 模块库改为稳定 grid 布局，按钮文字居中换行，避免文字溢出按钮框。
- History 详情可完整查看：后端新增 workflow-scoped `GET /api/history/{record_id}/detail`，读取 `docs/history/runs/*.json` 里的完整 request、runtime steps 和 output；前端 History 记录卡片可点击打开大尺寸详情面板，完整文本和 JSON 保留换行并可滚动查看，删除仍由独立 `×` 按钮执行。
- 新增 `docs/SKILLS_BACKLOG.md`，根据 V5/V6 项目规划与商业企划整理后续应增加的 skills 列表，按当前基础能力、P0/P1/P2、推荐开发顺序、Skill Pack 映射和 Docker 数据边界组织。
- 新增轻量 smoke test 脚本 `scripts/smoke_test.py`，使用 Python 标准库自动检查 `/health`、`/api/config`、首页引用的静态资源，以及空 `/api/run` 请求校验。
- 新增全局主题切换：顶部工具栏提供 `Follow system`、`Light`、`Dark` 三档，选择会保存到 `localStorage`；输入框、输出框、设置面板、左右侧栏、画布和底部运行条均已接入主题变量，dark 模式下文本输入/输出保持可读。
- 顶部模块库已重新整合：新增最上方“模块组”区域；输入端单独占整行，文字/语音/图片/文件/知识库全部可见，不再因横向拥挤导致知识库被挤出视野；模型端、Skill、输出端保持分区展示。
- 顶部 Skill 面板新增中文搜索过滤和分类筛选：Skill 按“调度 / 数据 / 网页 / 媒体 / 代码 / 输出 / 检测”分组，分类 chip 和分组标题会显示当前匹配数量，搜索支持中文关键词，默认布局改为紧凑分组网格，避免 Skill 过多时横向挤满顶部。
- 模块组区域会读取已保存 workflow，并把保存的 workflow 导出为 `uiagent-v6-module-group` JSON。导出包明确只暴露一个输入端和一个输出端，接口中保存 `input/output` 的方向、类型、媒体类型和显示标签，例如文字、图片、语音、文件、知识库、Slack。
- 已保存 workflow 列表改为紧凑行布局，不再被单个保存项撑满侧栏；每条保存项新增“改”按钮，可重命名并同步当前 workflow、模块组和 History 标签。
- 顶部模块组改为紧凑横向滚动条，默认优先显示最近/常用模块组；每个模块组新增“锁/已锁”按钮，锁定后会保存到 `localStorage` 并优先排列在模块组列表前方。
- 顶部“模块组”已改名为“保存流程”；保存流程卡片新增“放入”按钮，可把已保存 workflow 作为单输入/单输出封装模块放入当前画布，模块端口会按文字、图片、语音等媒体类型映射到 Runtime 对应端口。
- 顶部输入端、模型端、Skill、输出端都改成分类横向滚动条，每个分类默认显示 3 个模块，更多模块通过横向滚动查看，避免顶部按钮继续堆叠撑开。
- 左侧已保存流程项改为“载入按钮 + 信息按钮”结构；点击信息按钮后才显示“改名字”和“删除”，减少侧栏视觉噪音。
- 保存流程封装模块会参与 Runtime 执行依赖排序：当其输入接上游 Runtime 输出、输出接下游 Runtime 输入时，运行顺序会把上游排在下游之前。
- 连线规则升级为两类：Runtime 链路仍然是模块连接 Agent Runtime；普通模块之间只允许“输出对象端口 -> 同类型输入端口”。当前支持文本输出到文字输入、图片输出到图片输入、语音输出到语音输入，类型不一致会被拒绝。
- 保存流程封装模块已升级为真实 workflow agent：会按自身保存 workflow 的输入/输出媒体类型暴露端口，支持同类型 `输入模块 -> 保存流程 -> 输出模块` 直连运行，不再为了显示结果强制多接一个 Runtime/LLM。
- Runtime 可把保存流程作为可调用 agent 调度：如果输入模块连接 Runtime，而保存 workflow agent 也连接到 Runtime 的文字/图片/语音输入侧，Runtime 会把当前输入传给该 workflow agent，并直接使用 agent 结果，不再额外调用外层 LLM。
- 底部执行计划会区分“独立运行的保存流程”和“被 Runtime 调用的保存流程”：有独立输入来源的保存流程会进入 `下一步/全部运行`，只作为 Runtime callable agent 的保存流程不会被提前单独执行。
- 修复 `Runtime -> 保存流程 agent -> 输出框` 链路：Runtime 现在会把保存流程输入端视为合法输出目标，运行完成后把自身输出写入下游保存流程输入缓存，再由保存流程执行并传递到输出框，不会再误报“请至少连接一个输出模块到当前 Agent Runtime”。
- 修复 `Runtime/LLM -> 保存流程 MySQL agent` 误传内容：当保存流程 agent 是 Runtime 的下游目标时，Runtime 会直接把原始输入传给保存流程执行，不再先调用外层 LLM 改写后再喂给 MySQL，避免把“所有 tables”误判成不存在的表名。
- MySQL direct route 增强：table list 意图会优先走 `SHOW TABLES`，不会再进入 `SHOW COLUMNS` schema 分支；中文/中英混合的“mysql 数据库有什么 tables / 当前数据库中的所有 tables”已验证返回表列表。
- MySQL Skill 去硬编码化：表名解析改为先读取当前数据库真实 `SHOW TABLES`，再从用户输入中匹配实际存在的表名；普通词 `table` 不会再被误当成表名。支持任意真实表的 `SHOW COLUMNS` 和 `SELECT * LIMIT 50` 数据预览，例如 `customers`、`transactions`、`support_tickets` 都通过同一套动态逻辑运行。
- SQL Schema Explorer 基础版已补齐到 MySQL Skill：无需手写 SQL 即可通过自然语言触发 `SHOW DATABASES`、当前库 `SHOW TABLES`、整库 schema overview、单表 columns、`SELECT * LIMIT 50` 行预览，以及 `information_schema.KEY_COLUMN_USAGE` 显式外键关系发现。
- 保存 workflow 时会显式序列化 textarea、select、checkbox 当前值，避免 SQL Batch、模型选择、Skill 开关在保存流程后丢失。
- MySQL Skill 明确限制为只能连接 Agent Runtime，不能连接输入模块或输出模块；浏览器验证中 MySQL Skill -> 文本输出被拒绝，而 MySQL Skill -> Agent Runtime 仍可连接。
- MySQL Skill 的 Runtime 中转链路已补齐：当 MySQL Skill 接到 Runtime 时，前端会自动确保同一个 Runtime 至少连有文字输入和文本输出；运行前也会兜底自动连接文本输出，保证 MySQL 查询结果能显示在输出框。
- MySQL Skill 的模块说明和拒绝提示已改为流程导向：输入框、MySQL Skill、输出框都接同一个 Agent Runtime，而不是 MySQL Skill 直接接输入/输出框。
- 输出到输入的直连线会真实传递数据：文本输出会写入目标文字输入，语音输出会写入目标语音输入转写区，图片输出会写入目标图片输入预览。已有手动文本输入会保留在下方，图片输入会区分手动图片和上游图片。
- Runtime 执行前会先应用所有输出到输入的直连传递，并按直连链路更新执行顺序；例如 Runtime A -> 文本输出 -> 文字输入 -> Runtime B 会让 Runtime A 排在 Runtime B 之前。
- MySQL Skill 新增自然语言表结构路由：例如“accounts 里都有什么 cols / columns”会直接执行 `SHOW COLUMNS FROM accounts` 并返回真实列信息，不再让 LLM 只给 SQL 建议。
- Auto Skill Detect 新增 `Force connected skill` 开关；勾选后会优先强制调用已连接 skill，不再把 skill 任务交给普通 LLM 只生成建议。MySQL Skill 在无 SQL Batch 且强制调用时默认执行安全读操作。
- MySQL Skill 表列表路由增强：连接 Auto Skill + MySQL Skill 时，类似“告诉我mysql里的图表”的请求会直接执行 MySQL 读取并返回真实表名，trace 中出现 `MySQL Skill Execute:completed`，不再返回“请执行 SHOW TABLES”的泛化建议。
- 移植 Web Search Skill：顶部 Skill 分类新增 `Web Search` 模块，模块只能连接 Agent Runtime；连接后可不依赖 LLM 直接联网搜索并把标题、链接和摘要写入同一 Runtime 的文本输出框。后端新增 `use_web_search_skill`、`Web Search Skill` trace、`Web Search Execute` 直接执行路径，Auto Skill Detect 可根据“联网/搜索/最新/news/url”等输入自动选择 Web Search。
- Web Search Skill 增强 URL 读取：当输入中包含 `http/https` URL 时，不再把整段输入当搜索词，而是直接抓取网页正文并返回 title、meta description、主要 headings 和正文摘录；同时会过滤 Runtime 注入的 `[文字输入]` 等标签，避免污染查询。
- Web Research Skill 补齐 provider 配置与 source citation card：API Settings 新增 Web Research 区，可选择 `Auto`、`DuckDuckGo HTML`、`Google Custom Search`、`Bing Web Search`，并保存 Google Search API Key/CX 与 Bing API Key 到本地 config；直接搜索和 URL 读取都会返回 `[S1]` source markers，并在文本输出框下方显示来源卡片。
- 强化 Demo Readiness Skill：新增 `Demo Ready` 模块，可直接检查 Local LLM、Google LLM、Web Research provider、Knowledge Base、MySQL、History、Slack、用户数据边界、静态资源和 Document Write readiness，并返回 pass/warn/fail 表格。
- 新增 Document Write Skill：新增 `Doc Write` 模块，写入范围限制在 `docs/` 下；支持 `.txt`、`.md` 的 write/overwrite/append，以及 `.xlsx` 的创建、追加行、修改单元格。Excel 由轻量 Office Open XML writer 生成，不依赖 openpyxl。
- 新增 File Export Skill 与 Save File Output：`File Export` 可把当前 Runtime 最终文本结果导出为 Excel `.xlsx`、CSV `.csv`、Word `.docx`、TXT `.txt`、PDF `.pdf`，统一保存到 `docs/outputs/`；`Save File` 输出模块显示文件名、格式、大小、路径和下载链接。浏览器只暴露 `/outputs/`，不暴露 `docs/history` 或其他用户文件目录。
- Save File Output 已补齐保存文件名输入：用户可在 Save File 输出框里填写 `report.pdf`、`result.xlsx` 等 `docs/outputs/` 下的目标文件名；`File Export Skill` 现在只负责选择导出格式，不再显示第二个文件名输入，避免两个组件同时配置文件名造成困惑。旧保存流程里的 File Export 文件名字段仍作为兼容 fallback 读取。新增组件定位改为优先落在当前可见画布附近，并自动聚焦新组件，避免新模块出现在画布很下方。
- Runtime 连接点显示已简化：平时只显示已经连接的 Runtime 端口；开始连接时所有 Runtime 端口淡显，可连接端口高亮为绿色并显示端口提示。右侧 `Save File` 橘色端口已改为百分比定位，保持在 Runtime 边框内，不再漂到外面。
- 修复 `static/index.html` 中文乱码：重建 HTML 外壳，保留所有 `app.js` 依赖的 ID/class/默认模块结构，并把左侧流程、顶部模块库、运行控制、History 侧栏、Settings 文案恢复为正常中文；静态资源版本更新到 `20260610-2`。
- 新增 Playwright Browser Skill：顶部 Skill 分类新增 `Playwright` 模块，后端通过 Python Playwright 真实打开 Chromium 页面，可执行 UI check、可见文本抽取、selector 检查、console/page error 收集，并可保存截图到 `docs/outputs/playwright/` 供 `/outputs/...` 下载。该 skill 可用于未来真实 UI 虚拟浏览器检测，也可响应用户浏览器自动化需求。
- 新增 `scripts/playwright_skill_smoke.py`：服务器运行时可执行 `python scripts\playwright_skill_smoke.py http://127.0.0.1:8066`，通过 `/api/run` 调用 Playwright Browser Skill 检查 `#canvas`、`.module-library`、`#runButton` 与 Playwright 模块按钮是否真实可见。
- 新增 GitHub Code Skill：顶部 Skill 分类新增 `GitHub` 模块，模块只能连接 Agent Runtime；输入 GitHub repo URL 时会通过 GitHub API 下载 zip archive 到 `docs/github/`，输入 GitHub blob/raw 文件 URL 时会下载单个源码文件到 `docs/github/` 并返回源码预览。后端新增 `use_github_skill`、`GitHub Code Skill` trace、`GitHub Code Execute` 直接执行路径，Auto Skill Detect 可识别 `github/repo/download code/下载代码/仓库/源码` 等意图。
- 移植 Agent-Reach RSS 通道为 `RSS Skill`：顶部 Skill 分类新增 `RSS` 模块，模块只能连接 Agent Runtime；输入 RSS/Atom/feed URL 时不依赖 LLM，后端直接 HTTP 拉取并用标准库 XML 解析最近条目，输出 feed 标题、链接、日期、作者和摘要。后端新增 `use_rss_skill`、`RSS Skill` trace、`RSS Execute` 直接执行路径，Auto Skill Detect 可识别 `rss/feed/atom/订阅源` 等意图。
- 移植 Agent-Reach YouTube/Bilibili 视频读取思路为 `Video Subtitle Skill`：顶部 Skill 分类新增 `Video` 模块，模块只能连接 Agent Runtime；输入 YouTube/Bilibili/b23 视频 URL 时调用 `yt-dlp` 读取视频元信息和字幕 URL，优先提取人工字幕，其次自动字幕，输出标题、作者、时长、描述和字幕摘录。后端新增 `use_video_skill`、`Video Subtitle Skill` trace、`Video Subtitle Execute` 直接执行路径，Auto Skill Detect 可识别 `youtube/bilibili/video/subtitle/字幕/转录` 等意图。
- 修复 Runtime 端口布局：本地 LLM 端口回到 Runtime 顶部中心，Skill 端口避开中心点，History Skill 移到底边，避免 LLM 连线与 skill 连线视觉错位。
- 修复 Video Subtitle Skill 字幕误提取：过滤 YouTube `live_chat/json`、HTML 页面和前端 JS 内容，只接受 `vtt/srt/json3/srv3/ttml/xml` 等真实字幕格式；没有真实字幕时明确显示“没有提取到字幕文本”，不再输出 YouTube 页面脚本。
- 完成 GitHub Skill Sources To Import 第 1 项基础版：新增 `Web Scraper Skill`（Apify/Web Scraper 计划的本地 extractor 版本）。顶部 Skill 分类新增 `Scraper` 模块，模块只能连接 Agent Runtime；输入 URL 后不依赖 LLM，后端直接抓取 HTML/JSON/文本页面，输出 title、meta description、headings、正文摘录、链接数量与 Top links、图片数量与 Top images、JSON-LD 结构化数据。后续可在同一模块上扩展 Apify API token、Actor 选择和 Dataset 输出。
- 支持图片预览、文件读取、音频文件记录、浏览器语音识别、浏览器语音朗读。
- 支持画布缩放、回到 Runtime、动态扩展和收缩画布。
- 使用 `localStorage` 保存画布状态。

### 配置状态

当前 `/api/config` 返回的公开状态显示：

```json
{
  "provider": "openai_compatible",
  "api_url_configured": true,
  "token_configured": true,
  "google_configured": true,
  "default_model": "qwen3:8b",
  "model_options": ["qwen3:8b", "gemma4:12b", "qwen3.6:27b", "qwen3.6:35b-a3b"],
  "google_default_model": "gemma-4-31b-it",
  "google_model_options": ["gemini-2.0-flash", "gemini-1.5-flash", "gemma-4-31b-it"],
  "temperature": 0.7
}
```

说明：本地私密配置文件 `config/llm.local.json` 已存在，但不应提交到 git。

## 本轮验证结果

| 检查项 | 结果 |
| --- | --- |
| Python 版本 | Python 3.12.10 |
| `app.py` 语法检查 | 通过 |
| `static/app.js` 语法检查 | 通过 |
| `GET /health` | 200，返回 `{ "ok": "true" }` |
| `GET /` | 200 |
| `GET /static/app.js` | 200 |
| `GET /static/styles.css` | 200 |
| `GET /api/config` | 200，配置状态可读 |
| `POST /api/run` 空请求 | 422，输入校验生效 |
| 主题切换浏览器检查 | 通过，`Follow system` / `Light` / `Dark` 三档可切换并写入 `body[data-theme]` |
| MySQL Skill 直连路由 | 通过，`告诉我mysql里的图表` 返回 `accounts/customers/support_tickets/transactions` 并走 `mysql-skill` provider |
| Force Skill Call | 通过，模糊输入在勾选强制调用后直接进入 `MySQL Skill Execute` |
| 顶部模块库重整 | 通过，模块组区域、输入端知识库按钮均可见 |
| 顶部 Skill 搜索与分类 | 通过，Playwright 验证默认显示 13 个 Skill；搜索 `mysql` 只显示 MySQL；切换“输出”分类只显示 Doc Write、File Export、Chart；分类 chip 计数正常 |
| Slack Output | 通过，新增 `/api/settings/slack/test`；无配置时返回缺失字段；本地 mock Incoming Webhook 验证 `send_slack_message` 成功 POST JSON text；monkeypatch `run_agent` 验证 Demo Readiness direct path 会追加 `Slack Output:sent` 并发送最终输出；bot token 路径验证会调用 `https://slack.com/api/chat.postMessage` 并传递 bearer token、channel、text |
| 模块组导出入口 | 通过，保存当前 workflow 后顶部模块组生成导出卡片，并显示输入/输出类型 |
| 保存流程紧凑布局 | 通过，左侧保存项高度收紧，并显示重命名按钮 |
| 模块组锁定排序 | 通过，点击“锁”后 `aria-pressed` 从 `false` 切换为 `true` |
| 输出到输入同类型直连 | 通过，文本输出右侧输出对象可连接文字输入，生成 `direct-link` |
| MySQL Skill 直连限制 | 通过，MySQL Skill -> 文本输出被拒绝，提示只能连接 Agent Runtime |
| MySQL Skill Runtime 链接 | 通过，MySQL Skill -> Agent Runtime 仍可连接 |
| MySQL 输出框自动兜底 | 待复测，逻辑已实现：MySQL Skill 接 Runtime 时自动确保 Runtime -> 文本输出 |
| V6 smoke test | 通过，`scripts/smoke_test.py` 检查 `/health`、`/api/config`、静态资源、空 `/api/run` 422 |
| 保存流程 agent 架构 | 通过静态和语法验证，已支持直连输入/输出与 Runtime 调用两种路径 |
| Runtime 到保存流程输出链路 | 通过语法与 smoke 验证，已把保存流程输入端计入 Runtime 输出目标 |
| MySQL 保存流程下游调用 | 通过，`告诉我mysql数据库里都有什么tables` 和 `MySQL当前数据库中的所有 tables` 都返回 `show_tables`，结果含 `accounts/customers/support_tickets/transactions` |
| History 完整详情 | 通过，最新记录 `run-20260603-200626-366c7944` 的 detail 接口返回完整 request/runtime/output，包含 13 个 runtime steps |
| MySQL Skill 可复用表查询 | 通过，`customers`、`transactions`、`support_tickets` 表数据查询均返回 `select_table_preview`；`accounts columns` 返回 `show_columns`，不再把 `table` 误识别为表名 |
| SQL Schema Explorer 路由 | 通过模拟 MySQL 返回验证，`show databases` -> `show_databases`，`database schema overview` -> `schema_overview`，`foreign key relationships` -> `show_relationships` |
| Web Search Skill | 通过，`POST /api/run` 输入 `搜索 Ollama gemma4 12b` 并设置 `use_web_search_skill=true` 返回 `provider=web-search`，trace 包含 `Web Search Execute:completed`，输出包含 5 条真实 URL |
| Web Search URL 读取 | 通过，输入 `[文字输入]\nhttps://lijie.me/\n告诉我这个网页都在讲什么` 返回 `action=fetch_url`，直接读取网页标题 `Jie Li`、描述、`News / Selected publications` 标题与正文摘录 |
| Web Research Provider / Citation Cards | 通过，`/api/config` 暴露 provider readiness；直接调用 `/api/run` URL fetch 返回 `Web Search Execute:completed`、`citations` 和 `[S1]` source marker，前端文本输出框会使用同一 citation panel 显示 source cards |
| Demo Readiness Skill | 通过，直接调用 `/api/run` 且 `use_demo_readiness_skill=true` 返回 `Demo Readiness Execute` trace 和 pass/warn/fail readiness report |
| Document Write Skill | 通过，直接调用 `/api/run` 验证 TXT write、MD append、XLSX write/append/update_cell；测试文件写入 `docs/outputs/` 后已清理 |
| File Export Skill / Save File Output | 通过，直接调用 `/api/run` 验证 `xlsx/csv/docx/txt/pdf` 五种导出，返回 `output_files`、`File Export Execute` trace 和 `/outputs/...` 下载 URL；测试文件已清理 |
| Save File 最终文件名文案 | 通过静态检查，Save File Output 模块标签改为 `最终文件名（保存到 docs/outputs）`，说明其优先级高于 File Export Skill/LLM 文本里的文件名 |
| Chart Skill 依赖 | 通过，已安装并验证 `matplotlib 3.11.0`，`requirements.txt` 增加 `numpy` 与 `matplotlib` |
| Chart Skill API | 通过，直接调用 `/api/run` 验证 `provider=chart-skill`，Bar 和 Histogram 两种图均返回 `output_files` 与 `/outputs/charts/...png` 下载 URL；保留测试图 `docs/outputs/charts/codex-chart-smoke.png` 供视觉检查 |
| Chart Skill 视觉检查 | 通过，`codex-chart-smoke.png` 非空，标题、数值标签、坐标轴、网格和多色柱状图正常显示 |
| Chart Skill 前端入口 | 通过，项目内 Playwright Browser Skill 打开 `http://127.0.0.1:8066/`，确认 `[data-add-module='chart-skill']`、`[data-add-module='file-output']`、`#canvas`、`.module-library`、`#runButton` 均可见，console/page errors 为 0 |
| MySQL -> 图片输出图表链路 | 通过，复现 `把transactions 画成图表`，在只连接 MySQL Skill + 图片输出的情况下自动执行 `MySQL Skill Execute -> Chart Execute -> Image Output`，返回 `/outputs/charts/transactions-chart-bar.png`；字段选择优先使用 `amount/value/total/balance` 等业务数值列，并避免把 `account_id` 误识别为 count 指标 |
| 图片输出放大与保存路径 | 通过，图片输出模块现在显示缩略图卡片、短保存路径、放大查看、复制路径和打开图片；完整本地路径放在 tooltip/复制中，避免 Windows 长路径撑乱布局；真实 Playwright 验证缩略图点击可打开 `#imageLightbox` 且保存路径显示正确 |
| Playwright Browser Skill | 通过，直接调用 `/api/run` 验证 `provider=playwright-browser`，打开 `data:text/html` 测试页与临时本地 UI `http://127.0.0.1:8067`，返回标题、可见文本、按钮/输入统计、selector 检查和 `Playwright Browser Execute` trace；本地 UI 检查确认 `#canvas`、`.module-library`、`#runButton`、`[data-add-module='playwright-skill']` 可见；截图模式返回 `/outputs/playwright/...png`，测试截图已清理 |
| Playwright Skill 直返修复 | 通过，修复 Runtime 同时连接 LLM 与 Playwright Skill 时 provider 被 LLM 覆盖的问题；现在 Playwright Skill 会优先直接执行并返回浏览器结果，后端也不再因 provider 非 `playwright-browser` 跳过执行；用 `data:text/html` 和 B 站热搜页验证返回 `provider=playwright-browser`、页面标题和可见正文 |
| 顶部 Skill 分类与过滤 | 通过，顶部 Skill 模块库改为分类组展示，支持搜索框和分类 chip/select 过滤；分类包括 Automation、Data、Web、Media、Dev、Output、Ops；Playwright 验证 `mysql` 搜索只显示 MySQL，切换 Output 只显示 Doc/File/Chart |
| Playwright Skill Smoke Script | 通过，临时服务 `http://127.0.0.1:8067` 下运行 `python scripts\playwright_skill_smoke.py http://127.0.0.1:8067` 返回 `PASS Playwright skill smoke` |
| 顶部 Skill 分类过滤 | 通过，顶部 Skill 模块库新增搜索框、类别下拉和类别 chip；Skill 按 Automation/Data/Web/Media/Dev/Output/Ops 标记并显示类别；Playwright 验证 All=13、Web=4、搜索 `play` 仅显示 Playwright、Output 显示 Doc Write/File Export/Chart |
| index.html 中文乱码 | 通过，`rg` 检查旧乱码特征无命中，`static/index.html` 资源版本为 `20260610-2` |
| 新增组件定位 | 通过静态检查，`placeModuleAwayFromRuntime` 已改为基于当前可见画布中心和网格避让定位，并在新增后调用 `focusNode` |
| GitHub Code Skill 文件下载 | 通过，输入 `https://github.com/octocat/Hello-World/blob/master/README` 并设置 `use_github_skill=true` 返回 `provider=github-code`、`action=download_file`，文件保存到 `docs/github/octocat-Hello-World-master-README` |
| GitHub Code Skill 仓库下载 | 通过，输入 `https://github.com/octocat/Hello-World` 并设置 `use_github_skill=true` 返回 `provider=github-code`、`action=download_repo_zip`，zip 保存到 `docs/github/octocat-Hello-World-master-20260605220526.zip` |
| RSS Skill | 通过，输入 `读取 RSS https://hnrss.org/frontpage` 并设置 `use_rss_skill=true` 返回 `provider=rss`、`model=rss-feed`，输出包含 Hacker News feed 标题与多条真实条目 |
| Video Subtitle Skill 环境 | 通过，已安装 `yt-dlp 2026.03.17`，`python -m yt_dlp --version` 可用 |
| Video Subtitle Skill YouTube | 通过，输入 `https://www.youtube.com/watch?v=dQw4w9WgXcQ` 并设置 `use_video_skill=true` 返回 `provider=video-subtitle`、`model=yt-dlp`，输出包含视频标题、作者、时长、描述和英文 vtt 字幕摘录 |
| Video Subtitle Skill Bilibili | 通过，输入 `https://www.bilibili.com/video/BV1xx411c7mD/` 并设置 `use_video_skill=true` 返回 `provider=video-subtitle`、`model=yt-dlp`，输出包含 Bilibili 视频标题、作者、时长和描述；该测试视频未提供字幕，字幕摘录为空但元信息读取成功 |
| Video Subtitle Skill live chat 过滤 | 通过，输入 `https://www.youtube.com/watch?v=mx9Npfwf8xQ` 返回视频元信息，并显示 `Available subtitles=['live_chat']; auto=[]`；不会再把 YouTube HTML/JS 页面当字幕输出 |
| Web Scraper Skill 基础抓取 | 通过，输入 `抓取这个网页结构 https://example.com/` 并设置 `use_web_scraper_skill=true` 返回 `provider=web-scraper`、`model=local-http-extractor`，输出标题、正文摘录和 Top links |
| Web Scraper Skill 结构化页面 | 通过，输入 `结构化抓取 https://www.python.org/` 返回 `Welcome to Python.org`、130 个 links、1 个 image、1 个 JSON-LD block，并输出 headings、正文摘录、Top links、Top images、Structured data |
| File & Document QA Office 抽取 | 通过，临时 DOCX/PPTX/XLSX 测试文件分别返回 `docx-xml`、`pptx-xml`、`xlsx-xml` extractor，并生成 `K1/K2/K3` citation chunks；测试文件已清理 |
| API 设置定时任务 | 通过，API 设置面板新增定时任务配置：任务名、已保存 workflow、每 N 分钟/每天/一次性运行、输入信息、输出保存文件名；任务保存在浏览器 localStorage，页面打开时每 15 秒检查并自动触发保存 workflow；Playwright 验证可保存任务并写入 `uiagent-v6-scheduled-tasks-v1` |

`server.out.log` 中还保留了之前的成功记录：页面加载、配置读取、Google 设置保存，以及多次 `POST /api/run` 返回 200。

## 当前风险与注意点

- 当前 UIAgentV6 在父级 git 仓库中还是未跟踪目录，`git status` 显示为 `?? UIAgentV6/`。如果确认要纳入主仓库，需要后续单独 `git add UIAgentV6` 并提交。
- 本轮没有重新发起真实 LLM 生成请求，避免消耗 Google/OpenAI-compatible 流量；但日志中已有历史 `/api/run` 200 记录。
- 主题系统已具备 light / dark / follow system 三档；后续新增模块时需要继续使用 CSS 变量，避免写死浅色背景。
- `README.md` 示例仍以 `gemini-2.0-flash` 为 Google 默认模型，但当前本地实际默认模型是 `gemma-4-31b-it`。
- `HEAD /` 会返回 405，因为服务只定义了 `GET /`；这不影响浏览器正常打开页面。
- 当前 V6 是最小闭环，还没有迁回 V5 的完整数据库、知识库、执行历史、工作流管理、用户可视化配置中心等能力。

## 建议下一步

1. 把 UIAgentV6 纳入 git 管理，确认不提交 `config/llm.local.json`、日志和缓存。
2. 增加真实 LLM 调用的手动测试按钮或测试模式，避免误消耗额度。
3. 按 `docs/SKILLS_BACKLOG.md` 新增的 GitHub Skill Sources To Import 计划推进剩余 skills：Document Intelligence、PRD/Issue/Review Workflow、Superpowers Process、Skill Importer；Apify/Web Scraper 的基础本地 extractor 已完成，下一步可补 Apify Actor/API 模式。
4. 把 V5 已完成的配置中心能力迁移到 V6：provider、model、API key、base URL、temperature、timeout。
5. 迁移知识库与文件索引配置，但保持 V6 的最小画布架构不变。
6. 迁移 execution history，并按 chat / workflow 分类。
7. 增加工作流保存、加载、导入、导出能力。

## 当前判断

UIAgentV6 的最小可运行模型已经成立。现在可以把它作为稳定基线，后续围绕“配置中心、知识库、执行历史、工作流持久化、主题系统”逐项补齐。
