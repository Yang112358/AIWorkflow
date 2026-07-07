# UIAgent V6 Skills Backlog

Updated: 2026-07-06

This backlog is based on the V5/V6 project plan, commercial plan, and the current UIAgent V6 minimal runtime. It separates already-started skills from the next skills that should be added to make UIAgent useful as a no-code AI employee/workflow platform.

## Current Baseline

| Skill | Current Status | Notes |
| --- | --- | --- |
| Local / Cloud LLM | Basic available | Local OpenAI-compatible/Ollama style endpoint, Google model settings, model dropdowns. |
| Knowledge Base | Basic available | Local folder retrieval, `docs/knowledge` upload path, runtime context injection. |
| File & Document QA Skill | Basic available | TXT/MD/CSV/HTML/PDF/DOCX/PPTX/XLSX extraction, chunked knowledge retrieval, citation markers, and text-output citation preview UI. |
| MySQL Skill | Basic available | Configurable host/port/database/user/password, SQL batch, SELECT/JOIN/INSERT/UPDATE/DELETE/REPLACE with write toggle, workflow output. |
| SQL Schema Explorer Skill | Basic available | MySQL-backed schema explorer routes now support list databases, list tables, all-table schema overview, table columns, row previews, and explicit foreign key relationship discovery without hand-written SQL. |
| Web Research Skill | Basic available | Web Search module supports direct URL fetch, DuckDuckGo/local HTML search, configurable Auto/Google/Bing/DuckDuckGo provider settings, and source citation cards under text outputs. |
| GitHub Code Skill | Basic available | Runtime-only module that downloads GitHub repository zip archives or individual blob/raw files into `docs/github/`, returns saved paths and source previews, and uses direct GitHub API execution without a general LLM path. |
| RSS Skill | Basic available | Runtime-only RSS/Atom reader that fetches feed URLs, parses recent items with title/link/date/author/summary fields, and returns feed summaries through the Runtime output. |
| Video Subtitle Skill | Basic available | Runtime-only video metadata/subtitle reader using `yt-dlp`; supports YouTube/Bilibili style URLs, extracts title/author/duration/description and available subtitles, and filters live-chat/HTML noise. |
| Playwright Browser Skill | Basic available | Runtime-only module that uses Python Playwright/Chromium for real UI checks, visible-text extraction, selector checks, console/page error collection, and screenshots under `docs/outputs/playwright/`. |
| Demo Readiness Skill | Basic available | Runtime-only health checker for Local LLM, Google LLM, Web Research provider, Knowledge Base, MySQL, History, Slack, user-data boundary, static assets, and Document Write readiness. |
| Document Write Skill | Basic available | Writes under `docs/` only. Supports TXT/MD write/overwrite/append and simple XLSX create/append/update-cell through a lightweight Office XML writer. |
| File Export Skill / Save File Output | Basic available | File Export chooses XLSX/CSV/DOCX/TXT/PDF format, Save File Output owns the final file name under `docs/outputs/`, and saved download cards appear in the Save File output module. |
| Chart Skill | Basic available | Python matplotlib runtime module. Reads numeric/CSV-like text or file input, supports Auto/Bar/Line/Scatter/Histogram/Pie, saves PNG under `docs/outputs/charts/`, and uses Save File Output as the final PNG filename. |
| Web Scraper Skill | Basic available | First Apify-inspired import. Runtime-only module that extracts title, meta, headings, text excerpts, links, images, and JSON-LD from URL pages through local HTTP extraction. |
| History Skill | Basic available | Workflow-scoped history, right sidebar, delete individual records, relevant-history recall. |
| Slack Output | Basic available | Settings support Incoming Webhook or bot token + channel, Test Slack endpoint, Runtime Slack Output trace/status, and all direct skill paths can send their final output to Slack without exposing secrets. |
| Published Voice Agent Runtime | Basic available | Saved workflows can sync to `docs/workflows/` and open as standalone Voice Agent pages at `/agents/{workflow_id}/voice` with browser speech recognition, typed fallback input, Runtime-chain execution, speech synthesis output, stop controls, barge-in, and optional continuous conversation mode. |
| Voice Runtime Studio | Basic available | Dedicated voice workflow type. `新建语音 Runtime workflow` creates a reusable provider-oriented voice workflow with Transcript/Text, Voice LLM, Voice Runtime, and Narration Output modules, opens `/voice-output/{workflow_id}/studio`, saves persona plus TTSProvider settings, uses `/api/voice-output/perform` for LLM narration-script rewriting, reads/saves provider config through `/api/voice/tts/config`, and calls `/api/voice-output/synthesize` for generated audio. |
| CosyVoice TTSProvider | Basic available | New standalone FastAPI provider under `C:\Users\cyrus\Desktop\AIWorkflow\TTSProvider`. Default mock mode generates WAV files for pipeline tests; `GET/PUT/POST /api/tts/config` persists voice id, mode, language, emotion, style, speed, pitch, volume, output format, prompt text, reference audio URL, instruction, and sample rate; `TTS_BACKEND=cosyvoice` plus `COSYVOICE_UPSTREAM_URL` proxies to common CosyVoice FastAPI endpoints. |

## P0 Skills To Add Next

These are the most important skills to turn V6 from a minimal runtime into a usable AI workflow builder.

| Priority | Skill | Why It Matters | Minimal Scope |
| --- | --- | --- | --- |
| P0 | File & Document QA Skill | Core for support, research, and enterprise knowledge workflows. | Basic implementation is done: upload/read TXT, MD, CSV, HTML, PDF, DOCX, PPTX, XLSX; chunk into retrieval units; return citations and show citation previews. Remaining: richer document preview UI, citation click-to-source, DOC binary `.doc` support. |
| P0 | SQL Schema Explorer Skill | MySQL execution works, but users need schema discovery without writing SQL. | Basic discovery is implemented. Remaining: relationship inference beyond explicit foreign keys, visual schema cards, and safe SQL generation UI. |
| P0 | Web Research Skill | Required by research/sales/support demos and commercial Skill Pack plan. | Basic implementation is done: URL fetch, DuckDuckGo/local search, Auto/Google/Bing provider config, source URL list, clickable source citation cards, and write-only API key handling. Remaining: provider health checks, optional result cache, and richer search filters. |
| P0 | Email Draft / Send Skill | Needed for customer support and sales follow-up employees. | Draft email from runtime context, configurable provider, default hold-for-approval, optional SendGrid/Gmail/Outlook later. |
| P0 | Human Approval / Handoff Skill | Needed for safe actions and support escalation. | Create approval checkpoint, show approve/reject UI, optional webhook/Slack handoff, record approval in history. |
| P0 | Report Generate Skill | Turns answers into deliverables. | Generate Markdown/HTML report first; later PDF/PPTX export; include citations, SQL evidence, history summary. |
| P0 | Demo Readiness Skill | Repeatedly mentioned as sales-demo need. | Basic implementation is done: one-click pass/warn/fail report for model, knowledge, MySQL, Web Research, Slack, history, static assets, user-data boundary, and document-write readiness. Remaining: richer visual cards and one-click fix suggestions. |
| P0 | Document Write Skill | Needed so AI employees can produce and update concrete deliverables, not just answer in chat. | Basic implementation is done: create/save/append TXT and MD, create/append/update simple XLSX, write only under `docs/`. Remaining: richer Excel formatting, multi-sheet UI, DOCX/PPTX write/export. |
| P0 | File Export Skill / Save File Output | Needed for agent deliverables and workflow handoff. | Basic implementation is done: export Runtime text as XLSX/CSV/DOCX/TXT/PDF under `docs/outputs/`, expose only `/outputs`, use Save File Output as the final file-name field, and display download cards there. Remaining: richer PDF layout, styled DOCX, multi-sheet Excel export. |

## P1 Skills

These expand the first official AI employee templates: customer support, sales follow-up, research, and ops/reporting.

| Priority | Skill | Why It Matters | Minimal Scope |
| --- | --- | --- | --- |
| P1 | Spreadsheet Analyze Skill | Required by ops/report employee and business analytics workflows. | Upload CSV/XLSX, summarize columns, run simple aggregations, create table output; Chart Skill now covers first PNG chart generation, later connect spreadsheet profiling directly to charts. |
| P1 | CRM Update Skill | Sales/support workflows need to write back outcomes. | Start with generic webhook/HTTP profile; later HubSpot/Salesforce adapters. |
| P1 | HTTP API Skill | General connector foundation for third-party systems. | Configurable method/url/headers/body, secret-safe config, JSON response mapping, history card. |
| P1 | Scheduled Trigger Skill | Needed for automations rather than manual runs only. | Daily/weekly/local interval schedule metadata; later worker/cron execution. |
| P1 | Webhook Trigger Skill | Lets external systems start workflows. | Generate webhook endpoint per workflow, validate payload, store trigger event in history. |
| P1 | Memory Profile Skill | Different from raw history: long-term preferences and facts. | Extract durable facts from runs, let user approve/delete, inject scoped memory into runtime. |
| P1 | Transform / Set Field Skill | Necessary glue between components. | Map JSON/text fields, template strings, combine outputs from previous nodes. |
| P1 | IF / Switch Skill | Needed for no-code branching. | Conditional routing based on text, JSON fields, SQL rows, approval status. |
| P1 | Notification Skill | Lightweight result delivery. | Send runtime summary to Slack/webhook/email depending on configured channel. |

## P2 Skills

These are valuable, but should follow the core data, communication, and governance skills.

| Priority | Skill | Why It Matters | Minimal Scope |
| --- | --- | --- | --- |
| P2 | Browser Operation Skill / Playwright Browser Skill | Useful for UI testing and web apps that lack APIs, but higher safety risk for write actions. | Basic implementation is done: open URL, extract visible page text, count controls, check selectors, collect console/page errors, and save screenshots. Remaining: explicit approval flow for click/type, reusable browser session state, richer interaction script UI. |
| P2 | Image Understanding Skill | Extends support/research use cases. | Accept image input, pass to vision-capable LLM, store image metadata in history. |
| P2 | Voice Transcription Skill | Voice input exists in older UI and saved workflows can run as browser-based Voice Agents, but durable backend transcription is still needed for production voice records. | Current standalone Voice Agent shell and provider-first Voice Runtime Studio are implemented. Remaining: upload audio, transcribe with local/cloud provider, save transcript under `docs/uploads`, expose STTProvider settings, and attach transcript citations to History. |
| P2 | Neural TTS Provider Skill | Doubao-level output needs high-quality generated audio. | First provider boundary is implemented through standalone `TTSProvider` with CosyVoice proxy/mock modes, provider config API, and Voice Runtime Studio synthesis. Remaining: install/run real CosyVoice model service, local reference-audio upload management, generated audio library under `docs/outputs/voice/`, and richer provider-specific controls. |
| P2 | PDF / PPT Export Skill | Commercial reports need polished deliverables. | Convert report Markdown/HTML into PDF first; PPTX later. |
| P2 | Usage / Cost Ledger Skill | Needed for billing and commercial controls. | Track model calls, skill calls, external API calls, rough cost per workflow run. |
| P2 | Credential Vault Skill | Required before broad connector expansion. | Separate `config` metadata from secrets, write-only UI, readiness flags, no secret in history. |
| P2 | Skill Marketplace / Install Skill | Long-term product direction. | List official skill packs, enable/disable per workflow, show permissions and pricing metadata. |

## Recommended Build Order

1. File & Document QA Skill
2. SQL Schema Explorer Skill
3. Demo Readiness Skill
4. Web Research Skill
5. Document Write Skill
6. File Export Skill / Save File Output
7. Playwright Browser Skill
8. Email Draft / Send Skill
9. Human Approval / Handoff Skill
10. Report Generate Skill
11. Spreadsheet Analyze Skill
12. HTTP API Skill
13. Memory Profile Skill

## GitHub Skill Sources To Import

These are the five external skill sources selected from high-star Agent Skills repositories and mapped to UIAgent V6's canvas/runtime model. They should be imported selectively as real modules, not copied wholesale as loose prompts.

Playwright browser automation reference checked on GitHub:

- `microsoft/playwright-mcp`: useful reference for MCP-based browser automation through structured snapshots.
- `microsoft/playwright-cli` and `skills/playwright-cli/SKILL.md`: useful reference for CLI/SKILL style browser automation. The current V6 implementation follows the lighter local-skill direction first: Python Playwright executes directly inside the backend, returns compact UI check results, and saves screenshots under `docs/outputs/playwright/`. Future work can add multi-step click/type sessions or swap the executor to Playwright CLI/MCP if needed.

| Priority | Source Repo | Planned UIAgent Skill | Why We Want It | Minimal V6 Integration |
| --- | --- | --- | --- | --- |
| 1 | `apify/agent-skills` | Apify / Web Scraper Skill | Best fit for structured web extraction, social/source data, Google Maps style scraping, and lead/research workflows. | Basic local extraction is implemented. Next increment: add Apify API token config, actor selection, dataset output, and credentials-safe History cards. |
| 2 | `anthropics/skills` | Document Intelligence Skill | Strong reference for PDF/DOCX/PPTX/XLSX processing and artifact workflows; directly improves knowledge-base and enterprise document tasks. | Extend File & Document QA with document type detection, text extraction, chunk preview, citation output, and later report/export handoff. |
| 3 | `mattpocock/skills` | PRD / Issue / Review Workflow Skill | Useful for turning user intent into product requirements, implementation plans, issues, and review checklists. | Implement as saved workflow templates: Input Text -> Agent Runtime -> structured PRD/Issue/Review output, with optional History Skill context. |
| 4 | `obra/superpowers` | Superpowers Process Skill Pack | Good model for disciplined work loops: brainstorm, plan, execute, review, verify, debug. Fits UIAgent's workflow canvas better than a single tool. | Add workflow templates and process nodes for Plan/Execute/Review/Verify; each node remains a visible Runtime or saved-flow module with history. |
| 5 | `VoltAgent/awesome-agent-skills` | Skill Importer / Skill Market | Useful as a directory pattern for discovering and importing third-party `SKILL.md` repositories. | Build a GitHub URL importer that reads repo metadata and `SKILL.md`, creates a draft saved module, shows permissions/dependencies, and requires user confirmation before enabling. |

Recommended import order:

1. Apify / Web Scraper Skill: basic local extractor done; next add Apify Actor mode.
2. Document Intelligence Skill
3. PRD / Issue / Review Workflow Skill
4. Superpowers Process Skill Pack
5. Skill Importer / Skill Market

Design constraint: every imported skill must declare input media type, output media type, required credentials, whether it can run without LLM, and what it writes to History.

## Skill Pack Mapping

| Skill Pack | Included Skills |
| --- | --- |
| File & Knowledge Pack | File & Document QA, Knowledge Base, citations, document preview. |
| Data / SQL Pack | MySQL Skill, SQL Schema Explorer, Spreadsheet Analyze. |
| Web Research Pack | Web Research, Web Scraper, Playwright Browser Operation, source citation cards. |
| CRM / Email Pack | Email Draft / Send, CRM Update, Human Approval, Notification. |
| Report / PPT Pack | Report Generate, PDF/PPT Export, Spreadsheet charts later. |
| Voice Agent Pack | Published Voice Agent Runtime, Voice Runtime Studio, Voice Runtime, future backend STTProvider, CosyVoice TTSProvider, and future voice cloning provider adapters. |
| Governance Pack | History Skill, Memory Profile, Demo Readiness, Usage / Cost Ledger, Credential Vault. |

## Data Boundary Requirement

Future Docker layout should keep these separate:

| Data Type | Location |
| --- | --- |
| User files, knowledge uploads, runtime uploads, history records | `docs/` |
| Config metadata and local settings | `config/` |
| UIAgent app code and static files | app directory |

New skills should follow this boundary by default: user-created or user-uploaded files go under `docs/`, configuration goes under `config/`, and no secret should be written into history.
