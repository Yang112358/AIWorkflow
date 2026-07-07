# UIAgent V6 Minimal

V6 is the stripped-down baseline for rebuilding UIAgent from a working core.

It intentionally keeps only the minimal visible modules:

1. Text Input
2. Image Input
3. File Input
4. Knowledge Base
5. LLM Input
6. Google LLM API
7. Agent Runtime
8. Voice Runtime
9. Text Output
10. Image Output
11. Slack Output
12. Save File Output

The canvas is user-scheduled. Modules can be dragged freely, and connections are created by clicking one module port and then one Agent Runtime port.

Top module categories:

- Input: Chat Input, image input, file input, folder knowledge base.
- Model: local Ollama/OpenAI-compatible LLM, Google Gemini API, Agent Runtime, and Voice Runtime.
- Skill: Auto Skill Detect, MySQL, Web Search, Web Scraper, Playwright Browser, GitHub, RSS, Video, History, Demo Ready, Document Write, File Export, and Chart.
- Output: text output, image output, voice output, and Slack output.

The Skill panel supports search plus category filters for scheduling, data, web, media, code, output, and readiness skills.

Default canvas:

- `Chat Input -> Agent Runtime`
- `LLM Input -> Agent Runtime`
- `Text Output -> Agent Runtime`

Only these three modules plus one Runtime are placed on the canvas by default. Other modules are added from the top category bar when needed.

Connection rule:

- Every non-runtime module has one edge port on its frame.
- Each regular Agent Runtime has dedicated ports for chat, image input, file, knowledge, LLM, skills, text output, image output, Slack, and file output. Legacy voice input/output ports remain load-compatible for older saved workflows but are no longer exposed as new component buttons.
- Voice Runtime is a separate runtime for voice-output workflows. It accepts transcript/text plus an LLM, then produces a narration script/audio handoff through TTSProvider. Voice input/output provider work is outside the editor process.
- A module can only connect to the matching Runtime port. Direct module-to-module links are rejected.
- Every canvas module has a delete control. Deleting a module also removes its connections.
- Text Output has a second right-side port. Connect that port to another Runtime's chat/input port to pass one Runtime's text result into the next Runtime.
- PDF files are sent to the backend and parsed with `pypdf` when available.
- A folder can be configured as a knowledge base. When the Knowledge Base module is connected to a Runtime, the backend scans supported files and injects the most relevant snippets into the LLM prompt.
- File & Document QA supports text-like files, PDF, DOCX, PPTX, and XLSX extraction. Knowledge retrieval is chunked and returns citation markers such as `[K1]`, with citation previews shown under connected text output modules.
- Slack Output can send any Runtime result, including direct Skill results, through an Incoming Webhook or bot token plus channel. Settings include a Test Slack button, and runtime trace records method/channel/ts without exposing secrets.
- Auto Skill Detect can inspect the current Runtime input and decide whether a connected skill should be used.
- Auto Skill Detect includes a `Force connected skill` option. When enabled, connected skills are executed directly before the general LLM path; for MySQL this defaults to a safe `SHOW TABLES` style read when no SQL Batch is provided.
- MySQL Skill can execute SQL batches using the saved API Settings connection. It allows `SELECT`, `SHOW`, `DESCRIBE`, `EXPLAIN`, and `WITH` by default; when `Allow write SQL` is checked on the MySQL Skill module it also allows `INSERT`, `UPDATE`, `DELETE`, and `REPLACE`. Destructive schema/admin SQL such as `DROP`, `ALTER`, and `TRUNCATE` remains blocked.
- MySQL Skill routes MySQL table-list questions such as `告诉我mysql里的图表` into direct execution and returns real table names instead of asking the user to run `SHOW TABLES`.
- SQL Schema Explorer basics are now part of MySQL Skill: list databases, list tables, full schema overview, table columns, row previews, and explicit foreign key relationships from `information_schema`.
- Verified MySQL Skill basics: insert execution path returns affected rows, select reads real tables, and select joins run through the same SQL Batch path.
- A real MySQL test database named `uiagent_skill_test` is available for skill testing with `customers`, `accounts`, `transactions`, and `support_tickets` tables. Use fully qualified table names such as `uiagent_skill_test.accounts` unless API Settings is switched to that database.
- Web Search Skill can run direct web research without the general LLM path. It supports direct URL fetch, DuckDuckGo/local HTML search, and configurable Auto/Google/Bing/DuckDuckGo providers from Settings.
- Web Search results return source markers such as `[S1]`, and connected text output modules show source citation cards with title, URL, provider, and preview text.
- Playwright Browser Skill runs a real Chromium browser through Python Playwright. It can open a target URL, run UI checks, extract visible page text, count controls, collect console/page errors, verify CSS selectors, and save screenshots under `docs/outputs/playwright/`.
- Demo Readiness Skill runs without an LLM and returns pass/warn/fail checks for demo-critical dependencies: Local LLM, Google LLM, Web Research provider, Knowledge Base, MySQL, History, Slack, static assets, user-data boundary, and Document Write.
- Document Write Skill writes only under `docs/`. It supports `.txt` and `.md` write/overwrite/append plus simple `.xlsx` create, append rows, and update-cell operations.
- File Export Skill chooses the export format for the final Runtime text result: Excel `.xlsx`, CSV `.csv`, Word `.docx`, TXT `.txt`, or PDF `.pdf`. Save File Output is the final file-name owner under `docs/outputs/`; if a skill text says one filename but Save File Output says another, Save File Output wins. Leaving it blank lets the backend auto-generate a name. Saved file links appear in the Save File Output card.
- Chart Skill runs locally with Python `matplotlib` and saves polished PNG charts under `docs/outputs/charts/`. It accepts numeric lists or CSV-like text/file input and supports Auto, Bar, Line, Scatter, Histogram, and Pie chart modes. When Save File Output is connected, its filename field becomes the final PNG filename.
- History Skill records connected runtime runs into `docs/history/runtime_records.jsonl` plus detailed snapshots under `docs/history/runs/`. When enabled, it also recalls relevant prior runs and injects them into the current LLM context.
- History is workflow-scoped: each runtime request sends the current `workflow_id`, history recall only uses records from that workflow, and the sidebar History manager can refresh/delete records for the current workflow without touching other workflows.
- User data now lives under `docs/`: `docs/history` for runtime records, `docs/knowledge` for user knowledge files, `docs/uploads` for workflow file uploads, and `docs/outputs` for exported deliverables. Config remains under `config/`, and app code remains in the UIAgent V6 app files.
- Saved workflows are also synced to `docs/workflows/` through `POST /api/workflows`. This directory is treated as user data and is ignored by git except for `.gitkeep`.
- Uploading a knowledge file through Settings stores it in `docs/knowledge` and updates the saved Knowledge Base path to that folder.
- Browser STT/TTS components are no longer the primary creation path. New voice-output workflows use Voice Runtime plus provider APIs: STTProvider for transcript sources later, and TTSProvider for generated audio.
- A saved workflow can be opened as a standalone Doubao-style Voice Agent at `/agents/{workflow_id}/voice`. The page loads the saved workflow, accepts push-to-talk browser speech recognition or typed input, runs the workflow Runtime chain through `/api/run`, and reads the answer back with browser speech synthesis.
- Saved workflow rows in the left sidebar include a `语音` action. It syncs the current saved workflow to the backend before opening the Voice Agent page, so the generated agent can run outside the editor canvas.
- Voice Output can now be created as its own workflow type. Use the left sidebar `New Voice Runtime workflow` action to create a provider-oriented workflow with `Transcript/Text -> Voice LLM -> Voice Runtime -> Narration Output` and open `/voice-output/{workflow_id}/studio`.
- Voice Runtime Studio calls `/api/voice-output/perform` to let the configured LLM rewrite a transcript or text input into a performance-ready narration script. It can read/save TTSProvider config through `/api/voice/tts/config`, including voice id, CosyVoice mode, emotion, style, language, speed, pitch, volume, reference audio URL, prompt text, and instruction, then call `/api/voice-output/synthesize` for generated audio.
- The canvas is dynamic: it grows when modules are dragged outward and shrinks unused empty area after modules move back.
- New modules are placed near the current visible canvas area and focused after creation, instead of being added far down the canvas.
- Canvas controls include one-click centering on the selected Runtime plus zoom out, reset, and zoom in.
- Theme controls support Follow system, Light, and Dark modes. The selected theme is saved in the browser, and canvas inputs/outputs, sidebars, settings, and the run bar use theme-aware colors.

The browser never receives provider secrets. The FastAPI server reads the local config and calls either an OpenAI-compatible chat completions endpoint or Google Gemini `generateContent`.

## Run

```powershell
cd C:\Users\cyrus\Desktop\AIWorkflow\UIAgentV6
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 127.0.0.1 --port 8066 --reload
```

Open:

```text
http://127.0.0.1:8066
```

Run the lightweight smoke test while the server is running:

```powershell
python scripts\smoke_test.py
```

To test another host/port:

```powershell
python scripts\smoke_test.py http://127.0.0.1:8066
```

Run the real-browser Playwright Skill smoke test while the server is running:

```powershell
python scripts\playwright_skill_smoke.py http://127.0.0.1:8066
```

Run the sequential system smoke suite while the server is running:

```powershell
python scripts\system_smoke.py --base-url http://127.0.0.1:8066
```

This is the preferred one-command repair/regression check because it runs core HTTP smoke, API regressions, Playwright Browser Skill smoke, and browser layout/theme checks sequentially.

Playwright Browser Skill uses Python Playwright. If browser execution reports a missing Chromium binary, run:

```powershell
python -m playwright install chromium
```

## Config

Private config lives in:

```text
config/llm.local.json
```

It is ignored by git. Use `config/llm.example.json` as the safe template.

The local model dropdown is for Ollama/OpenAI-compatible local models. The saved default on this workstation is currently `qwen3:8b`. Once a local model list is saved, the edited list becomes the source of truth. If the saved default model is removed from that list, the server switches the default to the first remaining model instead of re-adding the removed one.

Google Gemini support is configured with:

```json
{
  "google_api_key": "",
  "google_default_model": "gemma-4-31b-it",
  "google_model_options": ["gemini-2.0-flash", "gemini-1.5-flash", "gemma-4-31b-it"]
}
```

You can also set `UIAGENTV6_GOOGLE_API_KEY` and `UIAGENTV6_GOOGLE_MODEL`.

Use the left settings dialog to save local interface type, local API URL, editable local model list, local default model, local token, Google API key, Google default model, Web Research provider/API keys, knowledge base folder, MySQL connection fields, and Slack connection fields into `config/llm.local.json`. Local interface options include Ollama local, OpenAI-compatible custom, and MyAISat. Canvas modules only select models and routing; they do not store or send API keys directly.

Web Research provider settings use these config fields:

```json
{
  "web_search_provider": "auto",
  "web_search_google_api_key": "",
  "web_search_google_cx": "",
  "web_search_bing_api_key": ""
}
```

You can also set `UIAGENTV6_WEB_SEARCH_PROVIDER`, `UIAGENTV6_GOOGLE_SEARCH_API_KEY`, `UIAGENTV6_GOOGLE_SEARCH_CX`, and `UIAGENTV6_BING_SEARCH_API_KEY`.

The Google model dropdown includes `gemma-4-31b-it` for Gemma 4 31B API access.

Current detected local Ollama models on this workstation:

- `qwen3:8b` (current saved default)
- `gemma4:12b`
- `qwen3.6:27b`
- `qwen3.6:35b-a3b`

`model_options` is only the fallback list for machines where `ollama list` is unavailable.


## Current Handoff Snapshot

As of the 2026-07-04 repair follow-up, `/api/config` reports `provider=openai_compatible`, `local_interface=ollama`, `default_model=qwen3:8b`, MySQL configured for `127.0.0.1:3306/uiagent_skill_test`, Knowledge Base configured under `docs/knowledge`, and Slack not configured.

The parent repository still reports `UIAgentV6/` as untracked. Treat that as an explicit handoff decision before GitHub sync: either add V6 to the parent repository intentionally or split it into a separate repository.
