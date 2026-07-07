const canvas = document.querySelector("#canvas");
const linkLayer = document.querySelector("#linkLayer");
const configStatus = document.querySelector("#configStatus");
const connectionHint = document.querySelector("#connectionHint");
const runButton = document.querySelector("#runButton");
const backStepButton = document.querySelector("#backStepButton");
const runAllButton = document.querySelector("#runAllButton");
const stopRunButton = document.querySelector("#stopRunButton");
const centerRuntimeButton = document.querySelector("#centerRuntimeButton");
const zoomOutButton = document.querySelector("#zoomOutButton");
const zoomResetButton = document.querySelector("#zoomResetButton");
const zoomInButton = document.querySelector("#zoomInButton");
const canvasTools = document.querySelector(".canvas-tools");
const settingsButton = document.querySelector("#settingsButton");
const workflowSidebar = document.querySelector("#workflowSidebar");
const sidebarToggleButton = document.querySelector("#sidebarToggleButton");
const historySidebar = document.querySelector("#historySidebar");
const historySidebarToggleButton = document.querySelector("#historySidebarToggleButton");
const newWorkflowButton = document.querySelector("#newWorkflowButton");
const newVoiceOutputWorkflowButton = document.querySelector("#newVoiceOutputWorkflowButton");
const saveWorkflowButton = document.querySelector("#saveWorkflowButton");
const workflowNameInput = document.querySelector("#workflowNameInput");
const savedWorkflowList = document.querySelector("#savedWorkflowList");
const moduleGroupList = document.querySelector("#moduleGroupList");
const skillFilterInput = document.querySelector("#skillFilterInput");
const skillCategorySelect = document.querySelector("#skillCategorySelect");
const skillFilterEmpty = document.querySelector("#skillFilterEmpty");
const historyWorkflowLabel = document.querySelector("#historyWorkflowLabel");
const historyList = document.querySelector("#historyList");
const refreshHistoryButton = document.querySelector("#refreshHistoryButton");
const settingsBackdrop = document.querySelector("#settingsBackdrop");
const closeSettingsButton = document.querySelector("#closeSettingsButton");
const saveSettingsButton = document.querySelector("#saveSettingsButton");
const localInterfaceSelect = document.querySelector("#localInterfaceSelect");
const localApiUrlInput = document.querySelector("#localApiUrlInput");
const localTokenInput = document.querySelector("#localTokenInput");
const localDefaultModelSelect = document.querySelector("#localDefaultModelSelect");
const localModelOptionsInput = document.querySelector("#localModelOptionsInput");
const localCustomModelInput = document.querySelector("#localCustomModelInput");
const googleApiKeyInput = document.querySelector("#googleApiKeyInput");
const googleDefaultModelSelect = document.querySelector("#googleDefaultModelSelect");
const webSearchProviderSelect = document.querySelector("#webSearchProviderSelect");
const webSearchGoogleKeyInput = document.querySelector("#webSearchGoogleKeyInput");
const webSearchGoogleCxInput = document.querySelector("#webSearchGoogleCxInput");
const webSearchBingKeyInput = document.querySelector("#webSearchBingKeyInput");
const knowledgePathInput = document.querySelector("#knowledgePathInput");
const knowledgeMaxFilesInput = document.querySelector("#knowledgeMaxFilesInput");
const knowledgeUploadInput = document.querySelector("#knowledgeUploadInput");
const uploadKnowledgeButton = document.querySelector("#uploadKnowledgeButton");
const knowledgeUploadStatus = document.querySelector("#knowledgeUploadStatus");
const slackWebhookInput = document.querySelector("#slackWebhookInput");
const slackBotTokenInput = document.querySelector("#slackBotTokenInput");
const slackChannelInput = document.querySelector("#slackChannelInput");
const testSlackButton = document.querySelector("#testSlackButton");
const slackStatus = document.querySelector("#slackStatus");
const mysqlHostInput = document.querySelector("#mysqlHostInput");
const mysqlPortInput = document.querySelector("#mysqlPortInput");
const mysqlDatabaseInput = document.querySelector("#mysqlDatabaseInput");
const mysqlUserInput = document.querySelector("#mysqlUserInput");
const mysqlPasswordInput = document.querySelector("#mysqlPasswordInput");
const testMysqlButton = document.querySelector("#testMysqlButton");
const mysqlStatus = document.querySelector("#mysqlStatus");
const ttsProviderSelect = document.querySelector("#ttsProviderSelect");
const ttsApiUrlInput = document.querySelector("#ttsApiUrlInput");
const ttsDefaultVoiceInput = document.querySelector("#ttsDefaultVoiceInput");
const ttsOutputFormatSelect = document.querySelector("#ttsOutputFormatSelect");
const testTtsButton = document.querySelector("#testTtsButton");
const ttsStatus = document.querySelector("#ttsStatus");
const scheduleNameInput = document.querySelector("#scheduleNameInput");
const scheduleWorkflowSelect = document.querySelector("#scheduleWorkflowSelect");
const scheduleModeSelect = document.querySelector("#scheduleModeSelect");
const scheduleIntervalInput = document.querySelector("#scheduleIntervalInput");
const scheduleDailyTimeInput = document.querySelector("#scheduleDailyTimeInput");
const scheduleOnceAtInput = document.querySelector("#scheduleOnceAtInput");
const scheduleInputText = document.querySelector("#scheduleInputText");
const scheduleOutputPathInput = document.querySelector("#scheduleOutputPathInput");
const saveScheduleTaskButton = document.querySelector("#saveScheduleTaskButton");
const scheduleStatus = document.querySelector("#scheduleStatus");
const scheduleTaskList = document.querySelector("#scheduleTaskList");
const settingsStatus = document.querySelector("#settingsStatus");

const stateKey = "uiagent-v6-canvas-v10";
const workflowsKey = "uiagent-v6-workflows-v1";
const moduleGroupPinsKey = "uiagent-v6-module-group-pins-v1";
const currentWorkflowKey = "uiagent-v6-current-workflow-v1";
const scheduledTasksKey = "uiagent-v6-scheduled-tasks-v1";
const sidebarStateKey = "uiagent-v6-sidebar-collapsed";
const historySidebarStateKey = "uiagent-v6-history-sidebar-collapsed";
const themeStateKey = "uiagent-v6-theme";
const canvasPadding = 260;
const defaultCanvasMarkup = canvas.innerHTML;
const defaultLinks = [
  { runtimeId: "runtime-1", runtimePort: "runtime-1:chat", moduleId: "chat-input", modulePort: "chat-input" },
  { runtimeId: "runtime-1", runtimePort: "runtime-1:llm", moduleId: "llm-input", modulePort: "llm-input" },
  { runtimeId: "runtime-1", runtimePort: "runtime-1:output", moduleId: "text-output", modulePort: "text-output" },
];

let localModelOptions = ["qwen3.6:8b", "qwen3:8b"];
let localDefaultModel = "qwen3.6:8b";
let localInterface = "openai_compatible";
let localApiUrl = "";
let localTokenConfigured = false;
let localAuthRequired = true;
let googleModelOptions = ["gemini-2.0-flash", "gemini-1.5-flash", "gemma-4-31b-it"];
let googleDefaultModel = "gemini-2.0-flash";
let webSearchProvider = "duckduckgo";
let webSearchGoogleConfigured = false;
let webSearchGoogleCxConfigured = false;
let webSearchBingConfigured = false;
let knowledgeBasePath = "";
let docsRoot = "";
let defaultKnowledgePath = "";
let knowledgeMaxFiles = 6;
let slackChannel = "";
let slackConfigured = false;
let slackWebhookConfigured = false;
let slackTokenConfigured = false;
let slackMissingFields = [];
let mysqlHost = "";
let mysqlPort = 3306;
let mysqlDatabase = "";
let mysqlUser = "";
let mysqlConfigured = false;
let mysqlMissingFields = [];
let ttsProvider = "cosyvoice";
let ttsApiUrl = "http://127.0.0.1:9880";
let ttsDefaultVoice = "default";
let ttsOutputFormat = "wav";
let ttsConfigured = false;
let selectedImage = null;
let selectedFile = null;
let selectedAudio = null;
let pendingPort = null;
let selectedRuntimeId = "runtime-1";
let links = [...defaultLinks];
let speechRecognition = null;
let speechListening = false;
let canvasZoom = 1;
let executionPlan = [];
let executionCursor = 0;
let executionSignature = "";
let executionHistory = [];
let executionRunning = false;
let activeRunController = null;
let activeRunClientId = "";
let executionStopRequested = false;
let settingsPointerStartedOnBackdrop = false;
let currentWorkflowId = "";
let currentWorkflowName = "未保存流程";
let scheduleTimer = null;
const runningScheduleTasks = new Set();

function createClientRunId(scope = "run") {
  const safeScope = String(scope || "run").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || "run";
  return `${safeScope}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`.slice(0, 120);
}

async function loadConfig() {
  try {
    const response = await fetch("/api/config");
    const config = await response.json();
    localModelOptions = config.model_options?.length ? config.model_options : ["qwen3.6:8b", "qwen3:8b"];
    localDefaultModel = config.default_model || "qwen3.6:8b";
    if (!localModelOptions.includes(localDefaultModel)) localModelOptions.unshift(localDefaultModel);
    localInterface = config.local_interface || guessLocalInterface(config.api_url || "");
    localApiUrl = config.api_url || "";
    localTokenConfigured = Boolean(config.token_configured);
    localAuthRequired = config.local_auth_required !== false;
    googleModelOptions = config.google_model_options?.length ? config.google_model_options : googleModelOptions;
    googleDefaultModel = config.google_default_model || googleModelOptions[0];
    webSearchProvider = config.web_search_provider || "duckduckgo";
    webSearchGoogleConfigured = Boolean(config.web_search_google_configured);
    webSearchGoogleCxConfigured = Boolean(config.web_search_google_cx_configured);
    webSearchBingConfigured = Boolean(config.web_search_bing_configured);
    knowledgeBasePath = config.knowledge_base_path || "";
    docsRoot = config.docs_root || "";
    defaultKnowledgePath = config.default_knowledge_path || "";
    knowledgeMaxFiles = config.knowledge_max_files || 6;
    slackChannel = config.slack_channel || "";
    slackConfigured = Boolean(config.slack_configured);
    slackWebhookConfigured = Boolean(config.slack_webhook_configured);
    slackTokenConfigured = Boolean(config.slack_token_configured);
    slackMissingFields = config.slack_missing_fields || [];
    mysqlHost = config.mysql_host || "";
    mysqlPort = config.mysql_port || 3306;
    mysqlDatabase = config.mysql_database || "";
    mysqlUser = config.mysql_user || "";
    mysqlConfigured = Boolean(config.mysql_configured);
    mysqlMissingFields = config.mysql_missing_fields || [];
    ttsProvider = config.tts_provider || "cosyvoice";
    ttsApiUrl = config.tts_api_url || "http://127.0.0.1:9880";
    ttsDefaultVoice = config.tts_default_voice || "default";
    ttsOutputFormat = config.tts_output_format || "wav";
    ttsConfigured = Boolean(config.tts_configured);
    fillModelSelects();

    const localReady = config.api_url_configured && (!config.local_auth_required || config.token_configured);
    const googleReady = config.google_configured;
    if (localReady || googleReady) {
      configStatus.textContent = googleReady ? "LLM 已配置 · Google 可用" : "LLM 已配置 · 本地接口";
      configStatus.className = "config-pill ready";
    } else {
      configStatus.textContent = "配置缺失";
      configStatus.className = "config-pill error";
    }
  } catch {
    configStatus.textContent = "服务未连接";
    configStatus.className = "config-pill error";
  }
}

function fillModelSelects() {
  for (const select of canvas.querySelectorAll(".model-select")) {
    const provider = select.dataset.provider || "openai_compatible";
    const options = provider === "google" ? googleModelOptions : localModelOptions;
    const defaultModel = provider === "google" ? googleDefaultModel : localDefaultModel;
    const previous = select.value;
    select.replaceChildren(
      ...options.map((model) => {
        const option = document.createElement("option");
        option.value = model;
        option.textContent = model;
        option.selected = previous ? model === previous : model === defaultModel;
        return option;
      })
    );
  }
  fillLocalSettingsModelSelect();
  fillGoogleSettingsModelSelect();
}

function fillLocalSettingsModelSelect() {
  if (!localDefaultModelSelect) return;
  const previous = localDefaultModelSelect.value;
  if (localInterfaceSelect) localInterfaceSelect.value = localInterface;
  localDefaultModelSelect.replaceChildren(
    ...localModelOptions.map((model) => {
      const option = document.createElement("option");
      option.value = model;
      option.textContent = model;
      option.selected = previous ? model === previous : model === localDefaultModel;
      return option;
    })
  );
  if (localApiUrlInput) localApiUrlInput.value = localApiUrl;
  if (localModelOptionsInput) localModelOptionsInput.value = localModelOptions.join("\n");
  updateLocalInterfaceHint();
}

function parseLocalModelOptions() {
  return uniqueStrings(
    (localModelOptionsInput?.value || "")
      .split(/[\n,]/)
      .map((model) => model.trim())
      .filter(Boolean)
  );
}

function uniqueStrings(values) {
  const result = [];
  for (const value of values) {
    const text = String(value || "").trim();
    if (text && !result.includes(text)) result.push(text);
  }
  return result;
}

function refreshLocalModelDropdownFromEditor() {
  if (!localDefaultModelSelect) return;
  const previous = localDefaultModelSelect.value || localDefaultModel;
  const editedOptions = parseLocalModelOptions();
  if (editedOptions.length) localModelOptions = editedOptions;
  localDefaultModelSelect.replaceChildren(
    ...localModelOptions.map((model) => {
      const option = document.createElement("option");
      option.value = model;
      option.textContent = model;
      option.selected = model === previous;
      return option;
    })
  );
  if (!localDefaultModelSelect.value && localModelOptions.length) localDefaultModelSelect.value = localModelOptions[0];
}

function guessLocalInterface(apiUrl) {
  const value = apiUrl.toLowerCase();
  if (value.includes("127.0.0.1:11434") || value.includes("localhost:11434")) return "ollama";
  if (value.includes("api.myaisat.com")) return "myaisat";
  return "openai_compatible";
}

function applyLocalInterfacePreset() {
  localInterface = localInterfaceSelect?.value || "openai_compatible";
  const presets = {
    ollama: "http://127.0.0.1:11434/v1/chat/completions",
    myaisat: "https://api.myaisat.com/v1/chat/completions",
  };
  if (localApiUrlInput && presets[localInterface]) {
    localApiUrlInput.value = presets[localInterface];
  }
  updateLocalInterfaceHint();
}

function updateLocalInterfaceHint() {
  const selected = localInterfaceSelect?.value || localInterface;
  const requiresToken = selected !== "ollama";
  if (localTokenInput) {
    localTokenInput.placeholder = requiresToken
      ? localTokenConfigured ? "已配置，留空则保持不变" : "输入接口 Token"
      : "Ollama 通常不需要 Token";
    localTokenInput.disabled = !requiresToken;
    if (!requiresToken) localTokenInput.value = "";
  }
}

function fillGoogleSettingsModelSelect() {
  if (!googleDefaultModelSelect) return;
  const previous = googleDefaultModelSelect.value;
  googleDefaultModelSelect.replaceChildren(
    ...googleModelOptions.map((model) => {
      const option = document.createElement("option");
      option.value = model;
      option.textContent = model;
      option.selected = previous ? model === previous : model === googleDefaultModel;
      return option;
    })
  );
}

function moduleTemplates(type, id, label) {
  const templates = {
    chat: `
      <section class="module module-chat" data-node-id="${id}" data-node-type="chat" style="left: 280px; top: 280px;">
        <button class="port module-port port-right" data-port="${id}" data-input-media="text" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <textarea class="text-input" placeholder="输入要交给 agent 的内容">测试链接</textarea>
      </section>
    `,
    "voice-in": `
      <section class="module module-voice-input" data-node-id="${id}" data-node-type="voice-in" style="left: 280px; top: 460px;">
        <button class="port module-port port-right" data-port="${id}" data-input-media="voice" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <div class="inline-actions">
          <button class="small-button speech-button" type="button">开始听写</button>
          <span class="speech-status">未开始</span>
        </div>
        <textarea class="voice-transcript" placeholder="听写文本会显示在这里"></textarea>
        <label>或选择音频文件</label>
        <input class="audio-input" type="file" accept="audio/*" />
        <div class="file-preview empty audio-preview">未选择音频</div>
      </section>
    `,
    image: `
      <section class="module module-image-input" data-node-id="${id}" data-node-type="image" style="left: 280px; top: 760px;">
        <button class="port module-port port-right" data-port="${id}" data-input-media="image" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>选择图片</label>
        <input class="image-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
        <div class="image-preview empty">未选择图片</div>
      </section>
    `,
    file: `
      <section class="module module-file-input" data-node-id="${id}" data-node-type="file" style="left: 280px; top: 980px;">
        <button class="port module-port port-right" data-port="${id}" data-input-media="file" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>选择文件</label>
        <input class="file-input" type="file" />
        <div class="file-preview empty">未选择文件</div>
      </section>
    `,
    knowledge: `
      <section class="module module-knowledge" data-node-id="${id}" data-node-type="knowledge" style="left: 280px; top: 1220px;">
        <button class="port module-port port-right" data-port="${id}" data-input-media="knowledge" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <div class="file-preview knowledge-status">使用设置中的知识库 folder</div>
      </section>
    `,
    "auto-skill": `
      <section class="module module-skill" data-node-id="${id}" data-node-type="auto-skill" style="left: 620px; top: 680px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label class="inline-check">
          <input class="force-skill-input" type="checkbox" />
          Force connected skill
        </label>
        <div class="file-preview">勾选后会优先调用已连接 skill，不再把 skill 任务交给普通 LLM 只生成建议</div>
      </section>
    `,
    "mysql-skill": `
      <section class="module module-skill" data-node-id="${id}" data-node-type="mysql-skill" style="left: 620px; top: 900px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>SQL Batch</label>
        <textarea class="mysql-sql-input" placeholder="SHOW TABLES;&#10;SELECT * FROM your_table LIMIT 20;"></textarea>
        <label class="inline-check">
          <input class="mysql-write-input" type="checkbox" />
          Allow write SQL
        </label>
        <div class="file-preview">只连接 Agent Runtime；支持 list databases/tables、schema overview、columns、row preview、relationships 和 SQL Batch。</div>
      </section>
    `,
    "web-search-skill": `
      <section class="module module-skill module-web-search-skill" data-node-id="${id}" data-node-type="web-search-skill" style="left: 620px; top: 1060px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <div class="file-preview">联网搜索当前输入，返回标题、摘要和链接。只连接 Agent Runtime，结果写入同一 Runtime 的文本输出框。</div>
      </section>
    `,
    "web-scraper-skill": `
      <section class="module module-skill module-web-scraper-skill" data-node-id="${id}" data-node-type="web-scraper-skill" style="left: 620px; top: 1220px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <div class="file-preview">结构化抓取网页 URL，返回标题、描述、正文摘录、链接、图片和 JSON-LD。Apify Actor 模式后续接入。</div>
      </section>
    `,
    "playwright-skill": `
      <section class="module module-skill module-playwright-skill" data-node-id="${id}" data-node-type="playwright-skill" style="left: 620px; top: 1300px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>Target URL</label>
        <input class="playwright-url-input" type="text" placeholder="http://127.0.0.1:8066" />
        <label>Action</label>
        <select class="playwright-action-input">
          <option value="ui_check">UI check</option>
          <option value="extract">Extract page text</option>
          <option value="screenshot">Screenshot only</option>
        </select>
        <label>CSS selector checks</label>
        <input class="playwright-selector-input" type="text" placeholder="#canvas, .module-library, #runButton" />
        <label class="inline-check">
          <input class="playwright-screenshot-input" type="checkbox" checked />
          Save screenshot
        </label>
        <div class="file-preview">用真实 Playwright Chromium 打开页面，检查 UI、抓取可见文本、console error，并可保存截图到 docs/outputs/playwright。</div>
      </section>
    `,
    "github-skill": `
      <section class="module module-skill module-github-skill" data-node-id="${id}" data-node-type="github-skill" style="left: 620px; top: 1380px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <div class="file-preview">访问 GitHub，下载公共 repo zip 或单个源码文件到 docs/github。只连接 Agent Runtime。</div>
      </section>
    `,
    "rss-skill": `
      <section class="module module-skill module-rss-skill" data-node-id="${id}" data-node-type="rss-skill" style="left: 620px; top: 1540px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <div class="file-preview">读取 RSS/Atom 订阅源，返回最新条目的标题、链接、日期和摘要。只连接 Agent Runtime。</div>
      </section>
    `,
    "video-skill": `
      <section class="module module-skill module-video-skill" data-node-id="${id}" data-node-type="video-skill" style="left: 620px; top: 1700px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <div class="file-preview">读取 YouTube/Bilibili 视频元信息和字幕。依赖 yt-dlp；缺失时会在文本输出中给出安装提示。</div>
      </section>
    `,
    "history-skill": `
      <section class="module module-skill module-history-skill" data-node-id="${id}" data-node-type="history-skill" style="left: 620px; top: 1860px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label class="inline-check">
          <input class="history-context-input" type="checkbox" checked />
          Use relevant history
        </label>
        <label class="inline-check">
          <input class="history-record-input" type="checkbox" checked />
          Record this run
        </label>
        <div class="file-preview">记录保存到 docs/history，并可用历史访问记录优化当前上下文</div>
      </section>
    `,
    "demo-readiness-skill": `
      <section class="module module-skill module-demo-readiness-skill" data-node-id="${id}" data-node-type="demo-readiness-skill" style="left: 620px; top: 2020px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <div class="file-preview">一键检查 Demo 可用性：LLM、Google、Web Research、MySQL、Knowledge、History、Slack、静态资源与文档写入能力。</div>
      </section>
    `,
    "document-write-skill": `
      <section class="module module-skill module-document-write-skill" data-node-id="${id}" data-node-type="document-write-skill" style="left: 620px; top: 2180px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>Path under docs/</label>
        <input class="document-path-input" type="text" placeholder="outputs/demo.md 或 outputs/report.xlsx" />
        <label>Action</label>
        <select class="document-action-input">
          <option value="write">Write / Save</option>
          <option value="append">Append</option>
          <option value="overwrite">Overwrite</option>
          <option value="update_cell">Excel update cell</option>
        </select>
        <label>Text / Markdown content</label>
        <textarea class="document-content-input" placeholder="要写入 txt 或 md 的内容"></textarea>
        <label>Excel rows</label>
        <textarea class="document-excel-rows-input" placeholder="name,value&#10;alpha,1&#10;beta,2"></textarea>
        <div class="settings-grid compact-grid">
          <div class="settings-field">
            <label>Cell</label>
            <input class="document-excel-cell-input" type="text" placeholder="B2" />
          </div>
          <div class="settings-field">
            <label>Value</label>
            <input class="document-excel-value-input" type="text" placeholder="new value" />
          </div>
        </div>
        <div class="file-preview">只写入 docs/ 目录；支持 .txt、.md、.xlsx 的保存、追加和简单修改。</div>
      </section>
    `,
    "file-export-skill": `
      <section class="module module-skill module-file-export-skill" data-node-id="${id}" data-node-type="file-export-skill" style="left: 620px; top: 2440px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>Format</label>
        <select class="file-export-format-input">
          <option value="xlsx">Excel (.xlsx)</option>
          <option value="csv">CSV (.csv)</option>
          <option value="docx">Word (.docx)</option>
          <option value="txt">Text (.txt)</option>
          <option value="pdf">PDF (.pdf)</option>
        </select>
        <div class="file-preview">只选择导出格式。最终文件名由 Save File 输出框决定；留空则自动生成。</div>
      </section>
    `,
    "chart-skill": `
      <section class="module module-skill module-chart-skill" data-node-id="${id}" data-node-type="chart-skill" style="left: 620px; top: 2660px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>Chart type</label>
        <select class="chart-type-input">
          <option value="auto">Auto</option>
          <option value="bar">Bar</option>
          <option value="line">Line</option>
          <option value="scatter">Scatter</option>
          <option value="histogram">Histogram</option>
          <option value="pie">Pie</option>
        </select>
        <label>Title</label>
        <input class="chart-title-input" type="text" placeholder="可选：图表标题" />
        <div class="file-preview">从文字或文件输入读取数字/CSV 数据，用 Python matplotlib 生成 PNG。最终 PNG 文件名由 Save File 输出框决定。</div>
      </section>
    `,
    llm: `
      <section class="module module-llm" data-node-id="${id}" data-node-type="llm" data-provider="openai_compatible" style="left: 620px; top: 280px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>Ollama 本地模型</label>
        <select class="model-select" data-provider="openai_compatible"></select>
      </section>
    `,
    "google-llm": `
      <section class="module module-llm module-google-llm" data-node-id="${id}" data-node-type="llm" data-provider="google" style="left: 620px; top: 460px;">
        <button class="port module-port port-bottom" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>Google Gemini 模型</label>
        <select class="model-select" data-provider="google"></select>
      </section>
    `,
    output: `
      <section class="module module-output" data-node-id="${id}" data-node-type="output" style="left: 920px; top: 520px;">
        <button class="port module-port port-left" data-port="${id}" data-output-sink-media="text" type="button" aria-label="连接 ${label}"></button>
        <button class="port module-port port-right output-chain-port" data-port="${id}:as-chat" data-connects-as="chat" data-output-media="text" type="button" aria-label="输出文本到文字输入或 Runtime"></button>
        ${moduleHead(label, id)}
        <textarea class="output-box" readonly placeholder="Agent 文本输出会显示在这里"></textarea>
      </section>
    `,
    "image-out": `
      <section class="module module-image-output" data-node-id="${id}" data-node-type="image-out" style="left: 920px; top: 760px;">
        <button class="port module-port port-left" data-port="${id}" data-output-sink-media="image" type="button" aria-label="连接 ${label}"></button>
        <button class="port module-port port-right output-transfer-port" data-port="${id}:as-image" data-connects-as="image" data-output-media="image" type="button" aria-label="输出图片到图片输入"></button>
        ${moduleHead(label, id)}
        <div class="image-output-box empty">图片输出会显示在这里</div>
      </section>
    `,
    "voice-out": `
      <section class="module module-voice-output" data-node-id="${id}" data-node-type="voice-out" style="left: 960px; top: 980px;">
        <button class="port module-port port-left" data-port="${id}" data-output-sink-media="voice" type="button" aria-label="连接 ${label}"></button>
        <button class="port module-port port-right output-transfer-port" data-port="${id}:as-voice" data-connects-as="voice-in" data-output-media="voice" type="button" aria-label="输出语音到语音输入"></button>
        ${moduleHead(label, id)}
        <div class="inline-actions">
          <button class="small-button speak-button" type="button">朗读输出</button>
          <button class="small-button secondary stop-speak-button" type="button">停止</button>
        </div>
        <div class="file-preview empty voice-output-status">连接后可朗读文本输出</div>
      </section>
    `,
    slack: `
      <section class="module module-slack-output" data-node-id="${id}" data-node-type="slack" style="left: 960px; top: 1220px;">
        <button class="port module-port port-left" data-port="${id}" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>Slack Channel</label>
        <input class="slack-channel-input" type="text" placeholder="#general 或 C0123..." />
        <div class="file-preview empty slack-output-status">连接后会发送 Runtime 文本输出</div>
      </section>
    `,
    "file-output": `
      <section class="module module-file-output" data-node-id="${id}" data-node-type="file-output" style="left: 960px; top: 1460px;">
        <button class="port module-port port-left" data-port="${id}" data-output-sink-media="file" type="button" aria-label="连接 ${label}"></button>
        ${moduleHead(label, id)}
        <label>最终文件名（保存到 docs/outputs）</label>
        <input class="file-output-path-input" type="text" placeholder="test2.pdf / chart.png / 留空自动命名" />
        <div class="file-preview">这个输出框里的文件名优先级最高；File Export 只选格式，Chart 输出会自动保存为 PNG。</div>
        <div class="file-output-box empty">运行后，最终保存文件会显示在这里</div>
      </section>
    `,
  };
  return templates[type] || "";
}

function moduleHead(label, id, centered = false) {
  return `
    <div class="module-head drag-handle${centered ? " centered" : ""}">
      <p>${label}</p>
      <button class="delete-module" data-delete-node="${id}" type="button" aria-label="删除 ${label}">×</button>
    </div>
  `;
}

function runtimeHtml(id, count) {
  return `
    <button class="port runtime-port runtime-chat" data-port="${id}:chat" data-runtime-id="${id}" data-accepts="chat" type="button" aria-label="Runtime 文字输入端口"></button>
    <button class="port runtime-port runtime-image" data-port="${id}:image" data-runtime-id="${id}" data-accepts="image" type="button" aria-label="Runtime 图片输入端口"></button>
    <button class="port runtime-port runtime-file" data-port="${id}:file" data-runtime-id="${id}" data-accepts="file" type="button" aria-label="Runtime 文件输入端口"></button>
    <button class="port runtime-port runtime-knowledge" data-port="${id}:knowledge" data-runtime-id="${id}" data-accepts="knowledge" type="button" aria-label="Runtime 知识库端口"></button>
    <button class="port runtime-port runtime-llm" data-port="${id}:llm" data-runtime-id="${id}" data-accepts="llm" type="button" aria-label="Runtime LLM 端口"></button>
    <button class="port runtime-port runtime-auto-skill" data-port="${id}:auto-skill" data-runtime-id="${id}" data-accepts="auto-skill" type="button" aria-label="Runtime Auto Skill Detect 端口"></button>
    <button class="port runtime-port runtime-mysql-skill" data-port="${id}:mysql-skill" data-runtime-id="${id}" data-accepts="mysql-skill" type="button" aria-label="Runtime MySQL Skill 端口"></button>
    <button class="port runtime-port runtime-web-search-skill" data-port="${id}:web-search-skill" data-runtime-id="${id}" data-accepts="web-search-skill" type="button" aria-label="Runtime Web Search Skill 端口"></button>
    <button class="port runtime-port runtime-web-scraper-skill" data-port="${id}:web-scraper-skill" data-runtime-id="${id}" data-accepts="web-scraper-skill" type="button" aria-label="Runtime Web Scraper Skill 端口"></button>
    <button class="port runtime-port runtime-playwright-skill" data-port="${id}:playwright-skill" data-runtime-id="${id}" data-accepts="playwright-skill" type="button" aria-label="Runtime Playwright Browser Skill 端口"></button>
    <button class="port runtime-port runtime-github-skill" data-port="${id}:github-skill" data-runtime-id="${id}" data-accepts="github-skill" type="button" aria-label="Runtime GitHub Code Skill 端口"></button>
    <button class="port runtime-port runtime-rss-skill" data-port="${id}:rss-skill" data-runtime-id="${id}" data-accepts="rss-skill" type="button" aria-label="Runtime RSS Skill 端口"></button>
    <button class="port runtime-port runtime-video-skill" data-port="${id}:video-skill" data-runtime-id="${id}" data-accepts="video-skill" type="button" aria-label="Runtime Video Subtitle Skill 端口"></button>
    <button class="port runtime-port runtime-history-skill" data-port="${id}:history-skill" data-runtime-id="${id}" data-accepts="history-skill" type="button" aria-label="Runtime History Skill 端口"></button>
    <button class="port runtime-port runtime-demo-readiness-skill" data-port="${id}:demo-readiness-skill" data-runtime-id="${id}" data-accepts="demo-readiness-skill" type="button" aria-label="Runtime Demo Readiness Skill 端口"></button>
    <button class="port runtime-port runtime-document-write-skill" data-port="${id}:document-write-skill" data-runtime-id="${id}" data-accepts="document-write-skill" type="button" aria-label="Runtime Document Write Skill 端口"></button>
    <button class="port runtime-port runtime-file-export-skill" data-port="${id}:file-export-skill" data-runtime-id="${id}" data-accepts="file-export-skill" type="button" aria-label="Runtime File Export Skill 端口"></button>
    <button class="port runtime-port runtime-chart-skill" data-port="${id}:chart-skill" data-runtime-id="${id}" data-accepts="chart-skill" type="button" aria-label="Runtime Chart Skill 端口"></button>
    <button class="port runtime-port runtime-output" data-port="${id}:output" data-runtime-id="${id}" data-accepts="output" type="button" aria-label="Runtime 文本输出端口"></button>
    <button class="port runtime-port runtime-image-out" data-port="${id}:image-out" data-runtime-id="${id}" data-accepts="image-out" type="button" aria-label="Runtime 图片输出端口"></button>
    <button class="port runtime-port runtime-slack" data-port="${id}:slack" data-runtime-id="${id}" data-accepts="slack" type="button" aria-label="Runtime Slack 输出端口"></button>
    <button class="port runtime-port runtime-file-output" data-port="${id}:file-output" data-runtime-id="${id}" data-accepts="file-output" type="button" aria-label="Runtime Save File 输出端口"></button>
    ${moduleHead(`Agent Runtime ${count}`, id, true)}
    <div class="runtime-core">
      <div class="runtime-icon">AI</div>
      <div><strong class="runtime-status">等待运行</strong><span class="runtime-detail">每个端口只接受对应模块</span></div>
    </div>
  `;
}

function voiceRuntimeHtml(id, count) {
  return `
    <button class="port runtime-port runtime-chat" data-port="${id}:chat" data-runtime-id="${id}" data-accepts="chat" type="button" aria-label="Voice Runtime 文本/转写输入端口"></button>
    <button class="port runtime-port runtime-llm" data-port="${id}:llm" data-runtime-id="${id}" data-accepts="llm" type="button" aria-label="Voice Runtime LLM 端口"></button>
    <button class="port runtime-port runtime-output" data-port="${id}:output" data-runtime-id="${id}" data-accepts="output" type="button" aria-label="Voice Runtime 朗读稿输出端口"></button>
    ${moduleHead(`Voice Runtime ${count}`, id, true)}
    <div class="runtime-core">
      <div class="runtime-icon">AI</div>
      <div><strong class="runtime-status">等待调音</strong><span class="runtime-detail">TTS: ${escapeHtml(ttsProvider === "cosyvoice" ? "CosyVoice Local API" : "Browser fallback")}</span></div>
    </div>
    <div class="file-preview voice-runtime-provider-summary">Voice Runtime 只编排语音 workflow；语音输入/输出由 STTProvider/TTSProvider API 提供。</div>
  `;
}

function addModule(type) {
  if (type === "runtime") {
    addRuntime();
    return;
  }
  if (type === "voice-runtime") {
    addVoiceRuntime();
    return;
  }
  const baseNodeIds = {
    chat: "chat-input",
    "voice-in": "voice-input",
    image: "image-input",
    file: "file-input",
    knowledge: "knowledge-input",
    "auto-skill": "auto-skill",
    "mysql-skill": "mysql-skill",
    "web-search-skill": "web-search-skill",
    "web-scraper-skill": "web-scraper-skill",
    "playwright-skill": "playwright-skill",
    "github-skill": "github-skill",
    "rss-skill": "rss-skill",
    "video-skill": "video-skill",
    "history-skill": "history-skill",
    "demo-readiness-skill": "demo-readiness-skill",
    "document-write-skill": "document-write-skill",
    "file-export-skill": "file-export-skill",
    "chart-skill": "chart-skill",
    llm: "llm-input",
    "google-llm": "google-llm-input",
    "voice-runtime": "voice-runtime",
    output: "text-output",
    "image-out": "image-output",
    "voice-out": "voice-output",
    slack: "slack-output",
    "file-output": "file-output",
  };
  const multiInstanceTypes = new Set(["chat", "llm", "google-llm", "output", "slack"]);
  const labels = {
    chat: "文字输入",
    "voice-in": "语音输入",
    image: "图片输入",
    file: "文件输入",
    knowledge: "知识库",
    "auto-skill": "Auto Skill Detect",
    "mysql-skill": "MySQL Skill",
    "web-search-skill": "Web Search Skill",
    "web-scraper-skill": "Web Scraper Skill",
    "playwright-skill": "Playwright Skill",
    "github-skill": "GitHub Code Skill",
    "rss-skill": "RSS Skill",
    "video-skill": "Video Subtitle Skill",
    "history-skill": "History Skill",
    "demo-readiness-skill": "Demo Readiness Skill",
    "document-write-skill": "Document Write Skill",
    "file-export-skill": "File Export Skill",
    "chart-skill": "Chart Skill",
    llm: "本地 LLM 接入",
    "google-llm": "Google LLM API",
    "voice-runtime": "Voice Runtime",
    output: "文本输出",
    "image-out": "图片输出",
    "voice-out": "语音输出",
    slack: "Slack 输出",
    "file-output": "保存文件输出",
  };
  const id = nextNodeId(baseNodeIds[type], multiInstanceTypes.has(type));
  if (!multiInstanceTypes.has(type) && getNode(id)) {
    setHint(`${labels[type]} 已在画布上。`);
    focusNode(id);
    return;
  }
  const node = createCanvasModule(type, id, labels[type]);
  fillModelSelects();
  sizeCanvasToContent({ normalize: false });
  redrawLinks();
  saveCanvasState();
  focusNode(id);
  setHint(`已添加 ${labels[type]}，请连接到 Runtime 对应端口。`);
}

function createCanvasModule(type, id, label) {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = moduleTemplates(type, id, label).trim();
  const node = wrapper.firstElementChild;
  canvas.append(node);
  placeModuleAwayFromRuntime(node, type);
  bindModule(node);
  return node;
}

function addSavedWorkflowToCanvas(workflowId) {
  const workflow = loadSavedWorkflows().find((candidate) => candidate.id === workflowId);
  if (!workflow?.state) return;
  const iface = inferModuleGroupInterface(workflow.state);
  const id = nextNodeId(`saved-flow-${safeNodeSlug(workflow.name || workflow.id)}`, true);
  const wrapper = document.createElement("div");
  wrapper.innerHTML = savedWorkflowModuleTemplate(id, workflow, iface).trim();
  const node = wrapper.firstElementChild;
  canvas.append(node);
  placeModuleAwayFromRuntime(node, "saved-flow");
  bindModule(node);
  sizeCanvasToContent({ normalize: false });
  redrawLinks();
  saveCanvasState();
  setHint(`已把保存流程「${workflow.name}」放入画布：输入 ${iface.input.label}，输出 ${iface.output.label}。`);
}

function savedWorkflowModuleTemplate(id, workflow, iface) {
  const inputConnectsAs = runtimeAcceptForSavedInput(iface);
  const outputConnectsAs = runtimeAcceptForSavedOutput(iface);
  const inputMedia = workflowInputMediaForInterface(iface);
  const outputMedia = workflowOutputMediaForInterface(iface);
  return `
    <section class="module module-saved-flow" data-node-id="${escapeHtml(id)}" data-node-type="saved-flow" data-saved-workflow-id="${escapeHtml(workflow.id)}" style="left: 1320px; top: 520px;">
      <button class="port module-port port-left saved-flow-input-port" data-port="${escapeHtml(id)}:input" data-connects-as="${inputConnectsAs}" data-workflow-input-media="${inputMedia}" type="button" aria-label="连接保存流程输入"></button>
      <button class="port module-port port-right saved-flow-output-port" data-port="${escapeHtml(id)}:output" data-connects-as="${outputConnectsAs}" data-workflow-output-media="${outputMedia}" data-output-media="${outputMedia}" type="button" aria-label="连接保存流程输出"></button>
      ${moduleHead(escapeHtml(workflow.name), id)}
      <div class="saved-flow-body">
        <div class="saved-flow-badge">保存流程</div>
        <div class="saved-flow-ports">
          <span><b>输入</b>${escapeHtml(iface.input.label)}</span>
          <span><b>输出</b>${escapeHtml(iface.output.label)}</span>
        </div>
        <p class="saved-flow-status">等待输入。可直连同类型输入/输出框，也可接入 Runtime 调用。</p>
      </div>
    </section>
  `;
}

function runtimeAcceptForSavedInput(iface) {
  const types = iface.input.mediaTypes || [iface.input.type];
  if (types.includes("image")) return "image-out";
  if (types.includes("voice-in")) return "voice-out";
  return "output";
}

function runtimeAcceptForSavedOutput(iface) {
  const types = iface.output.mediaTypes || [iface.output.type];
  if (types.includes("image-out")) return "image";
  if (types.includes("voice-out")) return "voice-in";
  return "chat";
}

function workflowInputMediaForInterface(iface) {
  const types = iface.input.mediaTypes || [iface.input.type];
  if (types.includes("image")) return "image";
  if (types.includes("voice-in")) return "voice";
  if (types.includes("file")) return "file";
  if (types.includes("knowledge")) return "knowledge";
  return "text";
}

function workflowOutputMediaForInterface(iface) {
  const types = iface.output.mediaTypes || [iface.output.type];
  if (types.includes("image-out")) return "image";
  if (types.includes("voice-out")) return "voice";
  return "text";
}

function nextNodeId(baseId, allowMultiple) {
  if (!allowMultiple || !getNode(baseId)) return baseId;
  let index = 2;
  while (getNode(`${baseId}-${index}`)) index += 1;
  return `${baseId}-${index}`;
}

function placeModuleAwayFromRuntime(node, type) {
  const runtime = getNode(selectedRuntimeId) || canvas.querySelector("[data-node-type='runtime']");
  if (!runtime) return;
  const preferred = {
    chat: { left: 260, top: 260 },
    "voice-in": { left: 260, top: 500 },
    image: { left: 260, top: 780 },
    file: { left: 260, top: 1040 },
    knowledge: { left: 260, top: 1240 },
    "auto-skill": { left: 640, top: 680 },
    "mysql-skill": { left: 640, top: 900 },
    "web-search-skill": { left: 640, top: 1120 },
    "web-scraper-skill": { left: 640, top: 1340 },
    "playwright-skill": { left: 640, top: 1280 },
    "github-skill": { left: 640, top: 1560 },
    "rss-skill": { left: 640, top: 1780 },
    "video-skill": { left: 640, top: 2000 },
    "history-skill": { left: 640, top: 2220 },
    "demo-readiness-skill": { left: 640, top: 640 },
    "document-write-skill": { left: 640, top: 860 },
    "file-export-skill": { left: 640, top: 1080 },
    "chart-skill": { left: 640, top: 1300 },
    llm: { left: 640, top: 260 },
    "google-llm": { left: 640, top: 460 },
    runtime: { left: 560, top: 820 },
    "voice-runtime": { left: 560, top: 820 },
    output: { left: 980, top: 520 },
    "image-out": { left: 980, top: 780 },
    "voice-out": { left: 980, top: 1020 },
    slack: { left: 980, top: 1240 },
    "file-output": { left: 980, top: 520 },
    "saved-flow": { left: 1320, top: 520 },
  };
  const start = visibleModuleStart(node, type) || preferred[type] || { left: parseFloat(node.style.left || "260"), top: parseFloat(node.style.top || "260") };
  node.style.left = `${Math.max(24, start.left)}px`;
  node.style.top = `${Math.max(24, start.top)}px`;
  const otherModules = () => [...canvas.querySelectorAll(".module")].filter((candidate) => candidate !== node);
  if (!overlapsAny(node, otherModules())) return;
  for (const candidate of placementCandidates(start)) {
    node.style.left = `${candidate.left}px`;
    node.style.top = `${candidate.top}px`;
    if (!overlapsAny(node, otherModules())) return;
  }
}

function visibleModuleStart(node, type) {
  const shell = canvas.parentElement;
  if (!shell?.clientWidth || !shell?.clientHeight) return null;
  const width = node.offsetWidth || 320;
  const height = node.offsetHeight || 180;
  const viewportLeft = shell.scrollLeft / canvasZoom;
  const viewportTop = shell.scrollTop / canvasZoom;
  const viewportWidth = shell.clientWidth / canvasZoom;
  const viewportHeight = shell.clientHeight / canvasZoom;
  const offsets = {
    chat: { x: -420, y: -110 },
    "voice-in": { x: -420, y: 70 },
    image: { x: -420, y: 120 },
    file: { x: -420, y: 150 },
    knowledge: { x: -420, y: 170 },
    llm: { x: 0, y: -160 },
    "google-llm": { x: 0, y: 20 },
    "voice-runtime": { x: 0, y: 0 },
    output: { x: 420, y: -80 },
    "image-out": { x: 420, y: 80 },
    "voice-out": { x: 420, y: 120 },
    slack: { x: 420, y: 150 },
    "file-output": { x: 420, y: -40 },
    runtime: { x: 0, y: 0 },
    "saved-flow": { x: 460, y: 0 },
  };
  const skillTypes = new Set(["auto-skill", "mysql-skill", "web-search-skill", "web-scraper-skill", "playwright-skill", "github-skill", "rss-skill", "video-skill", "history-skill", "demo-readiness-skill", "document-write-skill", "file-export-skill", "chart-skill"]);
  const offset = offsets[type] || (skillTypes.has(type) ? { x: 0, y: -30 } : { x: 0, y: 0 });
  return {
    left: Math.max(24, Math.round(viewportLeft + viewportWidth / 2 - width / 2 + offset.x)),
    top: Math.max(24, Math.round(viewportTop + viewportHeight / 2 - height / 2 + offset.y)),
  };
}

function placementCandidates(start) {
  const candidates = [];
  const stepX = 340;
  const stepY = 220;
  for (let radius = 0; radius < 7; radius += 1) {
    for (let row = -radius; row <= radius; row += 1) {
      for (let col = -radius; col <= radius; col += 1) {
        if (radius > 0 && Math.abs(row) !== radius && Math.abs(col) !== radius) continue;
        candidates.push({
          left: Math.max(24, Math.round(start.left + col * stepX)),
          top: Math.max(24, Math.round(start.top + row * stepY)),
        });
      }
    }
  }
  return candidates;
}

function overlapsAny(node, candidates) {
  return candidates.some((candidate) => overlaps(node, candidate));
}

function overlaps(a, b) {
  const ax = parseFloat(a.style.left || "0");
  const ay = parseFloat(a.style.top || "0");
  const aw = a.offsetWidth || 300;
  const ah = a.offsetHeight || 160;
  const bx = parseFloat(b.style.left || "0");
  const by = parseFloat(b.style.top || "0");
  const bw = b.offsetWidth || 300;
  const bh = b.offsetHeight || 160;
  const gap = 48;
  return ax < bx + bw + gap && ax + aw + gap > bx && ay < by + bh + gap && ay + ah + gap > by;
}

function bindModule(module) {
  if (module.dataset.nodeType === "runtime") ensureRuntimePorts(module);
  else ensureTypedModulePorts(module);
  enableDrag(module);
  module.addEventListener("click", (event) => handleModuleSurfaceClick(module, event));
  for (const port of module.querySelectorAll(".port")) bindPort(port);
  const deleteButton = module.querySelector(".delete-module");
  if (deleteButton) deleteButton.addEventListener("click", (event) => {
    event.stopPropagation();
    deleteNode(deleteButton.dataset.deleteNode);
  });
  const imageInput = module.querySelector(".image-input");
  if (imageInput) imageInput.addEventListener("change", () => handleImageChange(module));
  const fileInput = module.querySelector(".file-input");
  if (fileInput) fileInput.addEventListener("change", () => handleFileChange(module));
  const audioInput = module.querySelector(".audio-input");
  if (audioInput) audioInput.addEventListener("change", () => handleAudioChange(module));
  const speechButton = module.querySelector(".speech-button");
  if (speechButton) speechButton.addEventListener("click", () => toggleSpeech(module));
  const speakButton = module.querySelector(".speak-button");
  if (speakButton) speakButton.addEventListener("click", () => speakText(module.dataset.outputText || currentOutputText(), module));
  const stopButton = module.querySelector(".stop-speak-button");
  if (stopButton) stopButton.addEventListener("click", () => stopSpeaking(module));
  for (const field of module.querySelectorAll("input:not([type='file']), textarea, select")) {
    field.addEventListener("change", saveCanvasState);
  }
}

function ensureTypedModulePorts(module) {
  const id = module.dataset.nodeId;
  const type = module.dataset.nodeType;
  const inputMedia = inputMediaForPort(null, module);
  if (inputMedia) {
    const inputPort = module.querySelector(".module-port");
    if (inputPort && !inputPort.dataset.inputMedia && !inputPort.dataset.outputMedia) inputPort.dataset.inputMedia = inputMedia;
  }
  if (type === "output") {
    const inputPort = module.querySelector(`[data-port="${cssEscape(id)}"]`) || module.querySelector(".port-left");
    if (inputPort) inputPort.dataset.outputSinkMedia = "text";
    const outputPort = module.querySelector(`[data-port="${cssEscape(id)}:as-chat"]`);
    if (outputPort) {
      outputPort.dataset.outputMedia = "text";
    } else {
      module.insertBefore(createModulePort(`${id}:as-chat`, "port-right output-chain-port", { connectsAs: "chat", outputMedia: "text", label: "输出文本到文字输入或 Runtime" }), module.firstElementChild?.nextSibling || module.firstChild);
    }
  } else if (type === "image-out") {
    const inputPort = module.querySelector(`[data-port="${cssEscape(id)}"]`) || module.querySelector(".port-left");
    if (inputPort) inputPort.dataset.outputSinkMedia = "image";
    if (!getPort(`${id}:as-image`)) {
      module.insertBefore(createModulePort(`${id}:as-image`, "port-right output-transfer-port", { connectsAs: "image", outputMedia: "image", label: "输出图片到图片输入" }), module.firstElementChild?.nextSibling || module.firstChild);
    }
  } else if (type === "voice-out") {
    const inputPort = module.querySelector(`[data-port="${cssEscape(id)}"]`) || module.querySelector(".port-left");
    if (inputPort) inputPort.dataset.outputSinkMedia = "voice";
    if (!getPort(`${id}:as-voice`)) {
      module.insertBefore(createModulePort(`${id}:as-voice`, "port-right output-transfer-port", { connectsAs: "voice-in", outputMedia: "voice", label: "输出语音到语音输入" }), module.firstElementChild?.nextSibling || module.firstChild);
    }
  } else if (type === "saved-flow") {
    const workflow = loadSavedWorkflows().find((candidate) => candidate.id === module.dataset.savedWorkflowId);
    const iface = inferModuleGroupInterface(workflow?.state || {});
    const inputPort = module.querySelector(".saved-flow-input-port") || module.querySelector(".port-left");
    const outputPort = module.querySelector(".saved-flow-output-port") || module.querySelector(".port-right");
    if (inputPort) {
      inputPort.dataset.workflowInputMedia = workflowInputMediaForInterface(iface);
      inputPort.dataset.connectsAs = inputPort.dataset.connectsAs || runtimeAcceptForSavedInput(iface);
    }
    if (outputPort) {
      outputPort.dataset.workflowOutputMedia = workflowOutputMediaForInterface(iface);
      outputPort.dataset.outputMedia = workflowOutputMediaForInterface(iface);
      outputPort.dataset.connectsAs = outputPort.dataset.connectsAs || runtimeAcceptForSavedOutput(iface);
    }
  }
}

function createModulePort(portId, extraClass, options = {}) {
  const button = document.createElement("button");
  button.className = `port module-port ${extraClass}`;
  button.dataset.port = portId;
  if (options.connectsAs) button.dataset.connectsAs = options.connectsAs;
  if (options.outputMedia) button.dataset.outputMedia = options.outputMedia;
  if (options.inputMedia) button.dataset.inputMedia = options.inputMedia;
  if (options.outputSinkMedia) button.dataset.outputSinkMedia = options.outputSinkMedia;
  button.type = "button";
  button.setAttribute("aria-label", options.label || "连接端口");
  return button;
}

function handleModuleSurfaceClick(module, event) {
  if (event.target.closest(".port") || event.target.closest("input, textarea, select, button")) return;
  if (module.dataset.nodeType === "runtime") selectRuntime(module.dataset.nodeId);
  if (!pendingPort) return;

  const pending = getPort(pendingPort);
  const pendingNode = pending ? nodeForPort(pending) : null;
  if (!pending || !pendingNode) return;

  let targetPort = null;
  if (module.dataset.nodeType === "runtime") {
    targetPort = runtimePortForPendingModule(module, pending, pendingNode);
  } else if (pendingNode.dataset.nodeType === "runtime") {
    targetPort = modulePortForPendingRuntime(module, pending, pendingNode);
  } else {
    targetPort = modulePortForPendingModule(module, pending, pendingNode);
  }

  if (!targetPort) return;
  event.stopPropagation();
  addLink(pendingPort, targetPort.dataset.port);
  clearPendingPort();
}

function runtimePortForPendingModule(runtimeNode, pendingPortElement, pendingNode) {
  if (pendingNode.dataset.nodeType === "runtime") return null;
  const accepts = pendingPortElement.dataset.connectsAs || pendingNode.dataset.nodeType;
  return runtimePortForType(runtimeNode, accepts);
}

function modulePortForPendingRuntime(moduleNode, pendingPortElement, pendingNode) {
  if (pendingNode.dataset.nodeType !== "runtime" || moduleNode.dataset.nodeType === "runtime") return null;
  const accepts = pendingPortElement.dataset.accepts;
  return [...moduleNode.querySelectorAll(".module-port")].find((port) => (port.dataset.connectsAs || moduleNode.dataset.nodeType) === accepts) || null;
}

function modulePortForPendingModule(moduleNode, pendingPortElement, pendingNode) {
  if (pendingNode.dataset.nodeType === "runtime" || moduleNode.dataset.nodeType === "runtime") return null;
  return [...moduleNode.querySelectorAll(".module-port")]
    .find((port) => directModuleLinkCandidate(pendingPortElement, pendingNode, port, moduleNode)) || null;
}

function deleteNode(nodeId) {
  const node = getNode(nodeId);
  if (!node) return;
  if (node.dataset.nodeType === "runtime" && canvas.querySelectorAll("[data-node-type='runtime']").length <= 1) {
    setHint("至少保留一个 Agent Runtime。");
    return;
  }
  links = links.filter((link) => !linkTouchesNode(link, nodeId));
  if (node.dataset.nodeType === "image") selectedImage = null;
  if (node.dataset.nodeType === "file") selectedFile = null;
  if (node.dataset.nodeType === "voice-in") selectedAudio = null;
  node.remove();
  if (selectedRuntimeId === nodeId) {
    const firstRuntime = canvas.querySelector("[data-node-type='runtime']");
    selectedRuntimeId = firstRuntime?.dataset.nodeId || "runtime-1";
  }
  selectRuntime(selectedRuntimeId);
  sizeCanvasToContent({ normalize: true });
  redrawLinks();
  saveCanvasState();
  setHint(`已删除 ${nodeId}。`);
}

async function handleImageChange(module) {
  const input = module.querySelector(".image-input");
  const preview = module.querySelector(".image-preview");
  const file = input.files?.[0];
  selectedImage = null;
  module.dataset.imageDataUrl = "";
  module.dataset.imageName = "";
  module.dataset.manualImageDataUrl = "";
  module.dataset.manualImageName = "";
  if (!file) {
    preview.className = "image-preview empty";
    preview.textContent = "未选择图片";
    return;
  }
  if (!file.type.startsWith("image/")) {
    preview.className = "image-preview empty";
    preview.textContent = "请选择图片文件";
    input.value = "";
    return;
  }
  const dataUrl = await fileToDataUrl(file);
  selectedImage = { name: file.name, dataUrl };
  module.dataset.imageDataUrl = dataUrl;
  module.dataset.imageName = file.name;
  module.dataset.manualImageDataUrl = dataUrl;
  module.dataset.manualImageName = file.name;
  preview.className = "image-preview";
  preview.innerHTML = "";
  const image = document.createElement("img");
  image.src = dataUrl;
  image.alt = file.name;
  preview.append(image);
}

async function handleFileChange(module) {
  const input = module.querySelector(".file-input");
  const preview = module.querySelector(".file-preview");
  const file = input.files?.[0];
  selectedFile = null;
  module.dataset.filePayload = "";
  if (!file) {
    preview.className = "file-preview empty";
    preview.textContent = "未选择文件";
    return;
  }
  const text = await readableFileText(file);
  const dataUrl = await fileToDataUrl(file);
  selectedFile = { name: file.name, mime_type: file.type || "application/octet-stream", size: file.size, text, data_url: dataUrl };
  module.dataset.filePayload = JSON.stringify(selectedFile);
  preview.className = "file-preview";
  const extra = text ? ` · ${text.length} 字` : file.name.toLowerCase().endsWith(".pdf") ? " · 后端解析 PDF" : "";
  preview.textContent = `${file.name} · ${formatBytes(file.size)}${extra}`;
}

async function handleAudioChange(module) {
  const input = module.querySelector(".audio-input");
  const preview = module.querySelector(".audio-preview");
  const file = input.files?.[0];
  selectedAudio = null;
  module.dataset.audioPayload = "";
  if (!file) {
    preview.className = "file-preview empty";
    preview.textContent = "未选择音频";
    return;
  }
  selectedAudio = { name: file.name, mime_type: file.type || "audio/*", size: file.size };
  module.dataset.audioPayload = JSON.stringify(selectedAudio);
  preview.className = "file-preview";
  preview.textContent = `${file.name} · ${formatBytes(file.size)}`;
}

function setupSpeechRecognition() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    for (const module of canvas.querySelectorAll("[data-node-type='voice-in']")) {
      const button = module.querySelector(".speech-button");
      const status = module.querySelector(".speech-status");
      if (button) button.disabled = true;
      if (status) status.textContent = "当前浏览器不支持听写";
    }
    return;
  }
  speechRecognition = new Recognition();
  speechRecognition.lang = "zh-CN";
  speechRecognition.continuous = true;
  speechRecognition.interimResults = true;
}

function toggleSpeech(module) {
  if (!speechRecognition) return;
  const button = module.querySelector(".speech-button");
  const status = module.querySelector(".speech-status");
  const transcript = module.querySelector(".voice-transcript");
  if (speechListening) {
    speechRecognition.stop();
    return;
  }
  speechRecognition.onresult = (event) => {
    let finalText = "";
    let interimText = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const text = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalText += text;
      else interimText += text;
    }
    if (finalText) transcript.value = `${transcript.value}${finalText}`.trim();
    status.textContent = interimText ? `识别中: ${interimText}` : "正在听写";
  };
  speechRecognition.onerror = () => {
    speechListening = false;
    button.textContent = "开始听写";
    status.textContent = "听写失败或权限被拒绝";
  };
  speechRecognition.onend = () => {
    speechListening = false;
    button.textContent = "开始听写";
    if (status.textContent === "正在听写") status.textContent = "听写已停止";
  };
  speechListening = true;
  button.textContent = "停止听写";
  status.textContent = "正在听写";
  speechRecognition.start();
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function readableFileText(file) {
  const lower = file.name.toLowerCase();
  const isTextLike = file.type.startsWith("text/") || lower.endsWith(".md") || lower.endsWith(".json") || lower.endsWith(".csv") || lower.endsWith(".txt") || lower.endsWith(".log");
  if (!isTextLike || file.size > 1024 * 1024) return Promise.resolve("");
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || "").slice(0, 20000));
    reader.onerror = () => resolve("");
    reader.readAsText(file);
  });
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function runRuntime(runtimeId) {
  normalizeLinks();
  redrawLinks();
  applyDirectTransfers();
  selectedRuntimeId = runtimeId;
  currentWorkflowName = workflowNameInput?.value.trim() || currentWorkflowName || "未保存流程";
  storeCurrentWorkflow();
  markSelectedRuntime();
  const connected = connectedModulesForRuntime(runtimeId);
  const llmModuleId = moduleIdsForRuntimePort(runtimeId, "llm").find((id) => getNode(id)?.dataset.nodeType === "llm")
    || connected.find((id) => getNode(id)?.dataset.nodeType === "llm");
  let textOutputIds = moduleIdsForRuntimePort(runtimeId, "output").filter((id) => getNode(id)?.dataset.nodeType === "output");
  const imageOutputIds = moduleIdsForRuntimePort(runtimeId, "image-out").filter((id) => getNode(id)?.dataset.nodeType === "image-out");
  const voiceOutputIds = moduleIdsForRuntimePort(runtimeId, "voice-out").filter((id) => getNode(id)?.dataset.nodeType === "voice-out");
  const savedFlowOutputIds = ["output", "image-out", "voice-out"]
    .flatMap((type) => moduleIdsForRuntimePort(runtimeId, type))
    .filter((id, index, ids) => getNode(id)?.dataset.nodeType === "saved-flow" && ids.indexOf(id) === index);
  const knowledgeIds = moduleIdsForRuntimePort(runtimeId, "knowledge").filter((id) => getNode(id)?.dataset.nodeType === "knowledge");
  const autoSkillIds = moduleIdsForRuntimePort(runtimeId, "auto-skill").filter((id) => getNode(id)?.dataset.nodeType === "auto-skill");
  const mysqlSkillIds = moduleIdsForRuntimePort(runtimeId, "mysql-skill").filter((id) => getNode(id)?.dataset.nodeType === "mysql-skill");
  const webSearchSkillIds = moduleIdsForRuntimePort(runtimeId, "web-search-skill").filter((id) => getNode(id)?.dataset.nodeType === "web-search-skill");
  const webScraperSkillIds = moduleIdsForRuntimePort(runtimeId, "web-scraper-skill").filter((id) => getNode(id)?.dataset.nodeType === "web-scraper-skill");
  const playwrightSkillIds = moduleIdsForRuntimePort(runtimeId, "playwright-skill").filter((id) => getNode(id)?.dataset.nodeType === "playwright-skill");
  const githubSkillIds = moduleIdsForRuntimePort(runtimeId, "github-skill").filter((id) => getNode(id)?.dataset.nodeType === "github-skill");
  const rssSkillIds = moduleIdsForRuntimePort(runtimeId, "rss-skill").filter((id) => getNode(id)?.dataset.nodeType === "rss-skill");
  const videoSkillIds = moduleIdsForRuntimePort(runtimeId, "video-skill").filter((id) => getNode(id)?.dataset.nodeType === "video-skill");
  const historySkillIds = moduleIdsForRuntimePort(runtimeId, "history-skill").filter((id) => getNode(id)?.dataset.nodeType === "history-skill");
  const demoReadinessSkillIds = moduleIdsForRuntimePort(runtimeId, "demo-readiness-skill").filter((id) => getNode(id)?.dataset.nodeType === "demo-readiness-skill");
  const documentWriteSkillIds = moduleIdsForRuntimePort(runtimeId, "document-write-skill").filter((id) => getNode(id)?.dataset.nodeType === "document-write-skill");
  const fileExportSkillIds = moduleIdsForRuntimePort(runtimeId, "file-export-skill").filter((id) => getNode(id)?.dataset.nodeType === "file-export-skill");
  const chartSkillIds = moduleIdsForRuntimePort(runtimeId, "chart-skill").filter((id) => getNode(id)?.dataset.nodeType === "chart-skill");
  const slackOutputIds = moduleIdsForRuntimePort(runtimeId, "slack").filter((id) => getNode(id)?.dataset.nodeType === "slack");
  let fileOutputIds = moduleIdsForRuntimePort(runtimeId, "file-output").filter((id) => getNode(id)?.dataset.nodeType === "file-output");
  const savedFlowAgentIds = ["chat", "image", "voice-in"]
    .flatMap((type) => moduleIdsForRuntimePort(runtimeId, type))
    .filter((id, index, ids) => getNode(id)?.dataset.nodeType === "saved-flow" && ids.indexOf(id) === index);
  if (mysqlSkillIds.length || webSearchSkillIds.length || webScraperSkillIds.length || playwrightSkillIds.length || githubSkillIds.length || rssSkillIds.length || videoSkillIds.length || demoReadinessSkillIds.length || documentWriteSkillIds.length || fileExportSkillIds.length || chartSkillIds.length) ensureRuntimeTextInput(runtimeId, { silent: true });
  const runtimeText = buildRuntimeText(runtimeId);
  const combinedText = runtimeText.text;
  const voiceInput = voiceInputForRuntime(runtimeId);
  const imageInput = imageInputForRuntime(runtimeId);
  const fileInput = fileInputForRuntime(runtimeId);
  const hasText = Boolean(combinedText);
  const hasVoice = Boolean(voiceInput?.transcript || voiceInput?.name);
  const hasImage = Boolean(imageInput?.dataUrl);
  const hasFile = Boolean(fileInput);
  if (chartSkillIds.length && !fileOutputIds.length) {
    fileOutputIds = ensureRuntimeFileOutput(runtimeId, { silent: true }).ids;
  }
  if ((mysqlSkillIds.length || webSearchSkillIds.length || webScraperSkillIds.length || playwrightSkillIds.length || githubSkillIds.length || rssSkillIds.length || videoSkillIds.length || demoReadinessSkillIds.length || documentWriteSkillIds.length || fileExportSkillIds.length || chartSkillIds.length) && !textOutputIds.length && !fileOutputIds.length) {
    textOutputIds = ensureRuntimeTextOutput(runtimeId, { silent: true }).ids;
  }
  const hasTextOutput = textOutputIds.length > 0;
  const hasImageOutput = imageOutputIds.length > 0;
  const hasVoiceOutput = voiceOutputIds.length > 0;
  const hasKnowledge = knowledgeIds.length > 0;
  const hasAutoSkill = autoSkillIds.length > 0;
  const hasMysqlSkill = mysqlSkillIds.length > 0;
  const hasWebSearchSkill = webSearchSkillIds.length > 0;
  const hasWebScraperSkill = webScraperSkillIds.length > 0;
  const hasPlaywrightSkill = playwrightSkillIds.length > 0;
  const hasGithubSkill = githubSkillIds.length > 0;
  const hasRssSkill = rssSkillIds.length > 0;
  const hasVideoSkill = videoSkillIds.length > 0;
  const hasHistorySkill = historySkillIds.length > 0;
  const hasDemoReadinessSkill = demoReadinessSkillIds.length > 0;
  const hasDocumentWriteSkill = documentWriteSkillIds.length > 0;
  const hasFileExportSkill = fileExportSkillIds.length > 0;
  const hasChartSkill = chartSkillIds.length > 0;
  const hasSavedFlowAgent = savedFlowAgentIds.length > 0;
  const mysqlSql = mysqlSqlForRuntime(runtimeId);
  const mysqlAllowWrite = mysqlAllowWriteForRuntime(runtimeId);
  const forceSkillCall = forceSkillCallForRuntime(runtimeId);
  const historyUseContext = historyUseContextForRuntime(runtimeId);
  const historyRecordRun = historyRecordRunForRuntime(runtimeId);
  const canRunMysqlDirect = hasMysqlSkill && Boolean(mysqlSql || combinedText);
  const canRunWebSearchDirect = hasWebSearchSkill && Boolean(combinedText);
  const canRunWebScraperDirect = hasWebScraperSkill && Boolean(combinedText);
  const playwrightPayload = playwrightForRuntime(runtimeId);
  const canRunPlaywrightDirect = hasPlaywrightSkill && Boolean(combinedText || playwrightPayload.url);
  const canRunGithubDirect = hasGithubSkill && Boolean(combinedText);
  const canRunRssDirect = hasRssSkill && Boolean(combinedText);
  const canRunVideoDirect = hasVideoSkill && Boolean(combinedText);
  const canRunDemoReadinessDirect = hasDemoReadinessSkill;
  const documentWritePayload = documentWriteForRuntime(runtimeId);
  const canRunDocumentWriteDirect = hasDocumentWriteSkill && Boolean(documentWritePayload.path || documentWritePayload.content || documentWritePayload.excelRows || documentWritePayload.excelCell || combinedText);
  const fileExportPayload = fileExportForRuntime(runtimeId);
  const chartPayload = chartForRuntime(runtimeId);
  const hasSlackOutput = slackOutputIds.length > 0;
  const hasFileOutput = fileOutputIds.length > 0;
  const shouldExportFile = hasFileExportSkill || (hasFileOutput && !hasChartSkill);
  const canRunFileExportDirect = shouldExportFile && Boolean(combinedText);
  const canRunChartDirect = hasChartSkill && Boolean(combinedText || hasFile);
  const hasSavedFlowDirectOutput = savedFlowAgentIds.some((id) => hasDirectOutputSink(id));
  const hasSavedFlowOutput = savedFlowOutputIds.some((id) => hasSavedFlowConsumer(id));

  if (!llmModuleId && !canRunMysqlDirect && !canRunWebSearchDirect && !canRunWebScraperDirect && !canRunPlaywrightDirect && !canRunGithubDirect && !canRunRssDirect && !canRunVideoDirect && !canRunDemoReadinessDirect && !canRunDocumentWriteDirect && !canRunFileExportDirect && !canRunChartDirect && !hasSavedFlowAgent) {
    showRuntimeError(runtimeId, "请先把一个 LLM 模块连接到当前 Agent Runtime 的 LLM 端口。", textOutputIds);
    return false;
  }
  if (!hasText && !hasVoice && !hasImage && !hasFile && !hasKnowledge && !hasAutoSkill && !hasMysqlSkill && !hasWebSearchSkill && !hasWebScraperSkill && !hasPlaywrightSkill && !hasGithubSkill && !hasRssSkill && !hasVideoSkill && !hasHistorySkill && !hasDemoReadinessSkill && !hasDocumentWriteSkill && !hasFileExportSkill && !hasChartSkill && !hasSavedFlowAgent) {
    showRuntimeError(runtimeId, "请至少连接一个输入模块到当前 Agent Runtime。", textOutputIds);
    return false;
  }
  if (!hasTextOutput && !hasImageOutput && !hasVoiceOutput && !hasSlackOutput && !hasFileOutput && !hasSavedFlowDirectOutput && !hasSavedFlowOutput) {
    showRuntimeError(runtimeId, "请至少连接一个输出模块到当前 Agent Runtime。", textOutputIds);
    return false;
  }

  const provider = hasPlaywrightSkill ? "playwright-browser" : llmModuleId ? selectedProvider(llmModuleId) : hasDemoReadinessSkill ? "demo-readiness" : hasDocumentWriteSkill ? "document-write" : hasChartSkill ? "chart-skill" : hasMysqlSkill ? "mysql-skill" : hasGithubSkill ? "github-code" : hasVideoSkill ? "video-subtitle" : hasRssSkill ? "rss" : hasWebScraperSkill ? "web-scraper" : hasWebSearchSkill ? "web-search" : "file-export";
  const model = hasPlaywrightSkill ? "playwright-chromium" : llmModuleId ? selectedModel(llmModuleId) : hasDemoReadinessSkill ? "local-readiness-check" : hasDocumentWriteSkill ? "local-file-writer" : hasChartSkill ? "python-matplotlib" : hasMysqlSkill ? "mysql-skill" : hasGithubSkill ? "github-code" : hasVideoSkill ? "yt-dlp" : hasRssSkill ? "rss-feed" : hasWebScraperSkill ? "local-http-extractor" : hasWebSearchSkill ? "web-search" : "local-file-exporter";
  setRuntimeStatus("运行中", `${runtimeInputSummary(runtimeText)} · 调用 ${model}`, runtimeId);
  if (hasTextOutput) setOutputText("", textOutputIds);
  if (hasImageOutput) renderImageOutput([], imageOutputIds);
  if (hasVoiceOutput) setVoiceOutputText("", voiceOutputIds);
  if (hasFileOutput) renderFileOutput([], fileOutputIds);

  const runtimeSavedFlowPayload = normalizeSavedWorkflowPayload({
    text: combinedText,
    images: hasImage ? [imageInput.dataUrl] : [],
    file: hasFile ? fileInput : null,
    audio: hasVoice
      ? { name: voiceInput.name || null, mime_type: voiceInput.mime_type || "audio/webm", size: voiceInput.size || null, transcript: voiceInput.transcript || "" }
      : null,
    useKnowledge: hasKnowledge,
    mediaTypes: [
      hasText ? "text" : "",
      hasImage ? "image" : "",
      hasVoice ? "voice" : "",
      hasFile ? "file" : "",
      hasKnowledge ? "knowledge" : "",
    ].filter(Boolean),
  });

  if (hasSavedFlowAgent) {
    const outputs = [];
    const outputImages = [];
    for (const savedFlowId of savedFlowAgentIds) {
      const ok = await runSavedWorkflowAgent(savedFlowId, runtimeSavedFlowPayload, { invokedByRuntimeId: runtimeId, silent: true });
      if (!ok) {
        showRuntimeError(runtimeId, `保存流程 ${nodeLabel(savedFlowId)} 运行失败。`, textOutputIds);
        return false;
      }
      const savedFlowNode = getNode(savedFlowId);
      const text = savedFlowNode?.dataset.workflowOutputText?.trim() || "";
      if (text) outputs.push(`[${nodeLabel(savedFlowId)}]\n${text}`);
      outputImages.push(...(parseJsonDataset(savedFlowNode?.dataset.workflowOutputImages) || []));
    }
    const outputText = outputs.join("\n\n");
    if (hasTextOutput) setOutputText(outputText || "保存流程没有返回文本。", textOutputIds);
    if (hasImageOutput) renderImageOutput(outputImages, imageOutputIds);
    if (hasVoiceOutput) {
      setVoiceOutputText(outputText || "", voiceOutputIds);
      for (const id of voiceOutputIds) speakText(outputText || "", getNode(id));
    }
    setRuntimeStatus("运行完成", `已调用 ${savedFlowAgentIds.length} 个保存流程 agent`, runtimeId);
    saveCanvasState();
    return true;
  }

  const onlySavedFlowOutput = hasSavedFlowOutput && !hasTextOutput && !hasImageOutput && !hasVoiceOutput && !hasSlackOutput && !hasMysqlSkill;
  if (onlySavedFlowOutput) {
    for (const savedFlowId of savedFlowOutputIds) {
      const ok = await runSavedWorkflowAgent(savedFlowId, runtimeSavedFlowPayload, { invokedByRuntimeId: runtimeId, silent: true });
      if (!ok) {
        showRuntimeError(runtimeId, `保存流程 ${nodeLabel(savedFlowId)} 运行失败。`, textOutputIds);
        return false;
      }
    }
    setRuntimeStatus("运行完成", `已直接调用 ${savedFlowOutputIds.length} 个保存流程 agent`, runtimeId);
    saveCanvasState();
    return true;
  }

  try {
    const controller = new AbortController();
    const clientRunId = createClientRunId(runtimeId);
    activeRunController = controller;
    activeRunClientId = clientRunId;
    const response = await fetch("/api/run", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_run_id: clientRunId,
        text: hasText ? combinedText : "",
        provider,
        model,
        runtime_id: runtimeId,
        workflow_id: currentWorkflowId,
        workflow_name: currentWorkflowName,
        connected_modules: connected,
        use_knowledge_base: hasKnowledge,
        use_auto_skill: hasAutoSkill,
        use_mysql_skill: hasMysqlSkill,
        use_web_search_skill: hasWebSearchSkill,
        use_web_scraper_skill: hasWebScraperSkill,
        use_playwright_skill: hasPlaywrightSkill,
        use_github_skill: hasGithubSkill,
        use_rss_skill: hasRssSkill,
        use_video_skill: hasVideoSkill,
        use_demo_readiness_skill: hasDemoReadinessSkill,
        use_document_write_skill: hasDocumentWriteSkill,
        use_file_export_skill: shouldExportFile,
        use_chart_skill: hasChartSkill,
        use_history_skill: hasHistorySkill,
        force_skill_call: forceSkillCall,
        history_use_context: historyUseContext,
        history_record_run: historyRecordRun,
        mysql_sql: mysqlSql,
        mysql_allow_write: mysqlAllowWrite,
        document_action: documentWritePayload.action,
        document_path: documentWritePayload.path,
        document_content: documentWritePayload.content,
        document_excel_rows: documentWritePayload.excelRows,
        document_excel_cell: documentWritePayload.excelCell,
        document_excel_value: documentWritePayload.excelValue,
        playwright_url: playwrightPayload.url,
        playwright_action: playwrightPayload.action,
        playwright_selector: playwrightPayload.selector,
        playwright_save_screenshot: playwrightPayload.saveScreenshot,
        export_file_format: fileExportPayload.format,
        export_file_path: fileExportPayload.path,
        chart_type: chartPayload.type,
        chart_title: chartPayload.title,
        chart_file_path: chartPayload.path,
        send_to_slack: hasSlackOutput,
        slack_channel: slackChannelForRuntime(runtimeId),
        image_data_url: hasImage ? imageInput.dataUrl : null,
        image_name: hasImage ? imageInput.name : null,
        file: hasFile ? fileInput : null,
        audio: hasVoice
          ? { name: voiceInput.name || null, mime_type: voiceInput.mime_type || "audio/webm", size: voiceInput.size || null, transcript: voiceInput.transcript || "" }
          : null,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "运行失败");
    const outputText = data.output || "";
    if (hasTextOutput) setOutputText(outputText || "模型没有返回文本。", textOutputIds);
    if (hasTextOutput) setOutputCitations(citationsFromRuntime(data.runtime), textOutputIds);
    if (hasImageOutput) renderImageOutput(data.output_images || [], imageOutputIds, data.output_files || []);
    if (hasFileOutput) renderFileOutput(data.output_files || [], fileOutputIds);
    feedSavedWorkflowOutputsFromRuntime(runtimeId, { text: outputText, images: data.output_images || [] });
    if (hasSlackOutput) setSlackStatus(slackOutputIds, slackStatusFromRuntime(data.runtime));
    setRuntimeStatus("运行完成", `${data.runtime.model} · ${data.runtime.steps.length} steps`, runtimeId);
    if (hasVoiceOutput) {
      setVoiceOutputText(data.output || "", voiceOutputIds);
      for (const id of voiceOutputIds) speakText(data.output || "", getNode(id));
    }
    saveCanvasState();
    if (hasHistorySkill && historyRecordRun) renderHistoryRecords();
    return true;
  } catch (error) {
    if (error.name === "AbortError") {
      setRuntimeStatus("已停止", "用户停止了当前运行", runtimeId);
      if (hasTextOutput) setOutputText("已停止", textOutputIds);
      setHint("已停止当前运行。");
      return false;
    }
    setRuntimeStatus("运行失败", error.message, runtimeId);
    showRuntimeError(runtimeId, error.message, textOutputIds);
    return false;
  } finally {
    activeRunController = null;
    activeRunClientId = "";
  }
}

async function runSavedWorkflowAgent(nodeId, overridePayload = null, options = {}) {
  normalizeLinks();
  if (!overridePayload) applyDirectTransfers();
  const node = getNode(nodeId);
  if (!node || node.dataset.nodeType !== "saved-flow") return false;
  const workflow = loadSavedWorkflows().find((candidate) => candidate.id === node.dataset.savedWorkflowId);
  if (!workflow?.state) {
    updateSavedWorkflowStatus(node, "运行失败：找不到保存的 workflow。");
    setHint("保存流程已失效：找不到原始 workflow。");
    return false;
  }

  const inputPayload = normalizeSavedWorkflowPayload(overridePayload || savedWorkflowInputPayload(node));
  setSavedWorkflowInputPayload(node, inputPayload);
  const runtimeIds = savedStateRuntimeIds(workflow.state);
  updateSavedWorkflowStatus(node, `运行中：${workflow.name}`);

  if (!runtimeIds.length) {
    setSavedWorkflowOutputPayload(node, {
      text: inputPayload.text,
      images: inputPayload.images,
      file: inputPayload.file,
    });
    setHint(`保存流程「${workflow.name}」没有内部 Runtime，已按输入直通输出。`);
    saveCanvasState();
    return true;
  }

  let currentPayload = inputPayload;
  let lastRuntime = null;
  try {
    for (const runtimeId of runtimeIds) {
      if (executionStopRequested) return false;
      const request = buildSavedWorkflowRuntimeRequest(workflow, runtimeId, currentPayload, nodeId);
      if (!request.canRun) {
        updateSavedWorkflowStatus(node, `运行失败：${request.error}`);
        setHint(request.error);
        return false;
      }
      const data = await postRuntimeRequest(request.payload);
      lastRuntime = data.runtime;
      currentPayload = normalizeSavedWorkflowPayload({
        text: data.output || currentPayload.text,
        images: data.output_images?.length ? data.output_images : currentPayload.images,
        file: currentPayload.file,
        audio: currentPayload.audio,
        useKnowledge: currentPayload.useKnowledge,
        mediaTypes: currentPayload.mediaTypes,
      });
    }
    setSavedWorkflowOutputPayload(node, {
      text: currentPayload.text || "",
      images: currentPayload.images || [],
      file: currentPayload.file || null,
    });
    const model = lastRuntime?.model || "workflow";
    updateSavedWorkflowStatus(node, `运行完成：${model}`);
    if (!options.silent) setHint(`保存流程「${workflow.name}」已运行完成，输出已传递到相连模块。`);
    saveCanvasState();
    return true;
  } catch (error) {
    if (error.name === "AbortError") {
      updateSavedWorkflowStatus(node, "已停止。");
      setHint("已停止当前保存流程。");
      return false;
    }
    updateSavedWorkflowStatus(node, `运行失败：${error.message}`);
    setHint(`保存流程运行失败：${error.message}`);
    return false;
  }
}

function normalizeSavedWorkflowPayload(payload = {}) {
  return {
    text: String(payload.text || "").trim(),
    images: Array.isArray(payload.images) ? payload.images.filter(Boolean) : [],
    file: payload.file || null,
    audio: payload.audio || null,
    useKnowledge: Boolean(payload.useKnowledge),
    mediaTypes: Array.isArray(payload.mediaTypes) ? payload.mediaTypes.filter(Boolean) : [],
  };
}

function savedStateRuntimeIds(state) {
  return Object.entries(state?.nodes || {})
    .map(([id, nodeData]) => ({ id, node: stateNodeElement(nodeData), nodeData }))
    .filter((entry) => entry.node?.dataset.nodeType === "runtime")
    .sort((a, b) => stateNodeOrderValue(a.nodeData, a.node) - stateNodeOrderValue(b.nodeData, b.node))
    .map((entry) => entry.id);
}

function buildSavedWorkflowRuntimeRequest(workflow, runtimeId, inputPayload, externalNodeId, options = {}) {
  const state = workflow.state || {};
  const connected = stateConnectedModulesForRuntime(state, runtimeId);
  const llmModuleId = stateModuleIdsForRuntimePort(state, runtimeId, "llm")
    .find((id) => stateNodeType(state, id) === "llm");
  const knowledgeIds = stateModuleIdsForRuntimePort(state, runtimeId, "knowledge").filter((id) => stateNodeType(state, id) === "knowledge");
  const autoSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "auto-skill").filter((id) => stateNodeType(state, id) === "auto-skill");
  const mysqlSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "mysql-skill").filter((id) => stateNodeType(state, id) === "mysql-skill");
  const webSearchSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "web-search-skill").filter((id) => stateNodeType(state, id) === "web-search-skill");
  const webScraperSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "web-scraper-skill").filter((id) => stateNodeType(state, id) === "web-scraper-skill");
  const playwrightSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "playwright-skill").filter((id) => stateNodeType(state, id) === "playwright-skill");
  const githubSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "github-skill").filter((id) => stateNodeType(state, id) === "github-skill");
  const rssSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "rss-skill").filter((id) => stateNodeType(state, id) === "rss-skill");
  const videoSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "video-skill").filter((id) => stateNodeType(state, id) === "video-skill");
  const historySkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "history-skill").filter((id) => stateNodeType(state, id) === "history-skill");
  const demoReadinessSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "demo-readiness-skill").filter((id) => stateNodeType(state, id) === "demo-readiness-skill");
  const documentWriteSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "document-write-skill").filter((id) => stateNodeType(state, id) === "document-write-skill");
  const fileExportSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "file-export-skill").filter((id) => stateNodeType(state, id) === "file-export-skill");
  const chartSkillIds = stateModuleIdsForRuntimePort(state, runtimeId, "chart-skill").filter((id) => stateNodeType(state, id) === "chart-skill");
  const slackIds = stateModuleIdsForRuntimePort(state, runtimeId, "slack").filter((id) => stateNodeType(state, id) === "slack");
  const fileOutputIds = stateModuleIdsForRuntimePort(state, runtimeId, "file-output").filter((id) => stateNodeType(state, id) === "file-output");
  const internalText = stateChatTextsForRuntime(state, runtimeId);
  const text = composeSavedWorkflowText(inputPayload.text, internalText);
  const mysqlSql = stateMysqlSqlForRuntime(state, runtimeId);
  const documentWrite = stateDocumentWriteForRuntime(state, runtimeId);
  const fileExport = stateFileExportForRuntime(state, runtimeId);
  const chart = stateChartForRuntime(state, runtimeId);
  const outputPathOverride = String(options.outputPath || "").trim();
  const exportFilePath = outputPathOverride || fileExport.path;
  const chartFilePath = outputPathOverride || chart.path;
  const playwright = statePlaywrightForRuntime(state, runtimeId);
  const canRunMysqlDirect = mysqlSkillIds.length && Boolean(mysqlSql || text);
  const canRunWebSearchDirect = webSearchSkillIds.length && Boolean(text);
  const canRunWebScraperDirect = webScraperSkillIds.length && Boolean(text);
  const canRunPlaywrightDirect = playwrightSkillIds.length && Boolean(text || playwright.url);
  const canRunGithubDirect = githubSkillIds.length && Boolean(text);
  const canRunRssDirect = rssSkillIds.length && Boolean(text);
  const canRunVideoDirect = videoSkillIds.length && Boolean(text);
  const canRunDemoReadinessDirect = demoReadinessSkillIds.length > 0;
  const canRunDocumentWriteDirect = documentWriteSkillIds.length && Boolean(documentWrite.path || documentWrite.content || documentWrite.excelRows || documentWrite.excelCell || text);
  const shouldExportFile = fileExportSkillIds.length > 0 || (fileOutputIds.length > 0 && !chartSkillIds.length) || Boolean(outputPathOverride && !chartSkillIds.length);
  const canRunFileExportDirect = shouldExportFile && Boolean(text);
  const canRunChartDirect = chartSkillIds.length && Boolean(text || inputPayload.file);
  if (!llmModuleId && !canRunMysqlDirect && !canRunWebSearchDirect && !canRunWebScraperDirect && !canRunPlaywrightDirect && !canRunGithubDirect && !canRunRssDirect && !canRunVideoDirect && !canRunDemoReadinessDirect && !canRunDocumentWriteDirect && !canRunFileExportDirect && !canRunChartDirect) {
    return { canRun: false, error: `保存流程「${workflow.name}」里的 ${runtimeId} 没有 LLM，也没有可直接执行的 Skill。` };
  }
  const provider = llmModuleId ? stateSelectedProvider(state, llmModuleId) : demoReadinessSkillIds.length ? "demo-readiness" : documentWriteSkillIds.length ? "document-write" : chartSkillIds.length ? "chart-skill" : mysqlSkillIds.length ? "mysql-skill" : githubSkillIds.length ? "github-code" : videoSkillIds.length ? "video-subtitle" : rssSkillIds.length ? "rss" : playwrightSkillIds.length ? "playwright-browser" : webScraperSkillIds.length ? "web-scraper" : webSearchSkillIds.length ? "web-search" : "file-export";
  const model = llmModuleId ? stateSelectedModel(state, llmModuleId, provider) : demoReadinessSkillIds.length ? "local-readiness-check" : documentWriteSkillIds.length ? "local-file-writer" : chartSkillIds.length ? "python-matplotlib" : mysqlSkillIds.length ? "mysql-skill" : githubSkillIds.length ? "github-code" : videoSkillIds.length ? "yt-dlp" : rssSkillIds.length ? "rss-feed" : playwrightSkillIds.length ? "playwright-chromium" : webScraperSkillIds.length ? "local-http-extractor" : webSearchSkillIds.length ? "web-search" : "local-file-exporter";
  const audioTranscript = inputPayload.audio?.transcript || (inputPayload.mediaTypes.includes("voice") ? inputPayload.text : "");
  return {
    canRun: true,
    payload: {
      text,
      provider,
      model,
      runtime_id: `${externalNodeId}:${runtimeId}`,
      workflow_id: options.workflowId || currentWorkflowId,
      workflow_name: options.workflowName || currentWorkflowName,
      connected_modules: connected,
      use_knowledge_base: inputPayload.useKnowledge || knowledgeIds.length > 0,
      use_auto_skill: autoSkillIds.length > 0,
      use_mysql_skill: mysqlSkillIds.length > 0,
      use_web_search_skill: webSearchSkillIds.length > 0,
      use_web_scraper_skill: webScraperSkillIds.length > 0,
      use_playwright_skill: playwrightSkillIds.length > 0,
      use_github_skill: githubSkillIds.length > 0,
      use_rss_skill: rssSkillIds.length > 0,
      use_video_skill: videoSkillIds.length > 0,
      use_demo_readiness_skill: demoReadinessSkillIds.length > 0,
      use_document_write_skill: documentWriteSkillIds.length > 0,
      use_file_export_skill: shouldExportFile,
      use_chart_skill: chartSkillIds.length > 0,
      use_history_skill: historySkillIds.length > 0,
      force_skill_call: stateForceSkillCallForRuntime(state, runtimeId),
      history_use_context: stateHistoryUseContextForRuntime(state, runtimeId),
      history_record_run: stateHistoryRecordRunForRuntime(state, runtimeId),
      mysql_sql: mysqlSql,
      mysql_allow_write: stateMysqlAllowWriteForRuntime(state, runtimeId),
      document_action: documentWrite.action,
      document_path: documentWrite.path,
      document_content: documentWrite.content,
      document_excel_rows: documentWrite.excelRows,
      document_excel_cell: documentWrite.excelCell,
      document_excel_value: documentWrite.excelValue,
      playwright_url: playwright.url,
      playwright_action: playwright.action,
      playwright_selector: playwright.selector,
      playwright_save_screenshot: playwright.saveScreenshot,
      export_file_format: inferExportFormat(exportFilePath) || fileExport.format,
      export_file_path: exportFilePath,
      chart_type: chart.type,
      chart_title: chart.title,
      chart_file_path: chartFilePath,
      send_to_slack: slackIds.length > 0,
      slack_channel: stateSlackChannelForRuntime(state, runtimeId),
      image_data_url: inputPayload.images[0] || null,
      image_name: inputPayload.images[0] ? "workflow-image-input" : null,
      file: inputPayload.file || null,
      audio: inputPayload.audio || (audioTranscript
        ? { name: null, mime_type: "audio/webm", size: null, transcript: audioTranscript }
        : null),
    },
  };
}

function composeSavedWorkflowText(externalText, internalTexts) {
  const usefulInternalTexts = internalTexts.filter((text) => text && text !== "测试链接");
  if (externalText && usefulInternalTexts.length) {
    return [`保存流程输入:\n${externalText}`, `保存流程内部指令:\n${usefulInternalTexts.join("\n\n")}`].join("\n\n");
  }
  return externalText || usefulInternalTexts.join("\n\n");
}

async function postRuntimeRequest(payload) {
  const controller = new AbortController();
  const clientRunId = payload.client_run_id || createClientRunId(payload.runtime_id || payload.workflow_id || "workflow");
  const requestPayload = { ...payload, client_run_id: clientRunId };
  activeRunController = controller;
  activeRunClientId = clientRunId;
  try {
    const response = await fetch("/api/run", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestPayload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "运行失败");
    return data;
  } finally {
    if (activeRunController === controller) activeRunController = null;
    if (activeRunClientId === clientRunId) activeRunClientId = "";
  }
}

function stateConnectedModulesForRuntime(state, runtimeId) {
  return [...new Set((state?.links || [])
    .filter((link) => !isDirectLink(link) && link.runtimeId === runtimeId)
    .map((link) => link.moduleId)
    .filter(Boolean))];
}

function stateModuleIdsForRuntimePort(state, runtimeId, inputType) {
  return [...new Set((state?.links || [])
    .filter((link) => !isDirectLink(link) && link.runtimeId === runtimeId && runtimeAcceptFromPortId(link.runtimePort) === inputType)
    .map((link) => link.moduleId)
    .filter(Boolean))];
}

function stateNodeType(state, nodeId) {
  return stateNodeElement(state?.nodes?.[nodeId])?.dataset.nodeType || "";
}

function stateNodeElement(nodeData) {
  if (!nodeData?.html) return null;
  const wrapper = document.createElement("div");
  wrapper.innerHTML = nodeData.html.trim();
  return wrapper.firstElementChild;
}

function stateNodeOrderValue(nodeData, node) {
  const left = parseFloat(nodeData?.left || node?.style.left || "0");
  const top = parseFloat(nodeData?.top || node?.style.top || "0");
  return left * 10000 + top;
}

function runtimeAcceptFromPortId(portId) {
  return String(portId || "").split(":").slice(1).join(":");
}

function stateSelectedProvider(state, moduleId) {
  return stateNodeElement(state?.nodes?.[moduleId])?.dataset.provider || "openai_compatible";
}

function stateSelectedModel(state, moduleId, provider) {
  const node = stateNodeElement(state?.nodes?.[moduleId]);
  const select = node?.querySelector(".model-select");
  const selected = select?.querySelector("option:checked")?.value || select?.value?.trim();
  return selected || (provider === "google" ? googleDefaultModel : localDefaultModel);
}

function stateTextareaValue(state, moduleId, selector) {
  const node = stateNodeElement(state?.nodes?.[moduleId]);
  return node?.querySelector(selector)?.value.trim() || "";
}

function stateCheckboxChecked(state, moduleId, selector, fallback = false) {
  const node = stateNodeElement(state?.nodes?.[moduleId]);
  const checkbox = node?.querySelector(selector);
  return checkbox ? checkbox.checked : fallback;
}

function stateInputValue(state, moduleId, selector) {
  const node = stateNodeElement(state?.nodes?.[moduleId]);
  return node?.querySelector(selector)?.value.trim() || "";
}

function stateSelectValue(state, moduleId, selector) {
  const node = stateNodeElement(state?.nodes?.[moduleId]);
  const select = node?.querySelector(selector);
  return select?.querySelector("option:checked")?.value || select?.value || "";
}

function stateChatTextsForRuntime(state, runtimeId) {
  return stateModuleIdsForRuntimePort(state, runtimeId, "chat")
    .filter((id) => stateNodeType(state, id) === "chat")
    .map((id) => stateTextareaValue(state, id, ".text-input, #textInput"))
    .filter(Boolean);
}

function stateMysqlSqlForRuntime(state, runtimeId) {
  return stateModuleIdsForRuntimePort(state, runtimeId, "mysql-skill")
    .map((id) => stateTextareaValue(state, id, ".mysql-sql-input"))
    .filter(Boolean)
    .join("\n\n");
}

function stateMysqlAllowWriteForRuntime(state, runtimeId) {
  return stateModuleIdsForRuntimePort(state, runtimeId, "mysql-skill")
    .some((id) => stateCheckboxChecked(state, id, ".mysql-write-input"));
}

function stateDocumentWriteForRuntime(state, runtimeId) {
  const id = stateModuleIdsForRuntimePort(state, runtimeId, "document-write-skill")
    .find((moduleId) => stateNodeType(state, moduleId) === "document-write-skill");
  return {
    action: stateSelectValue(state, id, ".document-action-input") || "write",
    path: stateInputValue(state, id, ".document-path-input") || "",
    content: stateTextareaValue(state, id, ".document-content-input") || "",
    excelRows: stateTextareaValue(state, id, ".document-excel-rows-input") || "",
    excelCell: stateInputValue(state, id, ".document-excel-cell-input") || "",
    excelValue: stateInputValue(state, id, ".document-excel-value-input") || "",
  };
}

function stateFileExportForRuntime(state, runtimeId) {
  const id = stateModuleIdsForRuntimePort(state, runtimeId, "file-export-skill")
    .find((moduleId) => stateNodeType(state, moduleId) === "file-export-skill");
  const skillFormat = stateSelectValue(state, id, ".file-export-format-input") || "txt";
  const outputPath = stateFileOutputPathForRuntime(state, runtimeId);
  const skillPath = stateInputValue(state, id, ".file-export-path-input") || "";
  const path = outputPath || skillPath;
  return {
    format: inferExportFormat(path) || skillFormat,
    path,
  };
}

function stateChartForRuntime(state, runtimeId) {
  const id = stateModuleIdsForRuntimePort(state, runtimeId, "chart-skill")
    .find((moduleId) => stateNodeType(state, moduleId) === "chart-skill");
  return {
    type: stateSelectValue(state, id, ".chart-type-input") || "auto",
    title: stateInputValue(state, id, ".chart-title-input") || "",
    path: stateFileOutputPathForRuntime(state, runtimeId),
  };
}

function statePlaywrightForRuntime(state, runtimeId) {
  const id = stateModuleIdsForRuntimePort(state, runtimeId, "playwright-skill")
    .find((moduleId) => stateNodeType(state, moduleId) === "playwright-skill");
  return {
    url: stateInputValue(state, id, ".playwright-url-input") || "",
    action: stateSelectValue(state, id, ".playwright-action-input") || "ui_check",
    selector: stateInputValue(state, id, ".playwright-selector-input") || "",
    saveScreenshot: stateCheckboxChecked(state, id, ".playwright-screenshot-input", true),
  };
}

function stateFileOutputPathForRuntime(state, runtimeId) {
  return stateModuleIdsForRuntimePort(state, runtimeId, "file-output")
    .map((id) => stateInputValue(state, id, ".file-output-path-input") || "")
    .find(Boolean) || "";
}

function stateForceSkillCallForRuntime(state, runtimeId) {
  return stateModuleIdsForRuntimePort(state, runtimeId, "auto-skill")
    .some((id) => stateCheckboxChecked(state, id, ".force-skill-input"));
}

function stateHistoryUseContextForRuntime(state, runtimeId) {
  const modules = stateModuleIdsForRuntimePort(state, runtimeId, "history-skill");
  if (!modules.length) return false;
  return modules.some((id) => stateCheckboxChecked(state, id, ".history-context-input", true));
}

function stateHistoryRecordRunForRuntime(state, runtimeId) {
  const modules = stateModuleIdsForRuntimePort(state, runtimeId, "history-skill");
  if (!modules.length) return false;
  return modules.some((id) => stateCheckboxChecked(state, id, ".history-record-input", true));
}

function stateSlackChannelForRuntime(state, runtimeId) {
  const slackId = stateModuleIdsForRuntimePort(state, runtimeId, "slack").find((id) => stateNodeType(state, id) === "slack");
  return stateInputValue(state, slackId, ".slack-channel-input") || slackChannel;
}

async function runAgent() {
  await runNextStep();
}

async function runNextStep() {
  if (executionRunning) return;
  executionStopRequested = false;
  prepareExecutionPlan();
  if (!executionPlan.length) return setHint("画布上还没有可运行的 Runtime 或保存流程。");
  if (executionCursor >= executionPlan.length) {
    prepareExecutionPlan({ reset: true });
  }

  const nodeId = executionPlan[executionCursor];
  if (!nodeId) return;
  executionHistory.push(captureExecutionSnapshot());
  executionRunning = true;
  setExecutionButtonsDisabled(true);
  setHint(`正在运行第 ${executionCursor + 1}/${executionPlan.length} 步：${nodeLabel(nodeId)}`);
  const ok = await runExecutionNode(nodeId);
  executionRunning = false;
  if (ok) {
    executionCursor += 1;
    setHint(executionCursor >= executionPlan.length ? "流程已全部运行完成。" : `已完成 ${nodeLabel(nodeId)}，下一步将运行 ${nodeLabel(executionPlan[executionCursor])}。`);
  } else {
    executionHistory.pop();
  }
  setExecutionButtonsDisabled(false);
  updateExecutionControls();
}

async function runAllSteps() {
  if (executionRunning) return;
  executionStopRequested = false;
  prepareExecutionPlan();
  if (!executionPlan.length) return setHint("画布上还没有可运行的 Runtime 或保存流程。");
  if (executionCursor >= executionPlan.length) prepareExecutionPlan({ reset: true });
  executionRunning = true;
  setExecutionButtonsDisabled(true);
  while (executionCursor < executionPlan.length) {
    if (executionStopRequested) break;
    const nodeId = executionPlan[executionCursor];
    executionHistory.push(captureExecutionSnapshot());
    setHint(`正在运行第 ${executionCursor + 1}/${executionPlan.length} 步：${nodeLabel(nodeId)}`);
    const ok = await runExecutionNode(nodeId);
    if (!ok) {
      executionHistory.pop();
      break;
    }
    executionCursor += 1;
  }
  executionRunning = false;
  setExecutionButtonsDisabled(false);
  updateExecutionControls();
  if (executionCursor >= executionPlan.length) setHint("流程已全部运行完成。");
}

async function runExecutionNode(nodeId) {
  const node = getNode(nodeId);
  if (!node) return false;
  if (node.dataset.nodeType === "saved-flow") return runSavedWorkflowAgent(nodeId);
  return runRuntime(nodeId);
}

function stopExecution() {
  if (!executionRunning && !activeRunController) return;
  executionStopRequested = true;
  const runId = activeRunClientId;
  if (runId) {
    fetch("/api/run/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_run_id: runId }),
      keepalive: true,
    }).catch(() => {});
  }
  activeRunController?.abort();
  setHint(runId ? "正在停止当前运行，后端已收到取消请求..." : "正在停止当前运行...");
}

function stepBack() {
  if (executionRunning) return;
  const snapshot = executionHistory.pop();
  if (!snapshot) return setHint("没有可退回的上一步。");
  restoreExecutionSnapshot(snapshot);
  setHint(`已退回到第 ${executionCursor}/${executionPlan.length} 步。`);
  updateExecutionControls();
}

function prepareExecutionPlan({ reset = false } = {}) {
  normalizeLinks();
  const signature = executionPlanSignature();
  if (reset || signature !== executionSignature || !executionPlan.length) {
    executionPlan = buildRuntimeExecutionPlan();
    executionCursor = 0;
    executionHistory = [];
    executionSignature = signature;
  }
  updateExecutionControls();
}

function buildRuntimeExecutionPlan() {
  const runtimeIds = [...canvas.querySelectorAll("[data-node-type='runtime']")]
    .map((node) => node.dataset.nodeId)
    .filter(Boolean);
  const savedFlowIds = [...canvas.querySelectorAll("[data-node-type='saved-flow']")]
    .map((node) => node.dataset.nodeId)
    .filter((id) => id && savedFlowRunsIndependently(id));
  const executableIds = [...runtimeIds, ...savedFlowIds].sort((a, b) => runtimeOrderValue(a) - runtimeOrderValue(b));
  const edges = runtimeDependencyEdges(executableIds);
  const indegree = new Map(executableIds.map((id) => [id, 0]));
  for (const targets of edges.values()) {
    for (const target of targets) indegree.set(target, (indegree.get(target) || 0) + 1);
  }

  const result = [];
  const queue = executableIds.filter((id) => indegree.get(id) === 0);
  while (queue.length) {
    queue.sort((a, b) => runtimeOrderValue(a) - runtimeOrderValue(b));
    const id = queue.shift();
    result.push(id);
    for (const target of edges.get(id) || []) {
      indegree.set(target, indegree.get(target) - 1);
      if (indegree.get(target) === 0) queue.push(target);
    }
  }
  for (const id of executableIds) {
    if (!result.includes(id)) result.push(id);
  }
  return result;
}

function savedFlowRunsIndependently(nodeId) {
  const hasDirectInput = links.some((link) => isDirectLink(link) && link.targetId === nodeId);
  const isOnlyRuntimeCallable = links.some((link) => isRuntimeLink(link)
    && link.moduleId === nodeId
    && ["chat", "image", "voice-in", "output", "image-out", "voice-out"].includes(getPort(link.runtimePort)?.dataset.accepts));
  return hasDirectInput || !isOnlyRuntimeCallable;
}

function runtimeDependencyEdges(runtimeIds) {
  const runtimeSet = new Set(runtimeIds);
  const edges = new Map(runtimeIds.map((id) => [id, new Set()]));
  const outputIds = [...new Set(links.filter((link) => isRuntimeLink(link) && getNode(link.moduleId)?.dataset.nodeType === "output").map((link) => link.moduleId))];
  for (const outputId of outputIds) {
    const sourceRuntimes = links
      .filter((link) => link.moduleId === outputId && getPort(link.runtimePort)?.dataset.accepts === "output")
      .map((link) => link.runtimeId)
      .filter((id) => runtimeSet.has(id));
    const targetRuntimes = links
      .filter((link) => link.moduleId === outputId && getPort(link.runtimePort)?.dataset.accepts === "chat")
      .map((link) => link.runtimeId)
      .filter((id) => runtimeSet.has(id));
    for (const source of sourceRuntimes) {
      for (const target of targetRuntimes) {
        if (source !== target) edges.get(source)?.add(target);
      }
    }
  }
  const savedFlowIds = [...new Set(links.filter((link) => isRuntimeLink(link) && getNode(link.moduleId)?.dataset.nodeType === "saved-flow").map((link) => link.moduleId))];
  for (const savedFlowId of savedFlowIds) {
    const sourceRuntimes = links
      .filter((link) => link.moduleId === savedFlowId && ["output", "image-out", "voice-out"].includes(getPort(link.runtimePort)?.dataset.accepts))
      .map((link) => link.runtimeId)
      .filter((id) => runtimeSet.has(id));
    const targetRuntimes = links
      .filter((link) => link.moduleId === savedFlowId && ["chat", "image", "voice-in"].includes(getPort(link.runtimePort)?.dataset.accepts))
      .map((link) => link.runtimeId)
      .filter((id) => runtimeSet.has(id));
    if (runtimeSet.has(savedFlowId)) {
      for (const source of sourceRuntimes) {
        if (source !== savedFlowId) edges.get(source)?.add(savedFlowId);
      }
      for (const target of targetRuntimes) {
        if (savedFlowId !== target) edges.get(savedFlowId)?.add(target);
      }
    } else {
      for (const source of sourceRuntimes) {
        for (const target of targetRuntimes) {
          if (source !== target) edges.get(source)?.add(target);
        }
      }
    }
  }
  for (const link of links.filter(isDirectLink)) {
    const sourceExecutables = executableSourcesForDirectLink(link, runtimeSet);
    const targetExecutables = executableTargetsForDirectLink(link, runtimeSet);
    for (const source of sourceExecutables) {
      for (const target of targetExecutables) {
        if (source !== target) edges.get(source)?.add(target);
      }
    }
  }
  return edges;
}

function executableSourcesForDirectLink(link, runtimeSet) {
  const sourceNode = getNode(link.sourceId);
  if (!sourceNode) return [];
  if (sourceNode.dataset.nodeType === "saved-flow" && runtimeSet.has(link.sourceId)) return [link.sourceId];
  const sourceRuntimeType = runtimeOutputTypeForMedia(link.mediaType);
  if (!sourceRuntimeType) return [];
  return links
    .filter((candidate) => isRuntimeLink(candidate)
      && candidate.moduleId === link.sourceId
      && getPort(candidate.runtimePort)?.dataset.accepts === sourceRuntimeType)
    .map((candidate) => candidate.runtimeId)
    .filter((id) => runtimeSet.has(id));
}

function executableTargetsForDirectLink(link, runtimeSet) {
  const targetNode = getNode(link.targetId);
  if (!targetNode) return [];
  if (targetNode.dataset.nodeType === "saved-flow" && runtimeSet.has(link.targetId)) return [link.targetId];
  const targetRuntimeType = runtimeInputTypeForMedia(link.mediaType);
  if (!targetRuntimeType) return [];
  return links
    .filter((candidate) => isRuntimeLink(candidate)
      && candidate.moduleId === link.targetId
      && getPort(candidate.runtimePort)?.dataset.accepts === targetRuntimeType)
    .map((candidate) => candidate.runtimeId)
    .filter((id) => runtimeSet.has(id));
}

function runtimeOutputTypeForMedia(mediaType) {
  return { text: "output", image: "image-out", voice: "voice-out" }[mediaType] || "";
}

function runtimeInputTypeForMedia(mediaType) {
  return { text: "chat", image: "image", voice: "voice-in", file: "file", knowledge: "knowledge" }[mediaType] || "";
}

function runtimeOrderValue(runtimeId) {
  const node = getNode(runtimeId);
  if (!node) return Number.MAX_SAFE_INTEGER;
  const left = parseFloat(node.style.left || "0");
  const top = parseFloat(node.style.top || "0");
  return left * 10000 + top;
}

function executionPlanSignature() {
  const runtimeIds = [...canvas.querySelectorAll("[data-node-type='runtime']")].map((node) => node.dataset.nodeId).sort();
  const savedFlowIds = [...canvas.querySelectorAll("[data-node-type='saved-flow']")].map((node) => node.dataset.nodeId).sort();
  const linkSignature = links.map((link) => isDirectLink(link)
    ? `m:${link.sourceId}:${link.sourcePort}:${link.targetId}:${link.targetPort}:${link.mediaType}`
    : `r:${link.runtimeId}:${link.runtimePort}:${link.moduleId}:${link.modulePort}`).sort();
  return JSON.stringify({ runtimeIds, savedFlowIds, linkSignature });
}

function captureExecutionSnapshot() {
  const outputs = {};
  for (const node of canvas.querySelectorAll("[data-node-type='output']")) {
    outputs[node.dataset.nodeId] = node.querySelector(".output-box")?.value || "";
  }
  const inputs = {};
  for (const node of canvas.querySelectorAll("[data-node-type='chat'], [data-node-type='voice-in'], [data-node-type='image']")) {
    inputs[node.dataset.nodeId] = {
      text: node.querySelector(".text-input, #textInput")?.value || "",
      transcript: node.querySelector(".voice-transcript")?.value || "",
      transferredText: node.querySelector(".text-input, #textInput, .voice-transcript")?.dataset.transferredText || "",
      imageDataUrl: node.dataset.imageDataUrl || "",
      imageName: node.dataset.imageName || "",
      manualImageDataUrl: node.dataset.manualImageDataUrl || "",
      manualImageName: node.dataset.manualImageName || "",
      transferredImageDataUrl: node.dataset.transferredImageDataUrl || "",
    };
  }
  const runtimes = {};
  for (const node of canvas.querySelectorAll("[data-node-type='runtime']")) {
    runtimes[node.dataset.nodeId] = {
      status: node.querySelector(".runtime-status, #runtimeStatus")?.textContent || "",
      detail: node.querySelector(".runtime-detail, #runtimeDetail")?.textContent || "",
    };
  }
  const savedFlows = {};
  for (const node of canvas.querySelectorAll("[data-node-type='saved-flow']")) {
    savedFlows[node.dataset.nodeId] = {
      inputText: node.dataset.workflowInputText || "",
      inputImages: node.dataset.workflowInputImages || "[]",
      inputFile: node.dataset.workflowInputFile || "",
      inputAudio: node.dataset.workflowInputAudio || "",
      inputKnowledge: node.dataset.workflowInputKnowledge || "",
      inputMedia: node.dataset.workflowInputMedia || "",
      outputText: node.dataset.workflowOutputText || "",
      outputImages: node.dataset.workflowOutputImages || "[]",
      outputFile: node.dataset.workflowOutputFile || "",
      status: node.querySelector(".saved-flow-status")?.textContent || "",
    };
  }
  return { outputs, inputs, runtimes, savedFlows, selectedRuntimeId, executionCursor };
}

function restoreExecutionSnapshot(snapshot) {
  for (const [nodeId, value] of Object.entries(snapshot.outputs || {})) {
    const box = getNode(nodeId)?.querySelector(".output-box");
    if (box) box.value = value;
  }
  for (const [nodeId, state] of Object.entries(snapshot.inputs || {})) {
    const node = getNode(nodeId);
    if (!node) continue;
    const text = node.querySelector(".text-input, #textInput");
    if (text) {
      text.value = state.text || "";
      text.dataset.transferredText = state.transferredText || "";
    }
    const transcript = node.querySelector(".voice-transcript");
    if (transcript) {
      transcript.value = state.transcript || "";
      transcript.dataset.transferredText = state.transferredText || "";
    }
    if (node.dataset.nodeType === "image") {
      node.dataset.imageDataUrl = state.imageDataUrl || "";
      node.dataset.imageName = state.imageName || "";
      node.dataset.manualImageDataUrl = state.manualImageDataUrl || "";
      node.dataset.manualImageName = state.manualImageName || "";
      node.dataset.transferredImageDataUrl = state.transferredImageDataUrl || "";
      setTransferredImageInput(node, state.transferredImageDataUrl || "");
    }
  }
  for (const [runtimeId, state] of Object.entries(snapshot.runtimes || {})) {
    setRuntimeStatus(state.status || "等待运行", state.detail || "", runtimeId);
  }
  for (const [nodeId, state] of Object.entries(snapshot.savedFlows || {})) {
    const node = getNode(nodeId);
    if (!node) continue;
    node.dataset.workflowInputText = state.inputText || "";
    node.dataset.workflowInputImages = state.inputImages || "[]";
    node.dataset.workflowInputFile = state.inputFile || "";
    node.dataset.workflowInputAudio = state.inputAudio || "";
    node.dataset.workflowInputKnowledge = state.inputKnowledge || "";
    node.dataset.workflowInputMedia = state.inputMedia || "";
    node.dataset.workflowOutputText = state.outputText || "";
    node.dataset.workflowOutputImages = state.outputImages || "[]";
    node.dataset.workflowOutputFile = state.outputFile || "";
    updateSavedWorkflowStatus(node, state.status || "等待输入。");
  }
  selectedRuntimeId = getNode(snapshot.selectedRuntimeId)?.dataset.nodeId || selectedRuntimeId;
  executionCursor = snapshot.executionCursor || 0;
  markSelectedRuntime();
  saveCanvasState();
}

function setExecutionButtonsDisabled(disabled) {
  runButton.disabled = disabled;
  if (runAllButton) runAllButton.disabled = disabled;
  if (backStepButton) backStepButton.disabled = disabled;
  if (stopRunButton) stopRunButton.disabled = !disabled;
}

function updateExecutionControls() {
  if (runButton) runButton.textContent = executionPlan.length && executionCursor < executionPlan.length ? `下一步 ${executionCursor + 1}/${executionPlan.length}` : "下一步";
  if (backStepButton) backStepButton.disabled = executionRunning || !executionHistory.length;
}

function selectedProvider(moduleId) {
  return getNode(moduleId)?.dataset.provider || "openai_compatible";
}

function selectedModel(moduleId) {
  const module = getNode(moduleId);
  const select = module?.querySelector(".model-select");
  return select?.value?.trim() || (selectedProvider(moduleId) === "google" ? googleDefaultModel : localDefaultModel);
}

function slackChannelForRuntime(runtimeId) {
  const slackId = moduleIdsForRuntimePort(runtimeId, "slack").find((id) => getNode(id)?.dataset.nodeType === "slack");
  return getNode(slackId)?.querySelector(".slack-channel-input")?.value.trim() || slackChannel;
}

function mysqlSqlForRuntime(runtimeId) {
  return moduleIdsForRuntimePort(runtimeId, "mysql-skill")
    .map((id) => getNode(id)?.querySelector(".mysql-sql-input")?.value.trim() || "")
    .filter(Boolean)
    .join("\n\n");
}

function mysqlAllowWriteForRuntime(runtimeId) {
  return moduleIdsForRuntimePort(runtimeId, "mysql-skill")
    .some((id) => Boolean(getNode(id)?.querySelector(".mysql-write-input")?.checked));
}

function documentWriteForRuntime(runtimeId) {
  const id = moduleIdsForRuntimePort(runtimeId, "document-write-skill")
    .find((moduleId) => getNode(moduleId)?.dataset.nodeType === "document-write-skill");
  const node = getNode(id);
  return {
    action: node?.querySelector(".document-action-input")?.value || "write",
    path: node?.querySelector(".document-path-input")?.value.trim() || "",
    content: node?.querySelector(".document-content-input")?.value || "",
    excelRows: node?.querySelector(".document-excel-rows-input")?.value || "",
    excelCell: node?.querySelector(".document-excel-cell-input")?.value.trim() || "",
    excelValue: node?.querySelector(".document-excel-value-input")?.value || "",
  };
}

function fileExportForRuntime(runtimeId) {
  const id = moduleIdsForRuntimePort(runtimeId, "file-export-skill")
    .find((moduleId) => getNode(moduleId)?.dataset.nodeType === "file-export-skill");
  const node = getNode(id);
  const skillFormat = node?.querySelector(".file-export-format-input")?.value || "txt";
  const outputPath = fileOutputPathForRuntime(runtimeId);
  const skillPath = node?.querySelector(".file-export-path-input")?.value.trim() || "";
  const path = outputPath || skillPath;
  return {
    format: inferExportFormat(path) || skillFormat,
    path,
  };
}

function chartForRuntime(runtimeId) {
  const id = moduleIdsForRuntimePort(runtimeId, "chart-skill")
    .find((moduleId) => getNode(moduleId)?.dataset.nodeType === "chart-skill");
  const node = getNode(id);
  return {
    type: node?.querySelector(".chart-type-input")?.value || "auto",
    title: node?.querySelector(".chart-title-input")?.value.trim() || "",
    path: fileOutputPathForRuntime(runtimeId),
  };
}

function playwrightForRuntime(runtimeId) {
  const id = moduleIdsForRuntimePort(runtimeId, "playwright-skill")
    .find((moduleId) => getNode(moduleId)?.dataset.nodeType === "playwright-skill");
  const node = getNode(id);
  return {
    url: node?.querySelector(".playwright-url-input")?.value.trim() || "",
    action: node?.querySelector(".playwright-action-input")?.value || "ui_check",
    selector: node?.querySelector(".playwright-selector-input")?.value.trim() || "",
    saveScreenshot: node?.querySelector(".playwright-screenshot-input")?.checked !== false,
  };
}

function fileOutputPathForRuntime(runtimeId) {
  return moduleIdsForRuntimePort(runtimeId, "file-output")
    .map((id) => getNode(id)?.querySelector(".file-output-path-input")?.value.trim() || "")
    .find(Boolean) || "";
}

function inferExportFormat(path) {
  const match = String(path || "").trim().toLowerCase().match(/\.([a-z0-9]+)$/);
  if (!match) return "";
  const aliases = { excel: "xlsx", xls: "xlsx", word: "docx", doc: "docx", text: "txt" };
  const format = aliases[match[1]] || match[1];
  return ["xlsx", "csv", "docx", "txt", "pdf"].includes(format) ? format : "";
}

function forceSkillCallForRuntime(runtimeId) {
  return moduleIdsForRuntimePort(runtimeId, "auto-skill")
    .some((id) => Boolean(getNode(id)?.querySelector(".force-skill-input")?.checked));
}

function historyUseContextForRuntime(runtimeId) {
  const modules = moduleIdsForRuntimePort(runtimeId, "history-skill");
  if (!modules.length) return false;
  return modules.some((id) => getNode(id)?.querySelector(".history-context-input")?.checked !== false);
}

function historyRecordRunForRuntime(runtimeId) {
  const modules = moduleIdsForRuntimePort(runtimeId, "history-skill");
  if (!modules.length) return false;
  return modules.some((id) => getNode(id)?.querySelector(".history-record-input")?.checked !== false);
}

function slackStatusFromRuntime(runtime) {
  const step = runtime?.steps?.findLast?.((item) => item.module === "Slack Output")
    || [...(runtime?.steps || [])].reverse().find((item) => item.module === "Slack Output");
  if (!step) return slackConfigured ? "Slack 已连接，等待发送结果。" : "Slack 未配置。";
  if (step.status === "sent") {
    const method = step.output?.method || step.input?.method || "Slack";
    const channel = step.output?.channel || step.input?.channel || "Slack";
    const ts = step.output?.ts ? ` · ${step.output.ts}` : "";
    const warning = step.output?.warning ? ` · ${step.output.warning}` : "";
    return `已发送到 ${channel}（${method}）${ts}${warning}`;
  }
  const missing = step.output?.missing_fields?.length ? `缺少：${step.output.missing_fields.join(", ")}` : "";
  return `发送失败：${step.output?.error || missing || "Slack 未配置"}`;
}

function setSlackStatus(nodeIds, message) {
  for (const id of nodeIds) {
    const status = getNode(id)?.querySelector(".slack-output-status");
    if (status) status.textContent = message;
  }
}

function renderFileOutput(files, nodeIds = null) {
  const modules = nodeIds?.length
    ? nodeIds.map((id) => getNode(id)).filter(Boolean)
    : [...canvas.querySelectorAll("[data-node-type='file-output']")];
  for (const module of modules) {
    const box = module.querySelector(".file-output-box");
    if (!box) continue;
    if (!files?.length) {
      box.className = "file-output-box empty";
      box.textContent = "还没有保存文件";
      continue;
    }
    box.className = "file-output-box";
    box.innerHTML = files.map((file) => `
      <div class="saved-file-item">
        <strong>${escapeHtml(file.name || "output file")}</strong>
        <span>${escapeHtml((file.format || "").toUpperCase())} · ${escapeHtml(formatBytes(file.bytes || 0))}</span>
        <small>${escapeHtml(file.path || "")}</small>
        <a href="${escapeHtml(file.url || "#")}" download="${escapeHtml(file.name || "")}" target="_blank" rel="noreferrer">Download</a>
      </div>
    `).join("");
  }
}

function setRuntimeStatus(status, detail, runtimeId = selectedRuntimeId) {
  const runtime = getNode(runtimeId) || canvas.querySelector("[data-node-type='runtime']");
  const statusEl = runtime?.querySelector(".runtime-status") || runtime?.querySelector("#runtimeStatus");
  const detailEl = runtime?.querySelector(".runtime-detail") || runtime?.querySelector("#runtimeDetail");
  if (statusEl) statusEl.textContent = status;
  if (detailEl) detailEl.textContent = detail;
}

function currentOutputText() {
  return canvas.querySelector(".output-box")?.value || canvas.querySelector("#outputBox")?.value || "";
}

function textInputForNode(nodeId) {
  return getNode(nodeId)?.querySelector(".text-input, #textInput") || null;
}

function outputTextForNode(nodeId) {
  return getNode(nodeId)?.querySelector(".output-box")?.value?.trim() || "";
}

function voiceInputForRuntime(runtimeId) {
  const ids = moduleIdsForRuntimePort(runtimeId, "voice-in").filter((id) => getNode(id)?.dataset.nodeType === "voice-in");
  const transcripts = ids
    .map((id) => getNode(id)?.querySelector(".voice-transcript")?.value.trim() || "")
    .filter(Boolean);
  const audioPayload = ids.map((id) => parseJsonDataset(getNode(id)?.dataset.audioPayload)).find(Boolean) || selectedAudio;
  if (!transcripts.length && !audioPayload) return null;
  return {
    name: audioPayload?.name || null,
    mime_type: audioPayload?.mime_type || "audio/webm",
    size: audioPayload?.size || null,
    transcript: transcripts.join("\n\n"),
  };
}

function imageInputForRuntime(runtimeId) {
  const ids = moduleIdsForRuntimePort(runtimeId, "image").filter((id) => getNode(id)?.dataset.nodeType === "image");
  for (const id of ids) {
    const node = getNode(id);
    const dataUrl = node?.dataset.imageDataUrl || "";
    if (dataUrl) return { name: node.dataset.imageName || "image-input", dataUrl };
  }
  return selectedImage;
}

function fileInputForRuntime(runtimeId) {
  const ids = moduleIdsForRuntimePort(runtimeId, "file").filter((id) => getNode(id)?.dataset.nodeType === "file");
  return ids.map((id) => parseJsonDataset(getNode(id)?.dataset.filePayload)).find(Boolean) || selectedFile;
}

function parseJsonDataset(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function buildRuntimeText(runtimeId) {
  const chatEntries = chatTextEntriesForRuntime(runtimeId);
  const upstreamEntries = upstreamOutputEntriesForRuntime(runtimeId);
  const chatText = chatEntries.map((entry) => `[${entry.label}]\n${entry.text}`).join("\n\n");
  const upstreamText = upstreamEntries.map((entry) => `[${entry.source} -> ${entry.label}]\n${entry.text}`).join("\n\n");

  if (chatText && upstreamText) {
    return {
      text: `上游 Runtime 输出:\n${upstreamText}\n\n当前 Runtime 对话输入:\n${chatText}`,
      chatCount: chatEntries.length,
      upstreamCount: upstreamEntries.length,
    };
  }

  return {
    text: chatText || upstreamText,
    chatCount: chatEntries.length,
    upstreamCount: upstreamEntries.length,
  };
}

function chatTextEntriesForRuntime(runtimeId) {
  return moduleIdsForRuntimePort(runtimeId, "chat")
    .filter((id) => getNode(id)?.dataset.nodeType === "chat")
    .map((id) => ({ id, label: nodeLabel(id), text: textInputForNode(id)?.value.trim() || "" }))
    .filter((entry) => entry.text);
}

function upstreamOutputEntriesForRuntime(runtimeId) {
  const directOutputEntries = links
    .filter((link) => isRuntimeLink(link) && link.runtimeId === runtimeId && getPort(link.runtimePort)?.dataset.accepts === "chat")
    .filter((link) => getNode(link.moduleId)?.dataset.nodeType === "output")
    .map((link) => ({
      id: link.moduleId,
      label: nodeLabel(link.moduleId),
      source: sourceRuntimeLabelForOutput(link.moduleId),
      text: outputTextForNode(link.moduleId),
    }))
    .filter((entry) => entry.text);
  return [...directOutputEntries, ...savedFlowTextEntriesForRuntime(runtimeId)];
}

function savedFlowTextEntriesForRuntime(runtimeId) {
  return links
    .filter((link) => isRuntimeLink(link) && link.runtimeId === runtimeId && getPort(link.runtimePort)?.dataset.accepts === "chat")
    .filter((link) => getNode(link.moduleId)?.dataset.nodeType === "saved-flow")
    .map((link) => {
      const sourceRuntimes = links
        .filter((candidate) => isRuntimeLink(candidate) && candidate.moduleId === link.moduleId && getPort(candidate.runtimePort)?.dataset.accepts === "output")
        .map((candidate) => candidate.runtimeId);
      const text = sourceRuntimes.flatMap((sourceRuntimeId) => textOutputsForRuntime(sourceRuntimeId)).join("\n\n");
      return {
        id: link.moduleId,
        label: nodeLabel(link.moduleId),
        source: sourceRuntimes.map((id) => nodeLabel(id)).join(" + ") || "保存流程",
        text,
      };
    })
    .filter((entry) => entry.text);
}

function textOutputsForRuntime(runtimeId) {
  return links
    .filter((link) => isRuntimeLink(link) && link.runtimeId === runtimeId && getPort(link.runtimePort)?.dataset.accepts === "output")
    .filter((link) => getNode(link.moduleId)?.dataset.nodeType === "output")
    .map((link) => outputTextForNode(link.moduleId))
    .filter(Boolean);
}

function sourceRuntimeLabelForOutput(outputNodeId) {
  const sourceLink = links.find((link) => isRuntimeLink(link) && link.moduleId === outputNodeId && getPort(link.runtimePort)?.dataset.accepts === "output");
  return sourceLink ? nodeLabel(sourceLink.runtimeId) : "上游 Runtime";
}

function runtimeInputSummary(runtimeText) {
  const parts = [];
  if (runtimeText.upstreamCount) parts.push(`${runtimeText.upstreamCount} 个上游输出`);
  if (runtimeText.chatCount) parts.push(`${runtimeText.chatCount} 个对话输入`);
  return parts.length ? parts.join(" + ") : "无文本输入";
}

function chainedTextForRuntime(runtimeId) {
  return upstreamOutputEntriesForRuntime(runtimeId).map((entry) => entry.text).join("\n\n");
}

function setOutputText(text, nodeIds = null) {
  const boxes = nodeIds?.length
    ? nodeIds.map((id) => getNode(id)?.querySelector(".output-box")).filter(Boolean)
    : [canvas.querySelector(".output-box") || canvas.querySelector("#outputBox")].filter(Boolean);
  for (const box of boxes) {
    box.value = text;
    const node = box.closest("[data-node-id]");
    if (node) propagateOutputLinks(node.dataset.nodeId);
  }
}

function citationsFromRuntime(runtime) {
  const steps = Array.isArray(runtime?.steps) ? runtime.steps : [];
  const knowledgeStep = steps.find((step) => step.module === "Knowledge Base");
  const webStep = steps.find((step) => step.module === "Web Search Execute");
  return [
    ...(Array.isArray(knowledgeStep?.output?.citations) ? knowledgeStep.output.citations : []),
    ...(Array.isArray(webStep?.output?.citations) ? webStep.output.citations : []),
  ];
}

function setOutputCitations(citations, nodeIds = null) {
  const modules = nodeIds?.length
    ? nodeIds.map((id) => getNode(id)).filter(Boolean)
    : [...canvas.querySelectorAll("[data-node-type='output']")];
  for (const module of modules) {
    let panel = module.querySelector(".citation-panel");
    if (!citations?.length) {
      panel?.remove();
      continue;
    }
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "citation-panel";
      module.append(panel);
    }
    panel.innerHTML = `
      <strong>Citations</strong>
      ${citations.map((citation) => `
        <div class="citation-item">
          <span>${escapeHtml(citation.id || "")}</span>
          <p>${escapeHtml(citation.title || citation.source || citation.url || "")}</p>
          <small>${escapeHtml(citationMeta(citation))}</small>
          ${citation.url ? `<a href="${escapeHtml(citation.url)}" target="_blank" rel="noreferrer">Open source</a>` : ""}
          ${citation.preview ? `<small>${escapeHtml(citation.preview)}</small>` : ""}
        </div>
      `).join("")}
    `;
  }
}

function citationMeta(citation) {
  const parts = [];
  if (citation.source || citation.url) parts.push(citation.source || citation.url);
  if (citation.chunk) parts.push(`chunk ${citation.chunk}`);
  if (citation.provider) parts.push(citation.provider);
  if (citation.type) parts.push(citation.type);
  return parts.join(" · ");
}

function setVoiceOutputText(text, nodeIds = null) {
  const modules = nodeIds?.length
    ? nodeIds.map((id) => getNode(id)).filter(Boolean)
    : [...canvas.querySelectorAll("[data-node-type='voice-out']")];
  for (const module of modules) {
    module.dataset.outputText = text || "";
    const status = module.querySelector(".voice-output-status");
    if (status) {
      status.className = "file-preview voice-output-status";
      status.textContent = text ? `已准备语音输出：${text.slice(0, 60)}` : "连接后可朗读文本输出";
    }
    propagateOutputLinks(module.dataset.nodeId);
  }
}

function applyDirectTransfers() {
  normalizeLinks();
  const targetIds = new Set(links.filter(isDirectLink).map((link) => link.targetId));
  for (const targetId of targetIds) applyDirectTransfersToTarget(targetId);
}

function propagateOutputLinks(sourceId) {
  const targetIds = new Set(links.filter((link) => isDirectLink(link) && link.sourceId === sourceId).map((link) => link.targetId));
  for (const targetId of targetIds) applyDirectTransfersToTarget(targetId);
}

function applyDirectTransfersToTarget(targetId) {
  const targetNode = getNode(targetId);
  if (!targetNode) return;
  const incoming = links
    .filter((link) => isDirectLink(link) && link.targetId === targetId)
    .map((link) => ({ link, sourceNode: getNode(link.sourceId) }))
    .filter((entry) => entry.sourceNode);
  if (!incoming.length) return;

  if (targetNode.dataset.nodeType === "saved-flow") {
    setSavedWorkflowInputPayload(targetNode, payloadFromDirectSources(incoming));
    return;
  }

  const targetPort = getPort(incoming[0].link.targetPort);
  const sinkMediaType = outputSinkMediaForPort(targetPort, targetNode);
  if (sinkMediaType === "text") {
    const text = incoming.map((entry) => sourceTextForDirectLink(entry.sourceNode)).filter(Boolean).join("\n\n");
    setOutputText(text, [targetId]);
    return;
  }
  if (sinkMediaType === "voice") {
    const text = incoming.map((entry) => sourceTextForDirectLink(entry.sourceNode)).filter(Boolean).join("\n\n");
    setVoiceOutputText(text, [targetId]);
    return;
  }
  if (sinkMediaType === "image") {
    const images = incoming.flatMap((entry) => sourceImagesForDirectLink(entry.sourceNode)).filter(Boolean);
    renderImageOutput(images, [targetId]);
    return;
  }

  const mediaType = inputMediaForPort(targetPort, targetNode);
  if (mediaType === "text") {
    const text = incoming.map((entry) => sourceTextForDirectLink(entry.sourceNode)).filter(Boolean).join("\n\n");
    setTransferredTextInput(targetNode, text);
  } else if (mediaType === "voice") {
    const text = incoming.map((entry) => sourceTextForDirectLink(entry.sourceNode)).filter(Boolean).join("\n\n");
    setTransferredVoiceInput(targetNode, text);
  } else if (mediaType === "image") {
    const image = incoming.flatMap((entry) => sourceImagesForDirectLink(entry.sourceNode)).filter(Boolean)[0] || "";
    setTransferredImageInput(targetNode, image);
  }
}

function sourceTextForDirectLink(sourceNode) {
  if (!sourceNode) return "";
  if (sourceNode.dataset.nodeType === "chat") return textInputForNode(sourceNode.dataset.nodeId)?.value.trim() || "";
  if (sourceNode.dataset.nodeType === "voice-in") return sourceNode.querySelector(".voice-transcript")?.value.trim() || "";
  if (sourceNode.dataset.nodeType === "output") return sourceNode.querySelector(".output-box")?.value?.trim() || "";
  if (sourceNode.dataset.nodeType === "voice-out") return sourceNode.dataset.outputText?.trim() || currentOutputText().trim();
  if (sourceNode.dataset.nodeType === "saved-flow") return sourceNode.dataset.workflowOutputText?.trim() || "";
  if (sourceNode.dataset.nodeType === "file") {
    const file = parseJsonDataset(sourceNode.dataset.filePayload);
    return file?.text?.trim() || (file?.name ? `文件输入: ${file.name}` : "");
  }
  if (sourceNode.dataset.nodeType === "knowledge") return `知识库: ${knowledgeBasePath || defaultKnowledgePath || "docs/knowledge"}`;
  return "";
}

function sourceImagesForDirectLink(sourceNode) {
  if (!sourceNode) return [];
  if (sourceNode.dataset.nodeType === "image") return [sourceNode.dataset.imageDataUrl].filter(Boolean);
  if (sourceNode.dataset.nodeType === "saved-flow") return parseJsonDataset(sourceNode.dataset.workflowOutputImages) || [];
  if (sourceNode.dataset.nodeType !== "image-out") return [];
  try {
    const stored = JSON.parse(sourceNode.dataset.outputImages || "[]");
    if (Array.isArray(stored) && stored.length) return stored;
  } catch {
    // Fall through to DOM images.
  }
  return [...sourceNode.querySelectorAll(".image-output-box img")].map((img) => img.src).filter(Boolean);
}

function sourceFileForDirectLink(sourceNode) {
  if (!sourceNode) return null;
  if (sourceNode.dataset.nodeType === "file") return parseJsonDataset(sourceNode.dataset.filePayload);
  if (sourceNode.dataset.nodeType === "saved-flow") return parseJsonDataset(sourceNode.dataset.workflowOutputFile);
  return null;
}

function sourceAudioForDirectLink(sourceNode) {
  if (!sourceNode) return null;
  if (sourceNode.dataset.nodeType === "voice-in") return parseJsonDataset(sourceNode.dataset.audioPayload);
  return null;
}

function payloadFromDirectSources(entries) {
  const payload = { text: "", images: [], file: null, audio: null, useKnowledge: false, mediaTypes: [] };
  for (const entry of entries) {
    const mediaType = entry.link.mediaType || directSourceMediaForPort(getPort(entry.link.sourcePort), entry.sourceNode, getNode(entry.link.targetId));
    if (mediaType && !payload.mediaTypes.includes(mediaType)) payload.mediaTypes.push(mediaType);
    if (mediaType === "image") payload.images.push(...sourceImagesForDirectLink(entry.sourceNode));
    else if (mediaType === "file") payload.file = payload.file || sourceFileForDirectLink(entry.sourceNode);
    else if (mediaType === "voice") {
      payload.text = [payload.text, sourceTextForDirectLink(entry.sourceNode)].filter(Boolean).join("\n\n");
      payload.audio = payload.audio || sourceAudioForDirectLink(entry.sourceNode);
    } else if (mediaType === "knowledge") {
      payload.useKnowledge = true;
      payload.text = [payload.text, sourceTextForDirectLink(entry.sourceNode)].filter(Boolean).join("\n\n");
    } else {
      payload.text = [payload.text, sourceTextForDirectLink(entry.sourceNode)].filter(Boolean).join("\n\n");
    }
  }
  return payload;
}

function setSavedWorkflowInputPayload(node, payload) {
  if (!node) return;
  node.dataset.workflowInputText = payload.text || "";
  node.dataset.workflowInputImages = JSON.stringify(payload.images || []);
  node.dataset.workflowInputFile = payload.file ? JSON.stringify(payload.file) : "";
  node.dataset.workflowInputAudio = payload.audio ? JSON.stringify(payload.audio) : "";
  node.dataset.workflowInputKnowledge = payload.useKnowledge ? "true" : "";
  node.dataset.workflowInputMedia = (payload.mediaTypes || []).join(",");
  updateSavedWorkflowStatus(node, payload.text || payload.images?.length || payload.file || payload.audio || payload.useKnowledge
    ? `已接收输入：${(payload.mediaTypes || []).map(mediaTypeLabel).join("/") || "文本"}`
    : "等待输入。");
}

function savedWorkflowInputPayload(node) {
  return {
    text: node?.dataset.workflowInputText || "",
    images: parseJsonDataset(node?.dataset.workflowInputImages) || [],
    file: parseJsonDataset(node?.dataset.workflowInputFile),
    audio: parseJsonDataset(node?.dataset.workflowInputAudio),
    useKnowledge: node?.dataset.workflowInputKnowledge === "true",
    mediaTypes: (node?.dataset.workflowInputMedia || "").split(",").filter(Boolean),
  };
}

function setSavedWorkflowOutputPayload(node, payload) {
  if (!node) return;
  node.dataset.workflowOutputText = payload.text || "";
  node.dataset.workflowOutputImages = JSON.stringify(payload.images || []);
  node.dataset.workflowOutputFile = payload.file ? JSON.stringify(payload.file) : "";
  updateSavedWorkflowStatus(node, payload.text || payload.images?.length ? "运行完成，输出已准备。" : "运行完成，但没有产生可见输出。");
  propagateOutputLinks(node.dataset.nodeId);
}

function updateSavedWorkflowStatus(node, text) {
  const status = node?.querySelector(".saved-flow-status");
  if (status) status.textContent = text;
}

function setTransferredTextInput(targetNode, text) {
  const input = textInputForNode(targetNode.dataset.nodeId);
  if (!input) return;
  input.value = mergeTransferredValue(input.value, input.dataset.transferredText || "", text);
  input.dataset.transferredText = text;
}

function setTransferredVoiceInput(targetNode, text) {
  const transcript = targetNode.querySelector(".voice-transcript");
  if (!transcript) return;
  transcript.value = mergeTransferredValue(transcript.value, transcript.dataset.transferredText || "", text);
  transcript.dataset.transferredText = text;
  const status = targetNode.querySelector(".speech-status");
  if (status && text) status.textContent = "已接收上游语音文本";
}

function mergeTransferredValue(currentValue, previousTransferred, nextTransferred) {
  let manual = currentValue || "";
  if (previousTransferred && manual.startsWith(previousTransferred)) {
    manual = manual.slice(previousTransferred.length).replace(/^\n{1,2}/, "");
  }
  return [nextTransferred, manual].filter(Boolean).join("\n\n");
}

function setTransferredImageInput(targetNode, imageUrl) {
  const preview = targetNode.querySelector(".image-preview");
  if (!preview) return;
  targetNode.dataset.transferredImageDataUrl = imageUrl || "";
  if (!imageUrl) {
    const manualImage = targetNode.dataset.manualImageDataUrl || "";
    if (manualImage) {
      targetNode.dataset.imageDataUrl = manualImage;
      targetNode.dataset.imageName = targetNode.dataset.manualImageName || "image-input";
      preview.className = "image-preview";
      preview.innerHTML = "";
      const image = document.createElement("img");
      image.src = manualImage;
      image.alt = targetNode.dataset.imageName || "手动图片输入";
      preview.append(image);
      return;
    }
    targetNode.dataset.imageDataUrl = "";
    targetNode.dataset.imageName = "";
    preview.className = "image-preview empty";
    preview.textContent = "未选择图片";
    return;
  }
  targetNode.dataset.imageDataUrl = imageUrl;
  targetNode.dataset.imageName = "upstream-image";
  preview.className = "image-preview";
  preview.innerHTML = "";
  const image = document.createElement("img");
  image.src = imageUrl;
  image.alt = "上游图片输入";
  preview.append(image);
}

function showOutputError(message) {
  setOutputText(message);
  renderImageOutput([]);
}

function showRuntimeError(runtimeId, message, textOutputIds = []) {
  setRuntimeStatus("运行失败", message, runtimeId);
  if (textOutputIds.length) {
    setOutputText(message, textOutputIds);
  } else {
    showOutputError(message);
  }
  renderImageOutput([]);
  setHint(message);
}

function openSettings() {
  if (!settingsBackdrop) return;
  settingsPointerStartedOnBackdrop = false;
  fillLocalSettingsModelSelect();
  googleApiKeyInput.value = "";
  fillGoogleSettingsModelSelect();
  if (webSearchProviderSelect) webSearchProviderSelect.value = webSearchProvider;
  if (webSearchGoogleKeyInput) webSearchGoogleKeyInput.value = "";
  if (webSearchGoogleCxInput) {
    webSearchGoogleCxInput.value = "";
    webSearchGoogleCxInput.placeholder = webSearchGoogleCxConfigured ? "Leave blank to keep current CX" : "Google Custom Search CX";
  }
  if (webSearchBingKeyInput) webSearchBingKeyInput.value = "";
  if (localTokenInput) localTokenInput.value = "";
  if (localCustomModelInput) localCustomModelInput.value = "";
  if (knowledgePathInput) knowledgePathInput.value = knowledgeBasePath;
  if (knowledgeMaxFilesInput) knowledgeMaxFilesInput.value = String(knowledgeMaxFiles || 6);
  if (knowledgeUploadInput) knowledgeUploadInput.value = "";
  if (knowledgeUploadStatus) knowledgeUploadStatus.textContent = `用户文件目录：${docsRoot || "docs"}；知识库默认目录：${defaultKnowledgePath || "docs/knowledge"}`;
  if (slackWebhookInput) slackWebhookInput.value = "";
  if (slackBotTokenInput) slackBotTokenInput.value = "";
  if (slackChannelInput) slackChannelInput.value = slackChannel;
  updateSlackStatus();
  if (mysqlHostInput) mysqlHostInput.value = mysqlHost;
  if (mysqlPortInput) mysqlPortInput.value = String(mysqlPort || 3306);
  if (mysqlDatabaseInput) mysqlDatabaseInput.value = mysqlDatabase;
  if (mysqlUserInput) mysqlUserInput.value = mysqlUser;
  if (mysqlPasswordInput) mysqlPasswordInput.value = "";
  updateMysqlStatus();
  if (ttsProviderSelect) ttsProviderSelect.value = ttsProvider;
  if (ttsApiUrlInput) ttsApiUrlInput.value = ttsApiUrl;
  if (ttsDefaultVoiceInput) ttsDefaultVoiceInput.value = ttsDefaultVoice;
  if (ttsOutputFormatSelect) ttsOutputFormatSelect.value = ttsOutputFormat;
  updateTtsStatus();
  renderScheduleWorkflowSelect();
  renderScheduledTasks();
  if (settingsStatus) settingsStatus.textContent = "设置会保存到本地 config/llm.local.json。Token 留空会保持不变。";
  settingsBackdrop.hidden = false;
  localCustomModelInput?.focus();
}

function closeSettings() {
  if (settingsBackdrop) settingsBackdrop.hidden = true;
}

async function saveSettings() {
  if (!googleApiKeyInput || !googleDefaultModelSelect) return;
  saveSettingsButton.disabled = true;
  if (settingsStatus) settingsStatus.textContent = "正在保存...";
  try {
    const customLocalModel = localCustomModelInput?.value.trim() || "";
    let editedLocalModels = parseLocalModelOptions();
    if (customLocalModel && !editedLocalModels.includes(customLocalModel)) editedLocalModels.unshift(customLocalModel);
    let selectedLocalModel = customLocalModel || localDefaultModelSelect?.value || localDefaultModel;
    if (editedLocalModels.length && !editedLocalModels.includes(selectedLocalModel)) {
      selectedLocalModel = editedLocalModels[0];
    }
    if (!editedLocalModels.length) editedLocalModels = uniqueStrings([selectedLocalModel || "qwen3.6:8b"]);
    const selectedInterface = localInterfaceSelect?.value || localInterface || "openai_compatible";
    const payload = {
      provider: "openai_compatible",
      local_interface: selectedInterface,
      api_url: localApiUrlInput?.value.trim() || localApiUrl,
      default_model: selectedLocalModel,
      model_options: editedLocalModels,
      google_default_model: googleDefaultModelSelect.value,
      web_search_provider: webSearchProviderSelect?.value || webSearchProvider || "duckduckgo",
      knowledge_base_path: knowledgePathInput?.value.trim() || "",
      knowledge_max_files: Number(knowledgeMaxFilesInput?.value || knowledgeMaxFiles || 6),
      slack_channel: slackChannelInput?.value.trim() || "",
      mysql_host: mysqlHostInput?.value.trim() || "",
      mysql_port: Number(mysqlPortInput?.value || mysqlPort || 3306),
      mysql_database: mysqlDatabaseInput?.value.trim() || "",
      mysql_user: mysqlUserInput?.value.trim() || "",
      tts_provider: ttsProviderSelect?.value || ttsProvider || "cosyvoice",
      tts_api_url: ttsApiUrlInput?.value.trim() || ttsApiUrl || "http://127.0.0.1:9880",
      tts_default_voice: ttsDefaultVoiceInput?.value.trim() || ttsDefaultVoice || "default",
      tts_output_format: ttsOutputFormatSelect?.value || ttsOutputFormat || "wav",
    };
    const localToken = localTokenInput?.value.trim() || "";
    if (localToken) payload.bearer_token = localToken;
    const googleToken = googleApiKeyInput.value.trim();
    if (googleToken) payload.google_api_key = googleToken;
    const webSearchGoogleToken = webSearchGoogleKeyInput?.value.trim() || "";
    if (webSearchGoogleToken) payload.web_search_google_api_key = webSearchGoogleToken;
    const webSearchGoogleCx = webSearchGoogleCxInput?.value.trim() || "";
    if (webSearchGoogleCx) payload.web_search_google_cx = webSearchGoogleCx;
    const webSearchBingToken = webSearchBingKeyInput?.value.trim() || "";
    if (webSearchBingToken) payload.web_search_bing_api_key = webSearchBingToken;
    const slackWebhook = slackWebhookInput?.value.trim() || "";
    if (slackWebhook) payload.slack_webhook_url = slackWebhook;
    const slackBotToken = slackBotTokenInput?.value.trim() || "";
    if (slackBotToken) payload.slack_bot_token = slackBotToken;
    const mysqlPassword = mysqlPasswordInput?.value.trim() || "";
    if (mysqlPassword) payload.mysql_password = mysqlPassword;

    const response = await fetch("/api/settings/llm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "保存失败");
    localDefaultModel = data.default_model || selectedLocalModel;
    localModelOptions = data.model_options?.length ? data.model_options : [localDefaultModel, "qwen3:8b"];
    localInterface = data.local_interface || selectedInterface;
    localApiUrl = data.api_url || localApiUrl;
    localTokenConfigured = Boolean(data.token_configured);
    localAuthRequired = data.local_auth_required !== false;
    googleDefaultModel = data.google_default_model || googleDefaultModel;
    googleModelOptions = data.google_model_options?.length ? data.google_model_options : googleModelOptions;
    webSearchProvider = data.web_search_provider || "duckduckgo";
    webSearchGoogleConfigured = Boolean(data.web_search_google_configured);
    webSearchGoogleCxConfigured = Boolean(data.web_search_google_cx_configured);
    webSearchBingConfigured = Boolean(data.web_search_bing_configured);
    knowledgeBasePath = data.knowledge_base_path || "";
    knowledgeMaxFiles = data.knowledge_max_files || knowledgeMaxFiles;
    slackChannel = data.slack_channel || "";
    slackConfigured = Boolean(data.slack_configured);
    slackWebhookConfigured = Boolean(data.slack_webhook_configured);
    slackTokenConfigured = Boolean(data.slack_token_configured);
    slackMissingFields = data.slack_missing_fields || [];
    mysqlHost = data.mysql_host || "";
    mysqlPort = data.mysql_port || 3306;
    mysqlDatabase = data.mysql_database || "";
    mysqlUser = data.mysql_user || "";
    mysqlConfigured = Boolean(data.mysql_configured);
    mysqlMissingFields = data.mysql_missing_fields || [];
    ttsProvider = data.tts_provider || "cosyvoice";
    ttsApiUrl = data.tts_api_url || "http://127.0.0.1:9880";
    ttsDefaultVoice = data.tts_default_voice || "default";
    ttsOutputFormat = data.tts_output_format || "wav";
    ttsConfigured = Boolean(data.tts_configured);
    fillModelSelects();
    if (settingsStatus) settingsStatus.textContent = mysqlConfigured ? "LLM/TTS 设置已保存，MySQL 已配置。" : `LLM/TTS 设置已保存，MySQL 仍缺少：${mysqlMissingFields.join(", ") || "未知字段"}。`;
    updateSlackStatus();
    updateMysqlStatus();
    updateTtsStatus();
    googleApiKeyInput.value = "";
    if (webSearchGoogleKeyInput) webSearchGoogleKeyInput.value = "";
    if (webSearchGoogleCxInput) webSearchGoogleCxInput.value = "";
    if (webSearchBingKeyInput) webSearchBingKeyInput.value = "";
    if (localTokenInput) localTokenInput.value = "";
    if (slackWebhookInput) slackWebhookInput.value = "";
    if (slackBotTokenInput) slackBotTokenInput.value = "";
    if (localCustomModelInput) localCustomModelInput.value = "";
    if (localModelOptionsInput) localModelOptionsInput.value = localModelOptions.join("\n");
    await loadConfig();
  } catch (error) {
    if (settingsStatus) settingsStatus.textContent = error.message;
  } finally {
    saveSettingsButton.disabled = false;
  }
}

function updateSlackStatus(message = "") {
  if (!slackStatus) return;
  if (message) {
    slackStatus.textContent = message;
    return;
  }
  if (slackConfigured) {
    const method = slackTokenConfigured && slackChannel ? "bot token" : "incoming webhook";
    slackStatus.textContent = `Slack configured via ${method}${slackChannel ? ` · ${slackChannel}` : ""}`;
    return;
  }
  slackStatus.textContent = `Slack missing: ${slackMissingFields.join(", ") || "webhook URL or bot token/channel"}`;
}

async function testSlackConnection() {
  if (!testSlackButton) return;
  testSlackButton.disabled = true;
  updateSlackStatus("Sending Slack test message...");
  try {
    const response = await fetch("/api/settings/slack/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "UIAgent V6 Slack test message.",
        channel: slackChannelInput?.value.trim() || "",
        slack_webhook_url: slackWebhookInput?.value.trim() || "",
        slack_bot_token: slackBotTokenInput?.value.trim() || "",
      }),
    });
    const data = await response.json();
    if (data.ok) {
      updateSlackStatus(`Slack test sent via ${data.method || "Slack"}${data.channel ? ` · ${data.channel}` : ""}${data.ts ? ` · ts ${data.ts}` : ""}`);
      return;
    }
    if (data.missing_fields?.length) {
      updateSlackStatus(`Cannot send. Missing: ${data.missing_fields.join(", ")}`);
      return;
    }
    updateSlackStatus(`Slack test failed: ${data.error || "unknown error"}`);
  } catch (error) {
    updateSlackStatus(`Slack test failed: ${error.message}`);
  } finally {
    testSlackButton.disabled = false;
  }
}

function updateMysqlStatus(message = "") {
  if (!mysqlStatus) return;
  if (message) {
    mysqlStatus.textContent = message;
    return;
  }
  mysqlStatus.textContent = mysqlConfigured
    ? `MySQL configured: ${mysqlHost}:${mysqlPort}/${mysqlDatabase} as ${mysqlUser}`
    : `MySQL missing: ${mysqlMissingFields.join(", ") || "host, database, user, password"}`;
}

async function testMysqlConnection() {
  if (!testMysqlButton) return;
  testMysqlButton.disabled = true;
  updateMysqlStatus("Testing MySQL connection...");
  try {
    const response = await fetch("/api/settings/mysql/test");
    const data = await response.json();
    if (data.ok) {
      updateMysqlStatus(`Connected to ${data.host}:${data.port}/${data.database}. Tables: ${data.table_count}`);
      return;
    }
    if (data.missing_fields?.length) {
      updateMysqlStatus(`Cannot connect. Missing: ${data.missing_fields.join(", ")}. Port read: ${data.port}`);
      return;
    }
    updateMysqlStatus(`Connection failed: ${data.error || "unknown error"}`);
  } catch (error) {
    updateMysqlStatus(`Connection test failed: ${error.message}`);
  } finally {
    testMysqlButton.disabled = false;
  }
}

function updateTtsStatus(message = "") {
  if (!ttsStatus) return;
  if (message) {
    ttsStatus.textContent = message;
    return;
  }
  ttsStatus.textContent = ttsProvider === "browser"
    ? "Browser fallback enabled"
    : ttsConfigured
      ? `TTS configured: ${ttsProvider} at ${ttsApiUrl}`
      : `TTS provider not checked: ${ttsProvider} at ${ttsApiUrl}`;
}

async function testTtsProvider() {
  if (!testTtsButton) return;
  testTtsButton.disabled = true;
  updateTtsStatus("Testing TTS provider...");
  try {
    const params = new URLSearchParams({
      provider: ttsProviderSelect?.value || ttsProvider || "cosyvoice",
      api_url: ttsApiUrlInput?.value.trim() || ttsApiUrl || "http://127.0.0.1:9880",
    });
    const response = await fetch(`/api/voice/tts/health?${params.toString()}`);
    const data = await response.json();
    if (data.ok) {
      updateTtsStatus(`TTS ready: ${data.provider || "tts"} ${data.version || ""}`.trim());
      return;
    }
    updateTtsStatus(`TTS unavailable: ${data.error || data.detail || "unknown error"}`);
  } catch (error) {
    updateTtsStatus(`TTS test failed: ${error.message}`);
  } finally {
    testTtsButton.disabled = false;
  }
}

async function uploadKnowledgeFile() {
  const file = knowledgeUploadInput?.files?.[0];
  if (!file) {
    if (knowledgeUploadStatus) knowledgeUploadStatus.textContent = "请选择一个要保存到 docs/knowledge 的文件。";
    return;
  }
  if (uploadKnowledgeButton) uploadKnowledgeButton.disabled = true;
  if (knowledgeUploadStatus) knowledgeUploadStatus.textContent = "正在上传到 docs/knowledge...";
  try {
    const text = await readableFileText(file);
    const dataUrl = text ? null : await fileToDataUrl(file);
    const response = await fetch("/api/docs/knowledge/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: file.name,
        mime_type: file.type || "application/octet-stream",
        size: file.size,
        text,
        data_url: dataUrl,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "上传失败");
    knowledgeBasePath = data.knowledge_base_path || knowledgeBasePath;
    if (knowledgePathInput) knowledgePathInput.value = knowledgeBasePath;
    if (knowledgeUploadStatus) knowledgeUploadStatus.textContent = `已保存：${data.path}`;
  } catch (error) {
    if (knowledgeUploadStatus) knowledgeUploadStatus.textContent = `上传失败：${error.message}`;
  } finally {
    if (uploadKnowledgeButton) uploadKnowledgeButton.disabled = false;
  }
}

function renderImageOutput(images, nodeIds = null, files = []) {
  const targets = nodeIds?.length
    ? nodeIds.map((id) => getNode(id)).filter(Boolean)
    : [...canvas.querySelectorAll("[data-node-type='image-out']")];
  const imageFiles = imageOutputFileMap(files);
  for (const module of targets) {
    const imageOutput = module.querySelector(".image-output-box");
    if (!imageOutput) continue;
    const imageList = images || [];
    module.dataset.outputImages = JSON.stringify(imageList);
    imageOutput.innerHTML = "";
    if (!imageList.length) {
      imageOutput.className = "image-output-box empty";
      imageOutput.textContent = "暂无图片输出";
      propagateOutputLinks(module.dataset.nodeId);
      continue;
    }
    imageOutput.className = "image-output-box";
    for (const imageUrl of imageList) {
      const fileInfo = imageFiles.get(imageUrl) || imageFiles.get(stripCacheBuster(imageUrl));
      const fullPath = fileInfo?.path || fileInfo?.url || imageUrl;
      const displayPath = displayImagePath(fileInfo, imageUrl);
      const card = document.createElement("div");
      card.className = "image-output-card";
      const previewButton = document.createElement("button");
      previewButton.className = "image-preview-button";
      previewButton.type = "button";
      previewButton.title = "点击放大查看";
      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = "Agent image output";
      previewButton.append(image);
      previewButton.addEventListener("click", (event) => {
        event.stopPropagation();
        openImageLightbox(imageUrl, fileInfo);
      });
      card.append(previewButton);
      const meta = document.createElement("div");
      meta.className = "image-output-meta";
      const pathLine = document.createElement("p");
      pathLine.className = "image-output-path";
      pathLine.title = fullPath || "";
      pathLine.textContent = fileInfo?.path
        ? `已保存：${displayPath}`
        : imageUrl.startsWith("data:") ? "图片来自运行结果，未保存为本地文件。" : `图片地址：${displayPath}`;
      meta.append(pathLine);
      const actions = document.createElement("div");
      actions.className = "image-output-actions";
      const zoomButton = document.createElement("button");
      zoomButton.className = "small-button image-zoom-action";
      zoomButton.type = "button";
      zoomButton.textContent = "放大查看";
      zoomButton.addEventListener("click", (event) => {
        event.stopPropagation();
        openImageLightbox(imageUrl, fileInfo);
      });
      actions.append(zoomButton);
      if (fileInfo?.path) {
        const copyButton = document.createElement("button");
        copyButton.className = "small-button secondary image-copy-path";
        copyButton.type = "button";
        copyButton.textContent = "复制路径";
        copyButton.addEventListener("click", async (event) => {
          event.stopPropagation();
          try {
            await navigator.clipboard.writeText(fileInfo.path);
            setHint("已复制图片保存路径。");
          } catch {
            setHint("当前浏览器没有允许复制权限，完整路径可在图片输出提示中查看。");
          }
        });
        actions.append(copyButton);
      }
      if (fileInfo?.url || imageUrl) {
        const link = document.createElement("a");
        link.className = "image-open-link";
        link.href = fileInfo?.url || imageUrl;
        link.target = "_blank";
        link.rel = "noopener";
        link.addEventListener("click", (event) => event.stopPropagation());
        link.textContent = "打开图片";
        actions.append(link);
      }
      meta.append(actions);
      card.append(meta);
      imageOutput.append(card);
    }
    propagateOutputLinks(module.dataset.nodeId);
  }
}

function imageOutputFileMap(files) {
  const map = new Map();
  for (const file of files || []) {
    const mime = String(file.mime_type || "").toLowerCase();
    const format = String(file.format || "").toLowerCase();
    const url = String(file.url || "");
    if (!url) continue;
    const isImage = mime.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "gif"].includes(format);
    if (!isImage) continue;
    map.set(url, file);
    map.set(stripCacheBuster(url), file);
  }
  return map;
}

function stripCacheBuster(url) {
  return String(url || "").split("?")[0];
}

function displayImagePath(fileInfo, imageUrl) {
  const raw = String(fileInfo?.path || fileInfo?.url || imageUrl || "");
  if (!raw) return "";
  const normalized = raw.replaceAll("\\", "/");
  const lower = normalized.toLowerCase();
  const marker = "/docs/outputs/";
  const outputIndex = lower.lastIndexOf(marker);
  if (outputIndex >= 0) return normalized.slice(outputIndex + 1);
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length > 3) return `.../${parts.slice(-3).join("/")}`;
  return raw;
}

function openImageLightbox(imageUrl, fileInfo = null) {
  let lightbox = document.querySelector("#imageLightbox");
  if (!lightbox) {
    lightbox = document.createElement("div");
    lightbox.id = "imageLightbox";
    lightbox.className = "image-lightbox";
    lightbox.hidden = true;
    lightbox.innerHTML = `
      <div class="image-lightbox-panel" role="dialog" aria-modal="true" aria-label="图片预览">
        <button class="image-lightbox-close" type="button" aria-label="关闭预览">×</button>
        <img alt="放大的图片输出" />
        <div class="image-lightbox-meta"></div>
      </div>
    `;
    document.body.append(lightbox);
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeImageLightbox();
    });
    lightbox.querySelector(".image-lightbox-close")?.addEventListener("click", closeImageLightbox);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !lightbox.hidden) closeImageLightbox();
    });
  }
  const image = lightbox.querySelector("img");
  const meta = lightbox.querySelector(".image-lightbox-meta");
  if (image) image.src = imageUrl;
  if (meta) {
    meta.innerHTML = "";
    const pathLine = document.createElement("p");
    pathLine.textContent = fileInfo?.path ? `已保存：${fileInfo.path}` : "未收到本地保存路径。";
    meta.append(pathLine);
    const link = document.createElement("a");
    link.href = fileInfo?.url || imageUrl;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "在新窗口打开";
    meta.append(link);
  }
  lightbox.hidden = false;
}

function closeImageLightbox() {
  const lightbox = document.querySelector("#imageLightbox");
  if (lightbox) lightbox.hidden = true;
}

function speakText(text, module = getNode("voice-output")) {
  const status = module?.querySelector(".voice-output-status");
  if (!("speechSynthesis" in window)) {
    if (status) status.textContent = "当前浏览器不支持语音输出";
    return;
  }
  if (!text.trim()) {
    if (status) status.textContent = "没有可朗读的文本";
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.onstart = () => status && (status.textContent = "正在朗读");
  utterance.onend = () => status && (status.textContent = "朗读完成");
  utterance.onerror = () => status && (status.textContent = "朗读失败");
  window.speechSynthesis.speak(utterance);
}

function stopSpeaking(module = getNode("voice-output")) {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const status = module?.querySelector(".voice-output-status");
    if (status) status.textContent = "已停止";
  }
}

function setupCanvas() {
  loadCanvasState();
  for (const runtime of canvas.querySelectorAll("[data-node-type='runtime']")) ensureRuntimePorts(runtime);
  for (const module of canvas.querySelectorAll(".module")) bindModule(module);
  canvas.addEventListener("click", clearPendingPort);
  selectRuntime(selectedRuntimeId);
  sizeCanvasToContent({ normalize: true });
  redrawLinks();
  applyDirectTransfers();
}

function bindPort(port) {
  const label = port.getAttribute("aria-label");
  if (label && !port.title) port.title = label;
  port.addEventListener("click", (event) => {
    event.stopPropagation();
    handlePortClick(port.dataset.port);
  });
}

function handlePortClick(portId) {
  const port = getPort(portId);
  const node = port ? nodeForPort(port) : null;
  if (!port || !node) return;
  if (node.dataset.nodeType === "runtime") selectRuntime(port.dataset.runtimeId);
  if (!pendingPort) {
    pendingPort = portId;
    setHint(`已选择 ${portLabel(portId)}，再点击匹配端口完成连接。`);
    markPendingPort();
    return;
  }
  if (pendingPort !== portId) addLink(pendingPort, portId);
  clearPendingPort();
}

function addLink(aPortId, bPortId) {
  const aPort = getPort(aPortId);
  const bPort = getPort(bPortId);
  const aNode = aPort ? nodeForPort(aPort) : null;
  const bNode = bPort ? nodeForPort(bPort) : null;
  if (!aPort || !bPort || !aNode || !bNode) return;
  if (aNode.dataset.nodeType !== "runtime" && bNode.dataset.nodeType !== "runtime") return addModuleToModuleLink(aPort, aNode, bPort, bNode);
  let runtimePort = aNode.dataset.nodeType === "runtime" ? aPort : bPort;
  const modulePort = aNode.dataset.nodeType === "runtime" ? bPort : aPort;
  const moduleNode = nodeForPort(modulePort);
  const runtimeNode = nodeForPort(runtimePort);
  if (!moduleNode || !runtimeNode || runtimeNode.dataset.nodeType !== "runtime") return setHint("模块之间不能直接相连。请选择模块端口和 Runtime 上对应的端口。");
  const connectsAs = modulePort.dataset.connectsAs || moduleNode.dataset.nodeType;
  if (runtimePort.dataset.accepts !== connectsAs) {
    const matchingRuntimePort = runtimePortForType(runtimeNode, connectsAs);
    if (!matchingRuntimePort) return setHint(`端口不匹配：${nodeLabel(moduleNode.dataset.nodeId)} 只能连到 Runtime 的 ${connectsAs} 端口。`);
    runtimePort = matchingRuntimePort;
  }
  const runtimeId = runtimePort.dataset.runtimeId;
  const moduleId = moduleNode.dataset.nodeId;
  const modulePortId = modulePort.dataset.port;
  const runtimePortId = runtimePort.dataset.port;
  const isOutputLoopback = ["chat", "output"].includes(connectsAs) && moduleNode.dataset.nodeType === "output" && links.some((link) => {
    const linkedRuntimePort = getPort(link.runtimePort);
    const linkedAccepts = linkedRuntimePort?.dataset.accepts;
    return link.runtimeId === runtimeId && link.moduleId === moduleId && ["chat", "output"].includes(linkedAccepts) && linkedAccepts !== connectsAs;
  });
  if (isOutputLoopback) return setHint("文本输出不能回接到产生它的同一个 Runtime，请连接到另一个 Runtime。");
  const allowMultipleOnRuntimePort = runtimePortAllowsMultiple(runtimePort, connectsAs);
  const allowMultipleOnModulePort = modulePortAllowsMultiple(modulePort, connectsAs);
  const exists = links.some((link) => link.runtimeId === runtimeId && link.moduleId === moduleId && link.modulePort === modulePortId && link.runtimePort === runtimePortId);
  if (exists) {
    links = links.filter((link) => !(link.runtimeId === runtimeId && link.moduleId === moduleId && link.modulePort === modulePortId && link.runtimePort === runtimePortId));
    setHint(`已取消 ${nodeLabel(moduleId)} 与 ${nodeLabel(runtimeId)} 的连接。`);
  } else {
    links = links.filter((link) => {
      const sameModulePort = link.modulePort === modulePortId;
      const sameRuntimePort = link.runtimeId === runtimeId && link.runtimePort === runtimePortId;
      return (allowMultipleOnModulePort || !sameModulePort) && (allowMultipleOnRuntimePort || !sameRuntimePort);
    });
    links.push({ runtimeId, runtimePort: runtimePortId, moduleId, modulePort: modulePortId });
    if (connectsAs === "file-export-skill") {
      const inputReady = ensureRuntimeTextInput(runtimeId, { silent: true });
      const fileOutputReady = ensureRuntimeFileOutput(runtimeId, { silent: true });
      const autoParts = [];
      if (inputReady.connected || inputReady.created) autoParts.push("文字输入");
      if (fileOutputReady.connected || fileOutputReady.created) autoParts.push("保存文件输出");
      setHint(autoParts.length
        ? `已连接 File Export Skill -> ${nodeLabel(runtimeId)}，并自动接好${autoParts.join("、")}。结果会显示在保存文件输出框。`
        : `已连接 File Export Skill -> ${nodeLabel(runtimeId)}。Runtime 结果会保存到 docs/outputs。`);
    } else if (connectsAs === "chart-skill") {
      const inputReady = ensureRuntimeTextInput(runtimeId, { silent: true });
      const textOutputReady = ensureRuntimeTextOutput(runtimeId, { silent: true });
      const fileOutputReady = ensureRuntimeFileOutput(runtimeId, { silent: true });
      const autoParts = [];
      if (inputReady.connected || inputReady.created) autoParts.push("文字输入");
      if (textOutputReady.connected || textOutputReady.created) autoParts.push("文本输出");
      if (fileOutputReady.connected || fileOutputReady.created) autoParts.push("保存文件输出");
      setHint(autoParts.length
        ? `已连接 Chart Skill -> ${nodeLabel(runtimeId)}，并自动接好${autoParts.join("、")}。PNG 会显示在保存文件输出框。`
        : `已连接 Chart Skill -> ${nodeLabel(runtimeId)}。图表会保存为 PNG。`);
    } else if (connectsAs === "mysql-skill" || connectsAs === "web-search-skill" || connectsAs === "web-scraper-skill" || connectsAs === "playwright-skill" || connectsAs === "github-skill" || connectsAs === "rss-skill" || connectsAs === "video-skill" || connectsAs === "demo-readiness-skill" || connectsAs === "document-write-skill") {
      const inputReady = ensureRuntimeTextInput(runtimeId, { silent: true });
      const outputReady = ensureRuntimeTextOutput(runtimeId, { silent: true });
      const autoParts = [];
      if (inputReady.connected || inputReady.created) autoParts.push("文字输入");
      if (outputReady.connected || outputReady.created) autoParts.push("文本输出");
      const skillName = connectsAs === "mysql-skill" ? "MySQL Skill" : connectsAs === "github-skill" ? "GitHub Code Skill" : connectsAs === "rss-skill" ? "RSS Skill" : connectsAs === "video-skill" ? "Video Subtitle Skill" : connectsAs === "web-scraper-skill" ? "Web Scraper Skill" : connectsAs === "playwright-skill" ? "Playwright Browser Skill" : connectsAs === "demo-readiness-skill" ? "Demo Readiness Skill" : connectsAs === "document-write-skill" ? "Document Write Skill" : "Web Search Skill";
      setHint(autoParts.length
        ? `已连接 ${skillName} -> ${nodeLabel(runtimeId)}，并自动接好${autoParts.join("、")}。结果会显示在文本输出框。`
        : `已连接 ${skillName} -> ${nodeLabel(runtimeId)}。输入接 Runtime，结果会显示在 Runtime 的文本输出框。`);
    } else {
      setHint(`已连接 ${nodeLabel(moduleId)} -> ${nodeLabel(runtimeId)}。`);
    }
  }
  selectRuntime(runtimeId);
  saveCanvasState();
  redrawLinks();
}

function ensureRuntimeFileOutput(runtimeId, { silent = false } = {}) {
  normalizeLinks();
  const runtimeNode = getNode(runtimeId);
  const runtimePort = runtimeNode ? runtimePortForType(runtimeNode, "file-output") : null;
  if (!runtimeNode || !runtimePort) return { ids: [], connected: false, created: false };
  const existingIds = moduleIdsForRuntimePort(runtimeId, "file-output").filter((id) => getNode(id)?.dataset.nodeType === "file-output");
  if (existingIds.length) return { ids: existingIds, connected: false, created: false };

  let created = false;
  let outputNode = [...canvas.querySelectorAll("[data-node-type='file-output']")]
    .find((node) => !links.some((link) => isRuntimeLink(link) && link.moduleId === node.dataset.nodeId && getPort(link.runtimePort)?.dataset.accepts === "file-output"));
  if (!outputNode) {
    const id = nextNodeId("file-output", true);
    outputNode = createCanvasModule("file-output", id, "保存文件输出");
    created = true;
  }
  const outputId = outputNode.dataset.nodeId;
  const modulePort = getPort(outputId) || outputNode.querySelector(".module-port");
  if (!modulePort) return { ids: [], connected: false, created };
  links = links.filter((link) => !(isRuntimeLink(link) && link.modulePort === modulePort.dataset.port && getPort(link.runtimePort)?.dataset.accepts === "file-output"));
  links.push({ runtimeId, runtimePort: runtimePort.dataset.port, moduleId: outputId, modulePort: modulePort.dataset.port });
  normalizeLinks();
  sizeCanvasToContent({ normalize: false });
  redrawLinks();
  if (!silent) setHint(`已为 ${nodeLabel(runtimeId)} 接好保存文件输出框。`);
  return { ids: [outputId], connected: true, created };
}

function ensureRuntimeTextOutput(runtimeId, { silent = false } = {}) {
  normalizeLinks();
  const runtimeNode = getNode(runtimeId);
  const runtimePort = runtimeNode ? runtimePortForType(runtimeNode, "output") : null;
  if (!runtimeNode || !runtimePort) return { ids: [], connected: false, created: false };
  const existingIds = moduleIdsForRuntimePort(runtimeId, "output").filter((id) => getNode(id)?.dataset.nodeType === "output");
  if (existingIds.length) return { ids: existingIds, connected: false, created: false };

  let created = false;
  let outputNode = [...canvas.querySelectorAll("[data-node-type='output']")]
    .find((node) => !links.some((link) => isRuntimeLink(link) && link.moduleId === node.dataset.nodeId && getPort(link.runtimePort)?.dataset.accepts === "output"));
  if (!outputNode) {
    const id = nextNodeId("text-output", true);
    outputNode = createCanvasModule("output", id, "文本输出");
    created = true;
  }
  const outputId = outputNode.dataset.nodeId;
  const modulePort = getPort(outputId) || outputNode.querySelector(".module-port");
  if (!modulePort) return { ids: [], connected: false, created };
  links = links.filter((link) => !(isRuntimeLink(link) && link.modulePort === modulePort.dataset.port && getPort(link.runtimePort)?.dataset.accepts === "output"));
  links.push({ runtimeId, runtimePort: runtimePort.dataset.port, moduleId: outputId, modulePort: modulePort.dataset.port });
  normalizeLinks();
  sizeCanvasToContent({ normalize: false });
  redrawLinks();
  if (!silent) setHint(`已为 ${nodeLabel(runtimeId)} 接好文本输出框。`);
  return { ids: [outputId], connected: true, created };
}

function ensureRuntimeTextInput(runtimeId, { silent = false } = {}) {
  normalizeLinks();
  const runtimeNode = getNode(runtimeId);
  const runtimePort = runtimeNode ? runtimePortForType(runtimeNode, "chat") : null;
  if (!runtimeNode || !runtimePort) return { ids: [], connected: false, created: false };
  const existingInputTypes = ["chat", "voice-in", "image", "file", "knowledge"];
  const hasAnyInput = existingInputTypes.some((type) => moduleIdsForRuntimePort(runtimeId, type).length > 0);
  if (hasAnyInput) return { ids: moduleIdsForRuntimePort(runtimeId, "chat"), connected: false, created: false };

  let created = false;
  let inputNode = [...canvas.querySelectorAll("[data-node-type='chat']")]
    .find((node) => !links.some((link) => isRuntimeLink(link) && link.moduleId === node.dataset.nodeId && getPort(link.runtimePort)?.dataset.accepts === "chat"));
  if (!inputNode) {
    const id = nextNodeId("chat-input", true);
    inputNode = createCanvasModule("chat", id, "文字输入");
    const input = textInputForNode(id);
    if (input) input.value = "";
    created = true;
  }
  const inputId = inputNode.dataset.nodeId;
  const modulePort = getPort(inputId) || inputNode.querySelector(".module-port");
  if (!modulePort) return { ids: [], connected: false, created };
  links = links.filter((link) => !(isRuntimeLink(link) && link.modulePort === modulePort.dataset.port && getPort(link.runtimePort)?.dataset.accepts === "chat"));
  links.push({ runtimeId, runtimePort: runtimePort.dataset.port, moduleId: inputId, modulePort: modulePort.dataset.port });
  normalizeLinks();
  sizeCanvasToContent({ normalize: false });
  redrawLinks();
  if (!silent) setHint(`已为 ${nodeLabel(runtimeId)} 接好文字输入框。`);
  return { ids: [inputId], connected: true, created };
}

function addModuleToModuleLink(aPort, aNode, bPort, bNode) {
  if ([aNode.dataset.nodeType, bNode.dataset.nodeType].some((type) => ["mysql-skill", "web-search-skill", "web-scraper-skill", "playwright-skill", "github-skill", "rss-skill", "video-skill", "demo-readiness-skill", "document-write-skill", "file-export-skill", "chart-skill"].includes(type))) {
    return setHint("Skill 只连接 Agent Runtime。请把输入框和输出框也接到同一个 Runtime，系统会把 Skill 结果写入对应输出框。");
  }
  const candidate = directModuleLinkCandidate(aPort, aNode, bPort, bNode);
  if (!candidate) {
    return setHint("普通模块只能按同类型连接：输入框 -> 保存流程、保存流程 -> 输出框，或输出对象 -> 同类型输入框。");
  }
  const exists = links.some((link) => isDirectLink(link)
    && link.sourceId === candidate.sourceId
    && link.sourcePort === candidate.sourcePort
    && link.targetId === candidate.targetId
    && link.targetPort === candidate.targetPort);
  if (exists) {
    links = links.filter((link) => !(isDirectLink(link)
      && link.sourceId === candidate.sourceId
      && link.sourcePort === candidate.sourcePort
      && link.targetId === candidate.targetId
      && link.targetPort === candidate.targetPort));
    setHint(`已取消 ${nodeLabel(candidate.sourceId)} -> ${nodeLabel(candidate.targetId)} 的同类型传递。`);
  } else {
    links.push(candidate);
    applyDirectTransfers();
    setHint(`已连接 ${nodeLabel(candidate.sourceId)} -> ${nodeLabel(candidate.targetId)}（${mediaTypeLabel(candidate.mediaType)}）。`);
  }
  saveCanvasState();
  redrawLinks();
}

function directModuleLinkCandidate(aPort, aNode, bPort, bNode) {
  return directModuleLinkFromTo(aPort, aNode, bPort, bNode) || directModuleLinkFromTo(bPort, bNode, aPort, aNode);
}

function directModuleLinkFromTo(sourcePort, sourceNode, targetPort, targetNode) {
  if (!sourcePort || !sourceNode || !targetPort || !targetNode || sourceNode === targetNode) return null;
  const sourceType = directSourceMediaForPort(sourcePort, sourceNode, targetNode);
  const targetType = directTargetMediaForPort(targetPort, targetNode, sourceNode);
  if (!compatibleMediaTypes(sourceType, targetType)) return null;
  return {
    kind: "module",
    sourceId: sourceNode.dataset.nodeId,
    sourcePort: sourcePort.dataset.port,
    targetId: targetNode.dataset.nodeId,
    targetPort: targetPort.dataset.port,
    mediaType: sourceType,
  };
}

function directSourceMediaForPort(port, sourceNode, targetNode) {
  const outputMedia = outputMediaForPort(port, sourceNode);
  if (outputMedia) return outputMedia;
  if (targetNode?.dataset.nodeType === "saved-flow") return inputMediaForPort(port, sourceNode);
  return "";
}

function directTargetMediaForPort(port, targetNode, sourceNode) {
  const workflowInputMedia = workflowInputMediaForPort(port, targetNode);
  if (workflowInputMedia) return workflowInputMedia;
  const outputSinkMedia = outputSinkMediaForPort(port, targetNode);
  if (outputSinkMedia) return outputSinkMedia;
  if (["output", "image-out", "voice-out", "saved-flow"].includes(sourceNode?.dataset.nodeType || "")) return inputMediaForPort(port, targetNode);
  return "";
}

function compatibleMediaTypes(sourceType, targetType) {
  return sourceType && targetType && sourceType === targetType;
}

function outputMediaForPort(port, node) {
  if (!node) return "";
  if (port?.dataset.workflowOutputMedia) return port.dataset.workflowOutputMedia;
  if (port?.dataset.outputMedia) return port.dataset.outputMedia;
  if (node.dataset.nodeType === "output" && port?.dataset.connectsAs === "chat") return "text";
  if (node.dataset.nodeType === "image-out" && port?.dataset.connectsAs === "image") return "image";
  if (node.dataset.nodeType === "voice-out" && port?.dataset.connectsAs === "voice-in") return "voice";
  return "";
}

function inputMediaForPort(port, node) {
  if (!node) return "";
  if (port?.dataset.inputMedia) return port.dataset.inputMedia;
  const inputTypes = {
    chat: "text",
    "voice-in": "voice",
    image: "image",
    file: "file",
    knowledge: "knowledge",
  };
  return inputTypes[node.dataset.nodeType] || "";
}

function workflowInputMediaForPort(port, node) {
  if (!node || node.dataset.nodeType !== "saved-flow") return "";
  if (port?.dataset.workflowInputMedia) return port.dataset.workflowInputMedia;
  return "";
}

function outputSinkMediaForPort(port, node) {
  if (!node) return "";
  if (port?.dataset.outputSinkMedia) return port.dataset.outputSinkMedia;
  const sinkTypes = {
    output: "text",
    "image-out": "image",
    "voice-out": "voice",
  };
  if (port?.dataset.port === node.dataset.nodeId) return sinkTypes[node.dataset.nodeType] || "";
  return "";
}

function hasDirectOutputSink(sourceNodeId) {
  return links.some((link) => {
    if (!isDirectLink(link) || link.sourceId !== sourceNodeId) return false;
    const targetNode = getNode(link.targetId);
    return Boolean(outputSinkMediaForPort(getPort(link.targetPort), targetNode));
  });
}

function hasSavedFlowConsumer(sourceNodeId) {
  return hasDirectOutputSink(sourceNodeId) || links.some((link) => isRuntimeLink(link)
    && link.moduleId === sourceNodeId
    && ["chat", "image", "voice-in"].includes(getPort(link.runtimePort)?.dataset.accepts));
}

function feedSavedWorkflowOutputsFromRuntime(runtimeId, outputPayload) {
  const outputByType = {
    output: {
      text: outputPayload.text || "",
      images: [],
      mediaTypes: outputPayload.text ? ["text"] : [],
    },
    "image-out": {
      text: "",
      images: outputPayload.images || [],
      mediaTypes: outputPayload.images?.length ? ["image"] : [],
    },
    "voice-out": {
      text: outputPayload.text || "",
      images: [],
      mediaTypes: outputPayload.text ? ["voice"] : [],
    },
  };
  for (const [runtimePortType, payload] of Object.entries(outputByType)) {
    const savedFlowIds = moduleIdsForRuntimePort(runtimeId, runtimePortType)
      .filter((id) => getNode(id)?.dataset.nodeType === "saved-flow");
    for (const savedFlowId of savedFlowIds) {
      setSavedWorkflowInputPayload(getNode(savedFlowId), normalizeSavedWorkflowPayload(payload));
    }
  }
}

function mediaTypeLabel(mediaType) {
  const labels = { text: "文本", image: "图片", voice: "语音", file: "文件", knowledge: "知识库" };
  return labels[mediaType] || mediaType;
}

function connectedModulesForRuntime(runtimeId) {
  return [...new Set(links.filter((link) => isRuntimeLink(link) && link.runtimeId === runtimeId).map((link) => link.moduleId))];
}

function inputLinksForRuntime(runtimeId, inputType) {
  normalizeLinks();
  return links.filter((link) => isRuntimeLink(link) && link.runtimeId === runtimeId && getPort(link.runtimePort)?.dataset.accepts === inputType);
}

function moduleIdsForRuntimePort(runtimeId, inputType) {
  return [...new Set(inputLinksForRuntime(runtimeId, inputType).map((link) => link.moduleId))];
}

function runtimePortAllowsMultiple(runtimePort, connectsAs) {
  return ["chat", "output"].includes(runtimePort.dataset.accepts || connectsAs);
}

function runtimePortForType(runtimeNode, accepts) {
  return runtimeNode.querySelector(`.runtime-port[data-accepts="${cssEscape(accepts)}"]`);
}

function normalizeLinks() {
  const normalized = [];
  const seen = new Set();
  for (const link of links) {
    if (isDirectLink(link)) {
      const sourceNode = getNode(link.sourceId);
      const targetNode = getNode(link.targetId);
      const sourcePort = getPort(link.sourcePort);
      const targetPort = getPort(link.targetPort);
      if (!sourceNode || !targetNode || !sourcePort || !targetPort) continue;
      const candidate = directModuleLinkCandidate(sourcePort, sourceNode, targetPort, targetNode);
      if (!candidate) continue;
      const key = `m|${candidate.sourceId}|${candidate.sourcePort}|${candidate.targetId}|${candidate.targetPort}`;
      if (!seen.has(key)) {
        seen.add(key);
        normalized.push(candidate);
      }
      continue;
    }
    const moduleNode = getNode(link.moduleId);
    const runtimeNode = getNode(link.runtimeId);
    const modulePort = getPort(link.modulePort || link.moduleId);
    let runtimePort = getPort(link.runtimePort);
    if (!moduleNode || !runtimeNode || !modulePort || !runtimePort) continue;

    const connectsAs = modulePort.dataset.connectsAs || moduleNode.dataset.nodeType;
    if (runtimePort.dataset.accepts !== connectsAs) {
      runtimePort = runtimePortForType(runtimeNode, connectsAs) || runtimePort;
    }

    const next = {
      runtimeId: runtimeNode.dataset.nodeId,
      runtimePort: runtimePort.dataset.port,
      moduleId: moduleNode.dataset.nodeId,
      modulePort: modulePort.dataset.port,
    };
    const key = `${next.runtimeId}|${next.runtimePort}|${next.moduleId}|${next.modulePort}`;
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(next);
    }
  }
  links = normalized;
}

function isRuntimeLink(link) {
  return Boolean(link?.runtimeId && link?.moduleId);
}

function isDirectLink(link) {
  return link?.kind === "module" || Boolean(link?.sourceId && link?.targetId);
}

function linkTouchesNode(link, nodeId) {
  return isDirectLink(link)
    ? link.sourceId === nodeId || link.targetId === nodeId
    : link.runtimeId === nodeId || link.moduleId === nodeId;
}

function modulePortAllowsMultiple(modulePort, connectsAs) {
  const moduleNode = nodeForPort(modulePort);
  if (connectsAs !== "chat") return false;
  return ["chat", "output"].includes(moduleNode?.dataset.nodeType || "");
}

function selectRuntime(runtimeId) {
  selectedRuntimeId = runtimeId;
  markSelectedRuntime();
  saveCanvasState();
}

function markSelectedRuntime() {
  for (const node of canvas.querySelectorAll("[data-node-type='runtime']")) node.classList.toggle("selected-runtime", node.dataset.nodeId === selectedRuntimeId);
}

function addRuntime() {
  const count = canvas.querySelectorAll("[data-node-type='runtime']").length + 1;
  const id = `runtime-${Date.now()}`;
  const section = document.createElement("section");
  section.className = "module module-runtime";
  section.dataset.nodeId = id;
  section.dataset.nodeType = "runtime";
  section.style.left = "560px";
  section.style.top = "820px";
  section.innerHTML = runtimeHtml(id, count);
  canvas.append(section);
  placeModuleAwayFromRuntime(section, "runtime");
  bindModule(section);
  sizeCanvasToContent({ normalize: false });
  selectRuntime(id);
  saveCanvasState();
}

function addVoiceRuntime() {
  const count = canvas.querySelectorAll("[data-runtime-kind='voice-output']").length + 1;
  const id = `voice-runtime-${Date.now()}`;
  const section = document.createElement("section");
  section.className = "module module-runtime voice-runtime";
  section.dataset.nodeId = id;
  section.dataset.nodeType = "runtime";
  section.dataset.runtimeKind = "voice-output";
  section.style.left = "560px";
  section.style.top = "820px";
  section.innerHTML = voiceRuntimeHtml(id, count);
  canvas.append(section);
  placeModuleAwayFromRuntime(section, "voice-runtime");
  bindModule(section);
  sizeCanvasToContent({ normalize: false });
  selectRuntime(id);
  saveCanvasState();
}

function centerSelectedRuntime() {
  const runtime = getNode(selectedRuntimeId) || canvas.querySelector("[data-node-type='runtime']");
  const shell = canvas.parentElement;
  if (!runtime || !shell) return;
  const left = parseFloat(runtime.style.left || "0") * canvasZoom;
  const top = parseFloat(runtime.style.top || "0") * canvasZoom;
  shell.scrollTo({ left: Math.max(0, left + runtime.offsetWidth * canvasZoom / 2 - shell.clientWidth / 2), top: Math.max(0, top + runtime.offsetHeight * canvasZoom / 2 - shell.clientHeight / 2), behavior: "smooth" });
}

function setCanvasZoom(nextZoom) {
  const shell = canvas.parentElement;
  const oldZoom = canvasZoom;
  const center = shell ? { x: (shell.scrollLeft + shell.clientWidth / 2) / oldZoom, y: (shell.scrollTop + shell.clientHeight / 2) / oldZoom } : null;
  canvasZoom = Math.max(0.5, Math.min(1.75, Math.round(nextZoom * 100) / 100));
  applyCanvasView();
  zoomResetButton.textContent = `${Math.round(canvasZoom * 100)}%`;
  if (shell && center) {
    shell.scrollLeft = Math.max(0, center.x * canvasZoom - shell.clientWidth / 2);
    shell.scrollTop = Math.max(0, center.y * canvasZoom - shell.clientHeight / 2);
  }
}

function applyCanvasView() {
  const transform = `scale(${canvasZoom})`;
  canvas.style.transform = transform;
  linkLayer.style.transform = transform;
  const baseWidth = parseFloat(canvas.dataset.baseWidth || canvas.style.width || `${canvas.offsetWidth}`);
  const baseHeight = parseFloat(canvas.dataset.baseHeight || canvas.style.height || `${canvas.offsetHeight}`);
  canvas.parentElement.style.setProperty("--scaled-canvas-width", `${baseWidth * canvasZoom}px`);
  canvas.parentElement.style.setProperty("--scaled-canvas-height", `${baseHeight * canvasZoom}px`);
}

function clearPendingPort() {
  pendingPort = null;
  markPendingPort();
}

function markPendingPort() {
  document.body.classList.toggle("runtime-port-peek", Boolean(pendingPort));
  const pending = pendingPort ? getPort(pendingPort) : null;
  const pendingNode = pending ? nodeForPort(pending) : null;
  for (const port of canvas.querySelectorAll(".port")) {
    const portNode = nodeForPort(port);
    port.classList.toggle("pending", port.dataset.port === pendingPort);
    port.classList.toggle("compatible", canConnectPorts(pending, pendingNode, port, portNode));
  }
  updateRuntimePortVisibility();
}

function markConnectedPorts() {
  for (const port of canvas.querySelectorAll(".port.connected")) {
    port.classList.remove("connected");
  }
  for (const link of links) {
    const ports = isDirectLink(link)
      ? [getPort(link.sourcePort), getPort(link.targetPort)]
      : [getPort(link.modulePort || link.moduleId), getPort(link.runtimePort)];
    for (const port of ports) {
      if (port) port.classList.add("connected");
    }
  }
  updateRuntimePortVisibility();
}

function updateRuntimePortVisibility() {
  const isPeeking = Boolean(pendingPort);
  for (const port of canvas.querySelectorAll(".runtime-port")) {
    const isActive = port.classList.contains("connected") || port.classList.contains("pending") || port.classList.contains("compatible");
    port.style.opacity = isActive ? "1" : isPeeking ? "0.28" : "0";
    port.style.pointerEvents = isActive || isPeeking ? "auto" : "none";
  }
}

function portConnectionType(port, node) {
  if (!port || !node) return "";
  return port.dataset.accepts || port.dataset.connectsAs || node.dataset.nodeType || "";
}

function canConnectPorts(aPort, aNode, bPort, bNode) {
  if (!pendingPort || !aPort || !aNode || !bPort || !bNode || aPort === bPort || aNode === bNode) return false;
  if (aNode.dataset.nodeType === "runtime" || bNode.dataset.nodeType === "runtime") {
    const runtimePort = aNode.dataset.nodeType === "runtime" ? aPort : bPort;
    const modulePort = aNode.dataset.nodeType === "runtime" ? bPort : aPort;
    const moduleNode = nodeForPort(modulePort);
    if (!moduleNode || moduleNode.dataset.nodeType === "runtime") return false;
    const connectsAs = modulePort.dataset.connectsAs || moduleNode.dataset.nodeType;
    return runtimePort.dataset.accepts === connectsAs;
  }
  return Boolean(directModuleLinkCandidate(aPort, aNode, bPort, bNode));
}

function enableDrag(module) {
  const dragSurface = module.dataset.nodeType === "runtime" ? module : module.querySelector(".drag-handle");
  if (!dragSurface) return;
  dragSurface.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".port") || event.target.closest("input, textarea, select, button")) return;
    if (module.dataset.nodeType !== "runtime" && !event.target.closest(".drag-handle")) return;
    if (module.dataset.nodeType === "runtime") selectRuntime(module.dataset.nodeId);
    module.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const startY = event.clientY;
    const startLeft = parseFloat(module.style.left || "0");
    const startTop = parseFloat(module.style.top || "0");
    const move = (moveEvent) => {
      let nextLeft = startLeft + (moveEvent.clientX - startX) / canvasZoom;
      let nextTop = startTop + (moveEvent.clientY - startY) / canvasZoom;
      if (nextLeft < 24) {
        shiftAllModules(24 - nextLeft, 0);
        nextLeft = 24;
      }
      if (nextTop < 24) {
        shiftAllModules(0, 24 - nextTop);
        nextTop = 24;
      }
      module.style.left = `${nextLeft}px`;
      module.style.top = `${nextTop}px`;
      sizeCanvasToContent({ normalize: false });
      redrawLinks();
    };
    const up = () => {
      module.removeEventListener("pointermove", move);
      module.removeEventListener("pointerup", up);
      sizeCanvasToContent({ normalize: true });
      saveCanvasState();
    };
    module.addEventListener("pointermove", move);
    module.addEventListener("pointerup", up);
  });
}

function redrawLinks() {
  normalizeLinks();
  markConnectedPorts();
  markPendingPort();
  sizeCanvasToContent({ normalize: false });
  const canvasRect = canvas.getBoundingClientRect();
  linkLayer.setAttribute("viewBox", `0 0 ${canvasRect.width} ${canvasRect.height}`);
  linkLayer.innerHTML = "";
  for (const link of links) {
    const fromPort = isDirectLink(link) ? getPort(link.sourcePort) : getPort(link.modulePort || link.moduleId);
    const toPort = isDirectLink(link) ? getPort(link.targetPort) : getPort(link.runtimePort);
    if (!fromPort || !toPort) continue;
    const from = portCenter(fromPort, canvasRect);
    const to = portCenter(toPort, canvasRect);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const mid = Math.max(60, Math.abs(to.x - from.x) * 0.45);
    path.setAttribute("d", `M ${from.x} ${from.y} C ${from.x + mid} ${from.y}, ${to.x - mid} ${to.y}, ${to.x} ${to.y}`);
    path.setAttribute("class", isDirectLink(link) ? "user-link direct-link" : "user-link");
    linkLayer.append(path);
  }
}

function getPort(portId) {
  return canvas.querySelector(`[data-port="${cssEscape(portId)}"]`);
}

function getNode(nodeId) {
  return canvas.querySelector(`[data-node-id="${cssEscape(nodeId)}"]`);
}

function nodeForPort(port) {
  return port.closest("[data-node-id]");
}

function portCenter(port, canvasRect) {
  const rect = port.getBoundingClientRect();
  return { x: rect.left - canvasRect.left + rect.width / 2, y: rect.top - canvasRect.top + rect.height / 2 };
}

function nodeLabel(nodeId) {
  return getNode(nodeId)?.querySelector(".module-head p")?.textContent || nodeId;
}

function portLabel(portId) {
  const port = getPort(portId);
  const node = port ? nodeForPort(port) : null;
  if (!node) return portId;
  return node.dataset.nodeType === "runtime" ? `${nodeLabel(node.dataset.nodeId)} / ${port.dataset.accepts}` : nodeLabel(node.dataset.nodeId);
}

function focusNode(nodeId) {
  const node = getNode(nodeId);
  if (!node) return;
  selectedRuntimeId = node.dataset.nodeType === "runtime" ? nodeId : selectedRuntimeId;
  node.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
}

function setHint(message) {
  connectionHint.textContent = message;
}

function captureCanvasState({ normalize = true } = {}) {
  normalizeLinks();
  if (normalize) sizeCanvasToContent({ normalize: true });
  const nodes = {};
  for (const node of canvas.querySelectorAll(".module")) {
    nodes[node.dataset.nodeId] = { html: serializedNodeHtml(node), left: node.style.left, top: node.style.top };
  }
  return { nodes, links: [...links], selectedRuntimeId, canvasZoom };
}

function serializedNodeHtml(node) {
  const clone = node.cloneNode(true);
  const sourceFields = node.querySelectorAll("input, textarea, select");
  const cloneFields = clone.querySelectorAll("input, textarea, select");
  sourceFields.forEach((source, index) => {
    const target = cloneFields[index];
    if (!target) return;
    if (source.tagName === "TEXTAREA") {
      target.textContent = source.value;
      return;
    }
    if (source.tagName === "SELECT") {
      const values = new Set([...source.selectedOptions].map((option) => option.value));
      for (const option of target.options) option.toggleAttribute("selected", values.has(option.value));
      return;
    }
    if (source.type === "checkbox" || source.type === "radio") {
      target.toggleAttribute("checked", source.checked);
      return;
    }
    if (source.type !== "file") target.setAttribute("value", source.value);
  });
  return clone.outerHTML;
}

function saveCanvasState() {
  localStorage.setItem(stateKey, JSON.stringify(captureCanvasState()));
}

function loadCanvasState() {
  const raw = localStorage.getItem(stateKey);
  if (!raw) {
    links = [...defaultLinks];
    return;
  }
  try {
    restoreCanvasState(JSON.parse(raw), { bind: false, persist: false });
  } catch {
    links = [...defaultLinks];
  }
}

function restoreCanvasState(saved, { bind = true, persist = true } = {}) {
  canvas.innerHTML = "";
  for (const nodeData of Object.values(saved.nodes || {})) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = nodeData.html;
    const node = wrapper.firstElementChild;
    if (!node) continue;
    node.style.left = nodeData.left;
    node.style.top = nodeData.top;
    canvas.append(node);
  }
  for (const runtime of canvas.querySelectorAll("[data-node-type='runtime']")) ensureRuntimePorts(runtime);
  links = Array.isArray(saved.links)
    ? saved.links
        .map((link) => isDirectLink(link) ? link : ({ ...link, modulePort: link.modulePort || link.moduleId }))
        .filter((link) => isDirectLink(link)
          ? getNode(link.sourceId) && getNode(link.targetId) && getPort(link.sourcePort) && getPort(link.targetPort)
          : getNode(link.runtimeId) && getNode(link.moduleId) && getPort(link.runtimePort) && getPort(link.modulePort))
    : [...defaultLinks];
  selectedRuntimeId = getNode(saved.selectedRuntimeId)?.dataset.nodeId || canvas.querySelector("[data-node-type='runtime']")?.dataset.nodeId || "runtime-1";
  canvasZoom = typeof saved.canvasZoom === "number" ? Math.max(0.5, Math.min(1.75, saved.canvasZoom)) : 1;
  if (bind) {
    for (const module of canvas.querySelectorAll(".module")) bindModule(module);
    fillModelSelects();
  }
  markSelectedRuntime();
  sizeCanvasToContent({ normalize: true });
  applyCanvasView();
  zoomResetButton.textContent = `${Math.round(canvasZoom * 100)}%`;
  redrawLinks();
  applyDirectTransfers();
  if (persist) saveCanvasState();
}

function ensureRuntimePorts(runtime) {
  const id = runtime.dataset.nodeId;
  const voiceRuntime = runtime.dataset.runtimeKind === "voice-output";
  const ports = voiceRuntime ? [
    ["chat", "runtime-chat", "Voice Runtime 文本/转写输入端口"],
    ["llm", "runtime-llm", "Voice Runtime LLM 端口"],
    ["output", "runtime-output", "Voice Runtime 朗读稿输出端口"],
  ] : [
    ["knowledge", "runtime-knowledge", "Runtime 知识库端口"],
    ["auto-skill", "runtime-auto-skill", "Runtime Auto Skill Detect 端口"],
    ["mysql-skill", "runtime-mysql-skill", "Runtime MySQL Skill 端口"],
    ["web-search-skill", "runtime-web-search-skill", "Runtime Web Search Skill 端口"],
    ["web-scraper-skill", "runtime-web-scraper-skill", "Runtime Web Scraper Skill 端口"],
    ["playwright-skill", "runtime-playwright-skill", "Runtime Playwright Browser Skill 端口"],
    ["github-skill", "runtime-github-skill", "Runtime GitHub Code Skill 端口"],
    ["rss-skill", "runtime-rss-skill", "Runtime RSS Skill 端口"],
    ["video-skill", "runtime-video-skill", "Runtime Video Subtitle Skill 端口"],
    ["history-skill", "runtime-history-skill", "Runtime History Skill 端口"],
    ["demo-readiness-skill", "runtime-demo-readiness-skill", "Runtime Demo Readiness Skill 端口"],
    ["document-write-skill", "runtime-document-write-skill", "Runtime Document Write Skill 端口"],
    ["file-export-skill", "runtime-file-export-skill", "Runtime File Export Skill 端口"],
    ["chart-skill", "runtime-chart-skill", "Runtime Chart Skill 端口"],
    ["slack", "runtime-slack", "Runtime Slack 输出端口"],
    ["file-output", "runtime-file-output", "Runtime Save File 输出端口"],
  ];
  for (const [accepts, className, label] of ports) {
    if (runtime.querySelector(`[data-port="${id}:${accepts}"]`)) continue;
    const button = document.createElement("button");
    button.className = `port runtime-port ${className}`;
    button.dataset.port = `${id}:${accepts}`;
    button.dataset.runtimeId = id;
    button.dataset.accepts = accepts;
    button.type = "button";
    button.setAttribute("aria-label", label);
    runtime.prepend(button);
  }
}

function newWorkflow() {
  if (!window.confirm("新建会清空当前画布，继续？")) return;
  selectedImage = null;
  selectedFile = null;
  selectedAudio = null;
  pendingPort = null;
  selectedRuntimeId = "runtime-1";
  currentWorkflowId = workflowId();
  currentWorkflowName = "未保存流程";
  if (workflowNameInput) workflowNameInput.value = "";
  storeCurrentWorkflow();
  links = [...defaultLinks];
  canvasZoom = 1;
  canvas.innerHTML = defaultCanvasMarkup;
  for (const module of canvas.querySelectorAll(".module")) bindModule(module);
  fillModelSelects();
  markSelectedRuntime();
  sizeCanvasToContent({ normalize: true });
  applyCanvasView();
  zoomResetButton.textContent = "100%";
  redrawLinks();
  saveCanvasState();
  renderHistoryRecords();
  setHint("已新建默认流程。");
}

function loadSavedWorkflows() {
  try {
    const workflows = JSON.parse(localStorage.getItem(workflowsKey) || "[]");
    return Array.isArray(workflows) ? workflows : [];
  } catch {
    return [];
  }
}

function storeSavedWorkflows(workflows) {
  localStorage.setItem(workflowsKey, JSON.stringify(workflows));
}

async function syncWorkflowToServer(workflow) {
  const response = await fetch("/api/workflows", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: workflow.id,
      name: workflow.name,
      savedAt: workflow.savedAt,
      state: workflow.state,
      voice: workflow.voice || {
        enabled: true,
        mode: "push_to_talk",
        stt_provider: "browser",
        tts_provider: "browser",
        barge_in: true,
        auto_continue: false,
      },
      interface: workflow.interface || inferModuleGroupInterface(workflow.state),
    }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "同步 workflow 失败");
  return data;
}

function voiceAgentUrl(workflowId) {
  return `/agents/${encodeURIComponent(workflowId)}/voice`;
}

function voiceOutputStudioUrl(workflowId) {
  return `/voice-output/${encodeURIComponent(workflowId)}/studio`;
}

function isVoiceOutputWorkflow(workflow) {
  return workflow?.voice?.type === "voice-output-workflow" || workflow?.interface?.type === "voice-output-workflow";
}

function defaultVoiceOutputProfile() {
  return {
    type: "voice-output-workflow",
    enabled: true,
    mode: "text_to_speech_agent",
    input_media: "text",
    output_media: "audio",
    stt_provider: "stt-provider-api-or-text",
    tts_provider: ttsProvider || "cosyvoice",
    tts_api_url: ttsApiUrl || "http://127.0.0.1:9880",
    tts_default_voice: ttsDefaultVoice || "default",
    tts_output_format: ttsOutputFormat || "wav",
    llm_provider: "openai_compatible",
    llm_model: localDefaultModel || "qwen3:8b",
    persona: "温柔、清晰、可信赖的中文旁白",
    style: "storytelling",
    emotion: "warm",
    language: "zh-CN",
    speed: 1,
    pitch: 1,
    volume: 1,
    use_ai_performance: true,
  };
}

function voiceOutputWorkflowInterface(workflowId) {
  return {
    type: "voice-output-workflow",
    route: voiceOutputStudioUrl(workflowId),
    input: { direction: "input", type: "chat", mediaTypes: ["text"], label: "文本/转写" },
    output: { direction: "output", type: "output", mediaTypes: ["text", "audio"], label: "朗读稿/音频" },
  };
}

function createVoiceOutputWorkflowState(profile = defaultVoiceOutputProfile()) {
  const model = escapeHtml(profile.llm_model || localDefaultModel || "qwen3:8b");
  return {
    nodes: {
      "voice-transcript-input": {
        left: "260px",
        top: "260px",
        html: `
          <section class="module module-chat" data-node-id="voice-transcript-input" data-node-type="chat" style="left: 260px; top: 260px;">
            <button class="port module-port port-right" data-port="voice-transcript-input" data-input-media="text" type="button" aria-label="连接文本或语音转写输入"></button>
            <div class="module-head drag-handle">
              <p>文本/转写输入</p>
              <button class="delete-module" data-delete-node="voice-transcript-input" type="button" aria-label="删除文本/转写输入">×</button>
            </div>
            <textarea class="text-input" placeholder="输入要朗读的文本，或放入 STTProvider 返回的 transcript">把这里替换为要朗读的文本。</textarea>
          </section>
        `,
      },
      "voice-llm-input": {
        left: "600px",
        top: "260px",
        html: `
          <section class="module module-llm" data-node-id="voice-llm-input" data-node-type="llm" data-provider="openai_compatible" style="left: 600px; top: 260px;">
            <button class="port module-port port-bottom" data-port="voice-llm-input" type="button" aria-label="连接本地 LLM"></button>
            <div class="module-head drag-handle">
              <p>Voice LLM</p>
              <button class="delete-module" data-delete-node="voice-llm-input" type="button" aria-label="删除 Voice LLM">×</button>
            </div>
            <label>语音表演改写模型</label>
            <select class="model-select" data-provider="openai_compatible"><option value="${model}" selected>${model}</option></select>
          </section>
        `,
      },
      "voice-runtime-1": {
        left: "520px",
        top: "520px",
        html: `
          <section class="module module-runtime voice-runtime selected-runtime" data-node-id="voice-runtime-1" data-node-type="runtime" data-runtime-kind="voice-output" style="left: 520px; top: 520px;">
            <button class="port runtime-port runtime-chat" data-port="voice-runtime-1:chat" data-runtime-id="voice-runtime-1" data-accepts="chat" type="button" aria-label="Voice Runtime 文本/转写输入端口"></button>
            <button class="port runtime-port runtime-llm" data-port="voice-runtime-1:llm" data-runtime-id="voice-runtime-1" data-accepts="llm" type="button" aria-label="Voice Runtime LLM 端口"></button>
            <button class="port runtime-port runtime-output" data-port="voice-runtime-1:output" data-runtime-id="voice-runtime-1" data-accepts="output" type="button" aria-label="Voice Runtime 朗读稿输出端口"></button>
            <div class="module-head drag-handle centered">
              <p>Voice Runtime</p>
              <button class="delete-module" data-delete-node="voice-runtime-1" type="button" aria-label="删除 Voice Runtime">×</button>
            </div>
            <div class="runtime-core">
              <div class="runtime-icon">AI</div>
              <div>
                <strong>等待调音</strong>
                <span>Transcript · Voice LLM · TTS Provider</span>
              </div>
            </div>
            <div class="file-preview voice-runtime-provider-summary">语音 workflow 只保留文本/transcript、Voice LLM、Voice Runtime、朗读稿输出；实际音频由 TTSProvider API 生成。</div>
          </section>
        `,
      },
      "voice-script-output": {
        left: "900px",
        top: "520px",
        html: `
          <section class="module module-output" data-node-id="voice-script-output" data-node-type="output" style="left: 900px; top: 520px;">
            <button class="port module-port port-left" data-port="voice-script-output" data-output-sink-media="text" type="button" aria-label="连接朗读稿输出"></button>
            <button class="port module-port port-right output-chain-port" data-port="voice-script-output:as-chat" data-connects-as="chat" data-output-media="text" type="button" aria-label="输出朗读稿到文字输入或 Runtime"></button>
            <div class="module-head drag-handle">
              <p>朗读稿输出</p>
              <button class="delete-module" data-delete-node="voice-script-output" type="button" aria-label="删除朗读稿输出">×</button>
            </div>
            <textarea class="output-box" readonly placeholder="Voice Runtime 生成的朗读稿会显示在这里；音频由调音台调用 TTSProvider 生成"></textarea>
          </section>
        `,
      },
    },
    links: [
      { runtimeId: "voice-runtime-1", runtimePort: "voice-runtime-1:chat", moduleId: "voice-transcript-input", modulePort: "voice-transcript-input" },
      { runtimeId: "voice-runtime-1", runtimePort: "voice-runtime-1:llm", moduleId: "voice-llm-input", modulePort: "voice-llm-input" },
      { runtimeId: "voice-runtime-1", runtimePort: "voice-runtime-1:output", moduleId: "voice-script-output", modulePort: "voice-script-output" },
    ],
    selectedRuntimeId: "voice-runtime-1",
    canvasZoom: 1,
  };
}

async function createVoiceOutputWorkflow() {
  const profile = defaultVoiceOutputProfile();
  const id = workflowId();
  const name = workflowNameInput?.value.trim() || `语音输出 ${formatWorkflowTime(new Date())}`;
  const savedAt = new Date().toISOString();
  const workflow = {
    id,
    name,
    savedAt,
    state: createVoiceOutputWorkflowState(profile),
    voice: profile,
    interface: voiceOutputWorkflowInterface(id),
  };
  const workflows = [workflow, ...loadSavedWorkflows().filter((item) => item.id !== id)].slice(0, 40);
  storeSavedWorkflows(workflows);
  currentWorkflowId = workflow.id;
  currentWorkflowName = workflow.name;
  if (workflowNameInput) workflowNameInput.value = workflow.name;
  storeCurrentWorkflow();
  restoreCanvasState(workflow.state, { bind: true, persist: true });
  renderSavedWorkflows();
  renderModuleGroups();
  renderScheduleWorkflowSelect();
  renderHistoryRecords();
  try {
    await syncWorkflowToServer(workflow);
    window.open(voiceOutputStudioUrl(workflow.id), "_blank", "noopener,noreferrer");
    setHint(`已新建语音输出 workflow：${workflow.name}，并打开调音界面。`);
  } catch (error) {
    setHint(`已新建到浏览器，但同步语音输出 workflow 失败：${error.message}`);
  }
}

async function openVoiceAgent(workflow, event = null) {
  event?.stopPropagation?.();
  try {
    await syncWorkflowToServer(workflow);
    window.open(voiceAgentUrl(workflow.id), "_blank", "noopener,noreferrer");
    setHint(`已发布并打开语音 Agent：${workflow.name}`);
  } catch (error) {
    setHint(`语音 Agent 发布失败：${error.message}`);
  }
}

async function openVoiceOutputStudio(workflow, event = null) {
  event?.stopPropagation?.();
  const profile = { ...defaultVoiceOutputProfile(), ...(workflow.voice || {}), type: "voice-output-workflow" };
  const nextWorkflow = {
    ...workflow,
    voice: profile,
    interface: { ...voiceOutputWorkflowInterface(workflow.id), ...(workflow.interface || {}), type: "voice-output-workflow" },
    state: createVoiceOutputWorkflowState(profile),
  };
  try {
    const workflows = loadSavedWorkflows().map((item) => (item.id === nextWorkflow.id ? nextWorkflow : item));
    storeSavedWorkflows(workflows);
    renderSavedWorkflows();
    await syncWorkflowToServer(nextWorkflow);
    window.open(voiceOutputStudioUrl(nextWorkflow.id), "_blank", "noopener,noreferrer");
    setHint(`已打开语音输出调音界面：${nextWorkflow.name}`);
  } catch (error) {
    setHint(`打开语音输出调音界面失败：${error.message}`);
  }
}

function saveCurrentWorkflow() {
  let workflows = loadSavedWorkflows();
  const name = workflowNameInput?.value.trim() || `流程 ${formatWorkflowTime(new Date())}`;
  const savedAt = new Date().toISOString();
  const state = captureCanvasState();
  const existingWorkflow = workflows.find((item) => item.id === currentWorkflowId);
  const voiceOutput = isVoiceOutputWorkflow(existingWorkflow);
  const workflow = {
    id: currentWorkflowId || workflowId(),
    name,
    savedAt,
    state,
    voice: voiceOutput ? { ...defaultVoiceOutputProfile(), ...(existingWorkflow.voice || {}), type: "voice-output-workflow" } : {
      enabled: true,
      mode: "push_to_talk",
      stt_provider: "browser",
      tts_provider: "browser",
      barge_in: true,
      auto_continue: false,
    },
    interface: voiceOutput ? { ...voiceOutputWorkflowInterface(currentWorkflowId), ...(existingWorkflow.interface || {}), type: "voice-output-workflow" } : inferModuleGroupInterface(state),
  };
  currentWorkflowId = workflow.id;
  currentWorkflowName = name;
  workflows = [workflow, ...workflows.filter((item) => item.id !== workflow.id)];
  storeSavedWorkflows(workflows.slice(0, 40));
  storeCurrentWorkflow();
  if (workflowNameInput) workflowNameInput.value = name;
  renderSavedWorkflows();
  renderModuleGroups();
  renderScheduleWorkflowSelect();
  renderHistoryRecords();
  setHint(`已保存流程：${name}`);
  syncWorkflowToServer(workflow)
    .then(() => setHint(`已保存流程：${name}，并已同步语音 Agent 运行配置。`))
    .catch((error) => setHint(`已保存到浏览器，但同步语音 Agent 失败：${error.message}`));
}

function renderSavedWorkflows() {
  if (!savedWorkflowList) return;
  const workflows = loadSavedWorkflows();
  savedWorkflowList.innerHTML = "";
  if (!workflows.length) {
    const empty = document.createElement("div");
    empty.className = "workflow-empty";
    empty.textContent = "还没有保存的流程";
    savedWorkflowList.append(empty);
    return;
  }
  for (const workflow of workflows) {
    const item = document.createElement("div");
    item.className = "workflow-item";
    const loadButton = document.createElement("button");
    loadButton.className = "workflow-load";
    loadButton.type = "button";
    loadButton.dataset.workflowId = workflow.id;
    loadButton.innerHTML = `<strong>${escapeHtml(workflow.name)}</strong><span>${formatWorkflowTime(new Date(workflow.savedAt))}</span>`;
    loadButton.addEventListener("click", () => loadWorkflow(workflow.id));

    const actionWrap = document.createElement("div");
    actionWrap.className = "workflow-actions";

    const menuButton = document.createElement("button");
    menuButton.className = "workflow-menu-button";
    menuButton.type = "button";
    menuButton.textContent = "i";
    menuButton.setAttribute("aria-label", `${workflow.name} 操作`);
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = actionWrap.classList.contains("open");
      closeWorkflowMenus();
      actionWrap.classList.toggle("open", !isOpen);
      menuButton.setAttribute("aria-expanded", String(!isOpen));
    });

    const menu = document.createElement("div");
    menu.className = "workflow-menu";

    const renameButton = document.createElement("button");
    renameButton.className = "workflow-menu-action";
    renameButton.type = "button";
    renameButton.textContent = "改名字";
    renameButton.setAttribute("aria-label", `重命名 ${workflow.name}`);
    renameButton.addEventListener("click", (event) => renameWorkflow(workflow.id, event));

    const voiceButton = document.createElement("button");
    voiceButton.className = "workflow-menu-action";
    voiceButton.type = "button";
    if (isVoiceOutputWorkflow(workflow)) {
      voiceButton.textContent = "调音";
      voiceButton.setAttribute("aria-label", `打开 ${workflow.name} 的语音输出调音界面`);
      voiceButton.addEventListener("click", (event) => openVoiceOutputStudio(workflow, event));
    } else {
      voiceButton.textContent = "语音";
      voiceButton.setAttribute("aria-label", `打开 ${workflow.name} 的语音 Agent`);
      voiceButton.addEventListener("click", (event) => openVoiceAgent(workflow, event));
    }

    const deleteButton = document.createElement("button");
    deleteButton.className = "workflow-menu-action danger";
    deleteButton.type = "button";
    deleteButton.textContent = "删除";
    deleteButton.setAttribute("aria-label", `删除 ${workflow.name}`);
    deleteButton.addEventListener("click", (event) => deleteWorkflow(workflow.id, event));

    menu.append(renameButton, voiceButton, deleteButton);
    actionWrap.append(menuButton, menu);
    item.append(loadButton, actionWrap);
    savedWorkflowList.append(item);
  }
}

function closeWorkflowMenus() {
  for (const wrap of document.querySelectorAll(".workflow-actions.open")) {
    wrap.classList.remove("open");
    wrap.querySelector(".workflow-menu-button")?.setAttribute("aria-expanded", "false");
  }
}

function renderModuleGroups() {
  if (!moduleGroupList) return;
  const pins = loadModuleGroupPins();
  const workflows = orderModuleGroups(loadSavedWorkflows(), pins);
  moduleGroupList.innerHTML = "";
  if (!workflows.length) {
    const empty = document.createElement("div");
    empty.className = "module-group-empty";
    empty.textContent = "保存流程后可在这里放入画布或导出模块";
    moduleGroupList.append(empty);
    return;
  }
  for (const workflow of workflows) {
    const iface = inferModuleGroupInterface(workflow.state);
    const card = document.createElement("div");
    const isPinned = pins.includes(workflow.id);
    card.className = `module-group-card${isPinned ? " pinned" : ""}`;
    card.innerHTML = `
      <div class="module-group-info">
        <strong>${escapeHtml(workflow.name)}</strong>
        <span class="module-group-ports">
          <b>输入</b>${escapeHtml(iface.input.label)}
          <b>输出</b>${escapeHtml(iface.output.label)}
        </span>
      </div>
    `;
    const pinButton = document.createElement("button");
    pinButton.className = "module-group-pin";
    pinButton.type = "button";
    pinButton.textContent = isPinned ? "已锁" : "锁";
    pinButton.setAttribute("aria-pressed", String(isPinned));
    pinButton.setAttribute("aria-label", `${isPinned ? "取消锁定" : "锁定"} ${workflow.name}`);
    pinButton.addEventListener("click", () => toggleModuleGroupPin(workflow.id));

    const insertButton = document.createElement("button");
    insertButton.className = "module-group-insert";
    insertButton.type = "button";
    insertButton.textContent = "放入";
    insertButton.addEventListener("click", () => addSavedWorkflowToCanvas(workflow.id));

    const exportButton = document.createElement("button");
    exportButton.className = "module-group-export";
    exportButton.type = "button";
    exportButton.textContent = "导出";
    exportButton.addEventListener("click", () => exportModuleGroup(workflow, iface));
    card.append(pinButton, insertButton, exportButton);
    moduleGroupList.append(card);
  }
}

function orderModuleGroups(workflows, pins) {
  const pinRank = new Map(pins.map((id, index) => [id, index]));
  return [...workflows].sort((a, b) => {
    const aPinned = pinRank.has(a.id);
    const bPinned = pinRank.has(b.id);
    if (aPinned && bPinned) return pinRank.get(a.id) - pinRank.get(b.id);
    if (aPinned) return -1;
    if (bPinned) return 1;
    return new Date(b.savedAt || 0) - new Date(a.savedAt || 0);
  });
}

function loadModuleGroupPins() {
  try {
    const pins = JSON.parse(localStorage.getItem(moduleGroupPinsKey) || "[]");
    return Array.isArray(pins) ? pins : [];
  } catch {
    return [];
  }
}

function storeModuleGroupPins(pins) {
  localStorage.setItem(moduleGroupPinsKey, JSON.stringify([...new Set(pins)]));
}

function toggleModuleGroupPin(workflowId) {
  const pins = loadModuleGroupPins();
  const nextPins = pins.includes(workflowId) ? pins.filter((id) => id !== workflowId) : [workflowId, ...pins];
  storeModuleGroupPins(nextPins);
  renderModuleGroups();
}

function inferModuleGroupInterface(state) {
  const inputPriority = ["chat", "image", "voice-in", "file", "knowledge"];
  const outputPriority = ["output", "image-out", "voice-out", "slack"];
  const inputTypes = orderedPortTypes(state?.links || [], inputPriority);
  const outputTypes = orderedPortTypes(state?.links || [], outputPriority);
  return {
    input: summarizeInterfaceType(inputTypes, "chat"),
    output: summarizeInterfaceType(outputTypes, "output"),
  };
}

function orderedPortTypes(linksToInspect, priority) {
  const seen = new Set();
  for (const link of linksToInspect) {
    const portType = String(link.runtimePort || "").split(":").slice(1).join(":");
    if (priority.includes(portType)) seen.add(portType);
  }
  return priority.filter((type) => seen.has(type));
}

function summarizeInterfaceType(types, fallback) {
  const normalized = types.length ? types : [fallback];
  return {
    type: normalized.length === 1 ? normalized[0] : "multi",
    mediaTypes: normalized,
    label: normalized.map((type) => portTypeLabel(type)).join("/"),
  };
}

function portTypeLabel(type) {
  const labels = {
    chat: "文字",
    image: "图片",
    "voice-in": "语音",
    file: "文件",
    knowledge: "知识库",
    output: "文字",
    "image-out": "图片",
    "voice-out": "语音",
    slack: "Slack",
  };
  return labels[type] || type;
}

function exportModuleGroup(workflow, iface) {
  const payload = {
    kind: "uiagent-v6-module-group",
    version: 1,
    exportedAt: new Date().toISOString(),
    name: workflow.name,
    interface: {
      input: { direction: "input", type: iface.input.type, mediaTypes: iface.input.mediaTypes, label: iface.input.label },
      output: { direction: "output", type: iface.output.type, mediaTypes: iface.output.mediaTypes, label: iface.output.label },
    },
    workflow,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${safeFilename(workflow.name)}.uiagent-module.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  setHint(`已导出模块组：${workflow.name}（输入：${iface.input.label}，输出：${iface.output.label}）`);
}

function safeFilename(value) {
  return String(value || "uiagent-module").trim().replace(/[\\/:*?"<>|]+/g, "-").slice(0, 80) || "uiagent-module";
}

function safeNodeSlug(value) {
  const slug = String(value || "flow")
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  return slug || "flow";
}

async function renderHistoryRecords() {
  if (!historyList) return;
  storeCurrentWorkflow();
  historyList.innerHTML = "";
  const loading = document.createElement("div");
  loading.className = "history-empty";
  loading.textContent = "正在读取当前流程 history...";
  historyList.append(loading);
  try {
    const response = await fetch(`/api/history?limit=50&workflow_id=${encodeURIComponent(currentWorkflowId)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "读取 history 失败");
    historyList.innerHTML = "";
    const records = data.records || [];
    if (!records.length) {
      const empty = document.createElement("div");
      empty.className = "history-empty";
      empty.textContent = "当前 workflow 还没有 history";
      historyList.append(empty);
      return;
    }
    for (const record of records) {
      const item = document.createElement("div");
      item.className = "history-item";

      const body = document.createElement("button");
      body.className = "history-record";
      body.type = "button";
      const title = `${record.provider || "runtime"} · ${record.model || ""}`.trim();
      body.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(formatWorkflowTime(new Date(record.created_at)))} · ${escapeHtml(record.input_preview || "")}</span>`;
      body.addEventListener("click", () => openHistoryDetail(record.id));

      const deleteButton = document.createElement("button");
      deleteButton.className = "history-delete";
      deleteButton.type = "button";
      deleteButton.textContent = "×";
      deleteButton.setAttribute("aria-label", `删除 history ${record.id}`);
      deleteButton.addEventListener("click", (event) => {
        event.stopPropagation();
        deleteHistoryRecord(record.id);
      });

      item.append(body, deleteButton);
      historyList.append(item);
    }
  } catch (error) {
    historyList.innerHTML = "";
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent = error.message;
    historyList.append(empty);
  }
}

function ensureHistoryDetailPanel() {
  let backdrop = document.querySelector("#historyDetailBackdrop");
  if (backdrop) return backdrop;
  backdrop = document.createElement("div");
  backdrop.id = "historyDetailBackdrop";
  backdrop.className = "history-detail-backdrop";
  backdrop.hidden = true;
  backdrop.innerHTML = `
    <section class="history-detail-panel" role="dialog" aria-modal="true" aria-labelledby="historyDetailTitle">
      <div class="history-detail-head">
        <div>
          <p class="eyebrow">History Detail</p>
          <h2 id="historyDetailTitle">运行详情</h2>
        </div>
        <button class="delete-module history-detail-close" type="button" aria-label="关闭 History 详情">×</button>
      </div>
      <div class="history-detail-body" id="historyDetailBody"></div>
    </section>
  `;
  document.body.append(backdrop);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeHistoryDetail();
  });
  backdrop.querySelector(".history-detail-close")?.addEventListener("click", closeHistoryDetail);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !backdrop.hidden) closeHistoryDetail();
  });
  return backdrop;
}

async function openHistoryDetail(recordId) {
  if (!recordId) return;
  const backdrop = ensureHistoryDetailPanel();
  const body = backdrop.querySelector("#historyDetailBody");
  if (!body) return;
  backdrop.hidden = false;
  body.innerHTML = `<div class="history-detail-empty">正在读取完整 history...</div>`;
  try {
    const response = await fetch(`/api/history/${encodeURIComponent(recordId)}/detail?workflow_id=${encodeURIComponent(currentWorkflowId)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "读取 history 详情失败");
    body.innerHTML = historyDetailMarkup(data.detail || data.record || {});
  } catch (error) {
    body.innerHTML = `<div class="history-detail-empty">${escapeHtml(error.message)}</div>`;
  }
}

function closeHistoryDetail() {
  const backdrop = document.querySelector("#historyDetailBackdrop");
  if (backdrop) backdrop.hidden = true;
}

function historyDetailMarkup(detail) {
  const request = detail.request || {};
  const runtime = detail.runtime || {};
  const steps = Array.isArray(runtime.steps) ? runtime.steps : [];
  return `
    <div class="history-detail-meta">
      ${historyMetaItem("记录", detail.id)}
      ${historyMetaItem("时间", formatWorkflowTime(new Date(detail.created_at)))}
      ${historyMetaItem("Workflow", `${detail.workflow_name || "Untitled"} · ${detail.workflow_id || ""}`)}
      ${historyMetaItem("Runtime", detail.runtime_id || runtime.runtime_id || "")}
      ${historyMetaItem("Provider", detail.provider || runtime.provider || "")}
      ${historyMetaItem("Model", detail.model || runtime.model || "")}
    </div>
    ${historyTextBlock("完整输入", request.text || detail.input_preview || "")}
    ${historyTextBlock("完整输出", detail.output || detail.output_preview || "")}
    ${historyJsonDetails("Request Payload", request, true)}
    <section class="history-detail-section">
      <h3>Runtime Steps</h3>
      <div class="history-step-list">
        ${steps.length ? steps.map((step, index) => historyStepMarkup(step, index)).join("") : `<div class="history-detail-empty">没有 runtime step 记录。</div>`}
      </div>
    </section>
    ${historyJsonDetails("Raw Detail JSON", detail, false)}
  `;
}

function historyMetaItem(label, value) {
  return `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value || "-"))}</strong></div>`;
}

function historyTextBlock(title, value) {
  return `
    <section class="history-detail-section">
      <h3>${escapeHtml(title)}</h3>
      <pre class="history-detail-pre">${escapeHtml(stringifyHistoryValue(value) || "-")}</pre>
    </section>
  `;
}

function historyJsonDetails(title, value, open = false) {
  return `
    <details class="history-json-details"${open ? " open" : ""}>
      <summary>${escapeHtml(title)}</summary>
      <pre class="history-detail-pre">${escapeHtml(stringifyHistoryValue(value) || "{}")}</pre>
    </details>
  `;
}

function historyStepMarkup(step, index) {
  const title = `${index + 1}. ${step.module || "Step"} · ${step.status || ""}`;
  return `
    <details class="history-step" open>
      <summary>${escapeHtml(title)}</summary>
      <div class="history-step-grid">
        <div>
          <h4>Input</h4>
          <pre class="history-detail-pre">${escapeHtml(stringifyHistoryValue(step.input) || "-")}</pre>
        </div>
        <div>
          <h4>Output</h4>
          <pre class="history-detail-pre">${escapeHtml(stringifyHistoryValue(step.output) || "-")}</pre>
        </div>
      </div>
    </details>
  `;
}

function stringifyHistoryValue(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

async function deleteHistoryRecord(recordId) {
  if (!recordId) return;
  if (!window.confirm("删除这条 history？")) return;
  try {
    const response = await fetch("/api/history/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ record_ids: [recordId], workflow_id: currentWorkflowId }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "删除 history 失败");
    await renderHistoryRecords();
    setHint("已删除当前 workflow 的一条 history。");
  } catch (error) {
    setHint(error.message);
  }
}

function loadWorkflow(id) {
  const workflow = loadSavedWorkflows().find((candidate) => candidate.id === id);
  if (!workflow?.state) return;
  currentWorkflowId = workflow.id;
  currentWorkflowName = workflow.name;
  storeCurrentWorkflow();
  restoreCanvasState(workflow.state, { bind: true, persist: true });
  if (workflowNameInput) workflowNameInput.value = workflow.name;
  renderHistoryRecords();
  setHint(`已载入流程：${workflow.name}`);
}

function renameWorkflow(id, event) {
  event.stopPropagation();
  const workflows = loadSavedWorkflows();
  const target = workflows.find((workflow) => workflow.id === id);
  if (!target) return;
  const nextName = window.prompt("新的流程名称", target.name)?.trim();
  if (!nextName || nextName === target.name) return;
  target.name = nextName;
  target.savedAt = new Date().toISOString();
  storeSavedWorkflows(workflows);
  if (currentWorkflowId === id) {
    currentWorkflowName = nextName;
    if (workflowNameInput) workflowNameInput.value = nextName;
    storeCurrentWorkflow();
  }
  renderSavedWorkflows();
  renderModuleGroups();
  renderScheduleWorkflowSelect();
  renderHistoryRecords();
  setHint(`已重命名流程：${nextName}`);
}

function deleteWorkflow(id, event) {
  event.stopPropagation();
  const workflows = loadSavedWorkflows();
  const target = workflows.find((workflow) => workflow.id === id);
  storeSavedWorkflows(workflows.filter((workflow) => workflow.id !== id));
  storeModuleGroupPins(loadModuleGroupPins().filter((pinId) => pinId !== id));
  if (currentWorkflowId === id) {
    currentWorkflowId = workflowId();
    currentWorkflowName = "未保存流程";
    storeCurrentWorkflow();
    if (workflowNameInput) workflowNameInput.value = "";
    renderHistoryRecords();
  }
  renderSavedWorkflows();
  renderModuleGroups();
  renderScheduleWorkflowSelect();
  renderScheduledTasks();
  if (target) setHint(`已删除流程：${target.name}`);
}

function loadScheduledTasks() {
  try {
    const tasks = JSON.parse(localStorage.getItem(scheduledTasksKey) || "[]");
    return Array.isArray(tasks) ? tasks : [];
  } catch {
    return [];
  }
}

function storeScheduledTasks(tasks) {
  localStorage.setItem(scheduledTasksKey, JSON.stringify(tasks.slice(0, 80)));
}

function renderScheduleWorkflowSelect() {
  if (!scheduleWorkflowSelect) return;
  const workflows = loadSavedWorkflows();
  const previous = scheduleWorkflowSelect.value;
  scheduleWorkflowSelect.innerHTML = "";
  if (!workflows.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "请先保存一个 workflow";
    scheduleWorkflowSelect.append(option);
    scheduleWorkflowSelect.disabled = true;
    return;
  }
  scheduleWorkflowSelect.disabled = false;
  for (const workflow of workflows) {
    const option = document.createElement("option");
    option.value = workflow.id;
    option.textContent = workflow.name;
    option.selected = workflow.id === previous;
    scheduleWorkflowSelect.append(option);
  }
}

function saveScheduledTask() {
  if (!scheduleWorkflowSelect?.value) {
    updateScheduleStatus("请先选择一个已保存 workflow。");
    return;
  }
  const workflows = loadSavedWorkflows();
  const workflow = workflows.find((item) => item.id === scheduleWorkflowSelect.value);
  if (!workflow) {
    updateScheduleStatus("这个 workflow 已不存在，请刷新任务选择。");
    renderScheduleWorkflowSelect();
    return;
  }
  const mode = scheduleModeSelect?.value || "interval";
  const task = {
    id: scheduleTaskId(),
    name: scheduleNameInput?.value.trim() || `${workflow.name} 定时任务`,
    workflowId: workflow.id,
    workflowName: workflow.name,
    mode,
    intervalMinutes: Math.max(1, Number(scheduleIntervalInput?.value || 60)),
    dailyTime: scheduleDailyTimeInput?.value || "09:00",
    onceAt: scheduleOnceAtInput?.value || "",
    inputText: scheduleInputText?.value || "",
    outputPath: scheduleOutputPathInput?.value.trim() || "",
    enabled: true,
    createdAt: new Date().toISOString(),
    lastRunAt: "",
    lastStatus: "待运行",
    nextRunAt: "",
  };
  task.nextRunAt = nextRunAtForTask(task, new Date(), { afterRun: false });
  const tasks = [task, ...loadScheduledTasks()];
  storeScheduledTasks(tasks);
  renderScheduledTasks();
  startScheduleTimer();
  updateScheduleStatus(`已保存定时任务：${task.name}`);
}

function renderScheduledTasks() {
  if (!scheduleTaskList) return;
  const tasks = loadScheduledTasks();
  scheduleTaskList.innerHTML = "";
  if (!tasks.length) {
    const empty = document.createElement("div");
    empty.className = "schedule-task-empty";
    empty.textContent = "还没有定时任务";
    scheduleTaskList.append(empty);
    return;
  }
  const workflows = loadSavedWorkflows();
  for (const task of tasks) {
    const workflow = workflows.find((item) => item.id === task.workflowId);
    const item = document.createElement("div");
    item.className = `schedule-task-item${task.enabled ? "" : " paused"}`;
    const body = document.createElement("div");
    body.className = "schedule-task-body";
    body.innerHTML = `
      <strong>${escapeHtml(task.name || "定时任务")}</strong>
      <span>Workflow: ${escapeHtml(workflow?.name || task.workflowName || "已删除")}</span>
      <span>${escapeHtml(scheduleDescription(task))}</span>
      <span>下次：${escapeHtml(task.enabled ? formatScheduleTime(task.nextRunAt) : "已暂停")}</span>
      <span>上次：${escapeHtml(task.lastRunAt ? `${formatScheduleTime(task.lastRunAt)} · ${task.lastStatus || ""}` : task.lastStatus || "待运行")}</span>
      ${task.outputPath ? `<span>保存：${escapeHtml(task.outputPath)}</span>` : ""}
    `;
    const actions = document.createElement("div");
    actions.className = "schedule-task-actions";

    const runButton = document.createElement("button");
    runButton.className = "small-button";
    runButton.type = "button";
    runButton.textContent = runningScheduleTasks.has(task.id) ? "运行中" : "立即运行";
    runButton.disabled = runningScheduleTasks.has(task.id) || !workflow;
    runButton.addEventListener("click", () => runScheduledTask(task.id, { manual: true }));

    const toggleButton = document.createElement("button");
    toggleButton.className = "small-button secondary";
    toggleButton.type = "button";
    toggleButton.textContent = task.enabled ? "暂停" : "启用";
    toggleButton.addEventListener("click", () => toggleScheduledTask(task.id));

    const deleteButton = document.createElement("button");
    deleteButton.className = "small-button secondary danger-text";
    deleteButton.type = "button";
    deleteButton.textContent = "删除";
    deleteButton.addEventListener("click", () => deleteScheduledTask(task.id));

    actions.append(runButton, toggleButton, deleteButton);
    item.append(body, actions);
    scheduleTaskList.append(item);
  }
}

function scheduleDescription(task) {
  if (task.mode === "daily") return `每天 ${task.dailyTime || "09:00"} 运行`;
  if (task.mode === "once") return `指定时间运行：${formatScheduleTime(task.onceAt)}`;
  return `每 ${Math.max(1, Number(task.intervalMinutes || 60))} 分钟运行`;
}

function updateScheduleStatus(message) {
  if (scheduleStatus) scheduleStatus.textContent = message;
}

function toggleScheduledTask(taskId) {
  const tasks = loadScheduledTasks();
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;
  task.enabled = !task.enabled;
  task.lastStatus = task.enabled ? "已启用" : "已暂停";
  task.nextRunAt = task.enabled ? nextRunAtForTask(task, new Date(), { afterRun: false }) : "";
  storeScheduledTasks(tasks);
  renderScheduledTasks();
  updateScheduleStatus(task.enabled ? `已启用：${task.name}` : `已暂停：${task.name}`);
}

function deleteScheduledTask(taskId) {
  const tasks = loadScheduledTasks();
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;
  if (!window.confirm(`删除定时任务「${task.name}」？`)) return;
  storeScheduledTasks(tasks.filter((item) => item.id !== taskId));
  renderScheduledTasks();
  updateScheduleStatus(`已删除定时任务：${task.name}`);
}

function startScheduleTimer() {
  if (scheduleTimer) window.clearInterval(scheduleTimer);
  scheduleTimer = window.setInterval(checkScheduledTasks, 15000);
  checkScheduledTasks();
}

async function checkScheduledTasks() {
  if (executionRunning || activeRunController) return;
  const now = Date.now();
  const due = loadScheduledTasks()
    .filter((task) => task.enabled && task.nextRunAt && new Date(task.nextRunAt).getTime() <= now)
    .filter((task) => !runningScheduleTasks.has(task.id))
    .sort((a, b) => new Date(a.nextRunAt).getTime() - new Date(b.nextRunAt).getTime());
  if (!due.length) return;
  await runScheduledTask(due[0].id, { manual: false });
}

async function runScheduledTask(taskId, { manual = false } = {}) {
  if (runningScheduleTasks.has(taskId)) return;
  const tasks = loadScheduledTasks();
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;
  const workflow = loadSavedWorkflows().find((item) => item.id === task.workflowId);
  if (!workflow?.state) {
    task.lastRunAt = new Date().toISOString();
    task.lastStatus = "运行失败：workflow 已删除";
    task.enabled = false;
    task.nextRunAt = "";
    storeScheduledTasks(tasks);
    renderScheduledTasks();
    updateScheduleStatus(`定时任务失败：${task.name} 找不到 workflow。`);
    return;
  }
  runningScheduleTasks.add(task.id);
  task.lastStatus = "运行中";
  storeScheduledTasks(tasks);
  renderScheduledTasks();
  updateScheduleStatus(`${manual ? "手动运行" : "定时运行"}：${task.name}`);
  try {
    const result = await runSavedWorkflowFromSchedule(workflow, task);
    const nextTasks = loadScheduledTasks();
    const target = nextTasks.find((item) => item.id === task.id);
    if (target) {
      target.workflowName = workflow.name;
      target.lastRunAt = new Date().toISOString();
      target.lastStatus = result.text ? `运行完成：${result.text.slice(0, 60)}` : "运行完成";
      if (target.mode === "once") {
        target.enabled = false;
        target.nextRunAt = "";
      } else {
        target.nextRunAt = nextRunAtForTask(target, new Date(), { afterRun: true });
      }
      storeScheduledTasks(nextTasks);
    }
    setHint(`定时任务「${task.name}」运行完成。`);
    if (workflow.id === currentWorkflowId) renderHistoryRecords();
  } catch (error) {
    const nextTasks = loadScheduledTasks();
    const target = nextTasks.find((item) => item.id === task.id);
    if (target) {
      target.lastRunAt = new Date().toISOString();
      target.lastStatus = `运行失败：${error.message}`;
      target.nextRunAt = target.mode === "once" ? "" : nextRunAtForTask(target, new Date(), { afterRun: true });
      if (target.mode === "once") target.enabled = false;
      storeScheduledTasks(nextTasks);
    }
    setHint(`定时任务「${task.name}」运行失败：${error.message}`);
  } finally {
    runningScheduleTasks.delete(task.id);
    renderScheduledTasks();
  }
}

async function runSavedWorkflowFromSchedule(workflow, task) {
  const runtimeIds = savedStateRuntimeIds(workflow.state);
  let currentPayload = normalizeSavedWorkflowPayload({
    text: task.inputText || "",
    mediaTypes: task.inputText ? ["text"] : [],
  });
  if (!runtimeIds.length) return currentPayload;
  let lastRuntime = null;
  for (const runtimeId of runtimeIds) {
    const request = buildSavedWorkflowRuntimeRequest(workflow, runtimeId, currentPayload, `schedule-${task.id}`, {
      workflowId: workflow.id,
      workflowName: workflow.name,
      outputPath: task.outputPath,
    });
    if (!request.canRun) throw new Error(request.error);
    const data = await postRuntimeRequest(request.payload);
    lastRuntime = data.runtime;
    currentPayload = normalizeSavedWorkflowPayload({
      text: data.output || currentPayload.text,
      images: data.output_images?.length ? data.output_images : currentPayload.images,
      file: currentPayload.file,
      audio: currentPayload.audio,
      useKnowledge: currentPayload.useKnowledge,
      mediaTypes: currentPayload.mediaTypes,
    });
  }
  return { ...currentPayload, runtime: lastRuntime };
}

function nextRunAtForTask(task, fromDate = new Date(), { afterRun = false } = {}) {
  const from = fromDate instanceof Date ? fromDate : new Date(fromDate);
  if (task.mode === "once") {
    if (afterRun) return "";
    const once = task.onceAt ? new Date(task.onceAt) : new Date(from.getTime() + 60 * 1000);
    return once.toISOString();
  }
  if (task.mode === "daily") {
    const [hour, minute] = String(task.dailyTime || "09:00").split(":").map((value) => Number(value));
    const next = new Date(from);
    next.setHours(Number.isFinite(hour) ? hour : 9, Number.isFinite(minute) ? minute : 0, 0, 0);
    if (next <= from) next.setDate(next.getDate() + 1);
    return next.toISOString();
  }
  const minutes = Math.max(1, Number(task.intervalMinutes || 60));
  return new Date(from.getTime() + minutes * 60 * 1000).toISOString();
}

function formatScheduleTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return formatWorkflowTime(date);
}

function scheduleTaskId() {
  return window.crypto?.randomUUID?.() || `schedule-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function workflowId() {
  return window.crypto?.randomUUID?.() || `workflow-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadCurrentWorkflowMeta() {
  try {
    const saved = JSON.parse(localStorage.getItem(currentWorkflowKey) || "{}");
    currentWorkflowId = saved.id || workflowId();
    currentWorkflowName = saved.name || workflowNameInput?.value.trim() || "未保存流程";
  } catch {
    currentWorkflowId = workflowId();
    currentWorkflowName = "未保存流程";
  }
  storeCurrentWorkflow();
}

function storeCurrentWorkflow() {
  localStorage.setItem(currentWorkflowKey, JSON.stringify({ id: currentWorkflowId, name: currentWorkflowName }));
  if (historyWorkflowLabel) historyWorkflowLabel.textContent = `${currentWorkflowName} · ${currentWorkflowId.slice(0, 8)}`;
}

function formatWorkflowTime(date) {
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function initTheme() {
  ensureThemeSelect();
  const savedTheme = localStorage.getItem(themeStateKey) || "system";
  applyTheme(savedTheme);
}

function ensureThemeSelect() {
  if (!canvasTools || document.querySelector("#themeSelect")) return;
  const themeSelect = document.createElement("select");
  themeSelect.id = "themeSelect";
  themeSelect.className = "theme-select";
  themeSelect.setAttribute("aria-label", "Theme");
  themeSelect.innerHTML = `
    <option value="system">Follow system</option>
    <option value="light">Light</option>
    <option value="dark">Dark</option>
  `;
  canvasTools.prepend(themeSelect);
}

function applyTheme(theme) {
  const normalized = ["system", "light", "dark"].includes(theme) ? theme : "system";
  document.body.dataset.theme = normalized;
  localStorage.setItem(themeStateKey, normalized);
  const themeSelect = document.querySelector("#themeSelect");
  if (themeSelect) themeSelect.value = normalized;
}

function initSidebar() {
  setSidebarCollapsed(localStorage.getItem(sidebarStateKey) === "true");
  setHistorySidebarCollapsed(localStorage.getItem(historySidebarStateKey) === "true");
}

function toggleSidebar() {
  setSidebarCollapsed(!document.body.classList.contains("sidebar-collapsed"));
}

function toggleHistorySidebar() {
  setHistorySidebarCollapsed(!document.body.classList.contains("history-sidebar-collapsed"));
}

function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle("sidebar-collapsed", collapsed);
  workflowSidebar?.classList.toggle("collapsed", collapsed);
  if (sidebarToggleButton) {
    sidebarToggleButton.textContent = collapsed ? ">" : "<";
    sidebarToggleButton.setAttribute("aria-expanded", String(!collapsed));
    sidebarToggleButton.setAttribute("aria-label", collapsed ? "展开流程栏" : "收起流程栏");
  }
  localStorage.setItem(sidebarStateKey, String(collapsed));
  window.setTimeout(redrawLinks, 180);
}

function setHistorySidebarCollapsed(collapsed) {
  document.body.classList.toggle("history-sidebar-collapsed", collapsed);
  historySidebar?.classList.toggle("collapsed", collapsed);
  if (historySidebarToggleButton) {
    historySidebarToggleButton.textContent = collapsed ? "<" : ">";
    historySidebarToggleButton.setAttribute("aria-expanded", String(!collapsed));
    historySidebarToggleButton.setAttribute("aria-label", collapsed ? "展开 History 侧栏" : "收起 History 侧栏");
  }
  localStorage.setItem(historySidebarStateKey, String(collapsed));
  window.setTimeout(redrawLinks, 180);
}

function sizeCanvasToContent({ normalize }) {
  const modules = [...canvas.querySelectorAll(".module")];
  const shellRect = canvas.parentElement.getBoundingClientRect();
  const minWidth = Math.max(900, shellRect.width);
  const minHeight = Math.max(620, shellRect.height);
  if (!modules.length) return;
  let minLeft = Infinity;
  let minTop = Infinity;
  let maxRight = 0;
  let maxBottom = 0;
  for (const node of modules) {
    const left = parseFloat(node.style.left || "0");
    const top = parseFloat(node.style.top || "0");
    minLeft = Math.min(minLeft, left);
    minTop = Math.min(minTop, top);
    maxRight = Math.max(maxRight, left + node.offsetWidth);
    maxBottom = Math.max(maxBottom, top + node.offsetHeight);
  }
  if (normalize) {
    const dx = canvasPadding - minLeft;
    const dy = canvasPadding - minTop;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      shiftAllModules(dx, dy);
      maxRight += dx;
      maxBottom += dy;
    }
  }
  const width = Math.max(minWidth, Math.ceil(maxRight + canvasPadding));
  const height = Math.max(minHeight, Math.ceil(maxBottom + canvasPadding));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.dataset.baseWidth = `${width}`;
  canvas.dataset.baseHeight = `${height}`;
  linkLayer.style.width = `${width}px`;
  linkLayer.style.height = `${height}px`;
  linkLayer.setAttribute("width", `${width}`);
  linkLayer.setAttribute("height", `${height}`);
  applyCanvasView();
}

function shiftAllModules(dx, dy) {
  for (const node of canvas.querySelectorAll(".module")) {
    node.style.left = `${parseFloat(node.style.left || "0") + dx}px`;
    node.style.top = `${parseFloat(node.style.top || "0") + dy}px`;
  }
}

function cssEscape(value) {
  if (window.CSS?.escape) return CSS.escape(value);
  return String(value).replaceAll('"', '\\"');
}

const skillCategoryLabels = {
  all: "全部",
  automation: "调度",
  data: "数据",
  web: "网页",
  media: "媒体",
  dev: "代码",
  output: "输出",
  ops: "检测",
};

function applySkillLibraryFilter() {
  const query = (skillFilterInput?.value || "").trim().toLowerCase();
  const category = skillCategorySelect?.value || "all";
  const counts = Object.fromEntries(Object.keys(skillCategoryLabels).map((key) => [key, 0]));
  let visibleCount = 0;
  for (const button of document.querySelectorAll(".skill-add[data-add-module]")) {
    const text = `${button.textContent || ""} ${button.dataset.skillKeywords || ""} ${button.dataset.addModule || ""}`.toLowerCase();
    const categoryMatches = category === "all" || button.dataset.skillCategory === category;
    const queryMatches = !query || text.includes(query);
    if (queryMatches) {
      counts.all += 1;
      counts[button.dataset.skillCategory] = (counts[button.dataset.skillCategory] || 0) + 1;
    }
    const visible = categoryMatches && queryMatches;
    button.hidden = !visible;
    if (visible) visibleCount += 1;
  }
  for (const group of document.querySelectorAll(".skill-category-group")) {
    const visibleSkills = [...group.querySelectorAll(".skill-add[data-add-module]")].filter((button) => !button.hidden);
    const hasVisibleSkill = visibleSkills.length > 0;
    group.dataset.matchCount = String(visibleSkills.length);
    group.hidden = !hasVisibleSkill;
    const countLabel = group.querySelector(".skill-category-heading span");
    if (countLabel) countLabel.textContent = `${visibleSkills.length} 个`;
  }
  if (skillFilterEmpty) skillFilterEmpty.hidden = visibleCount > 0;
  syncSkillCategoryChips(category, counts);
}

function setSkillCategoryFilter(category) {
  if (skillCategorySelect) skillCategorySelect.value = category;
  applySkillLibraryFilter();
}

function syncSkillCategoryChips(category, counts = null) {
  for (const chip of document.querySelectorAll("[data-skill-category-filter]")) {
    const key = chip.dataset.skillCategoryFilter || "all";
    const active = key === category;
    chip.classList.toggle("active", active);
    chip.setAttribute("aria-pressed", String(active));
    const label = skillCategoryLabels[key] || key;
    const count = counts ? counts[key] || 0 : chip.dataset.skillCount || "";
    chip.textContent = count === "" ? label : `${label} ${count}`;
    chip.dataset.skillCount = String(count);
  }
}

window.addModule = addModule;
runButton.addEventListener("click", runAgent);
runAllButton?.addEventListener("click", runAllSteps);
backStepButton?.addEventListener("click", stepBack);
stopRunButton?.addEventListener("click", stopExecution);
centerRuntimeButton.addEventListener("click", centerSelectedRuntime);
zoomOutButton.addEventListener("click", () => setCanvasZoom(canvasZoom - 0.1));
zoomResetButton.addEventListener("click", () => setCanvasZoom(1));
zoomInButton.addEventListener("click", () => setCanvasZoom(canvasZoom + 0.1));
canvasTools?.addEventListener("change", (event) => {
  if (event.target?.id === "themeSelect") applyTheme(event.target.value);
});
settingsButton?.addEventListener("click", openSettings);
sidebarToggleButton?.addEventListener("click", toggleSidebar);
historySidebarToggleButton?.addEventListener("click", toggleHistorySidebar);
newWorkflowButton?.addEventListener("click", newWorkflow);
newVoiceOutputWorkflowButton?.addEventListener("click", createVoiceOutputWorkflow);
saveWorkflowButton?.addEventListener("click", saveCurrentWorkflow);
refreshHistoryButton?.addEventListener("click", renderHistoryRecords);
localInterfaceSelect?.addEventListener("change", applyLocalInterfacePreset);
localModelOptionsInput?.addEventListener("change", refreshLocalModelDropdownFromEditor);
localModelOptionsInput?.addEventListener("blur", refreshLocalModelDropdownFromEditor);
skillFilterInput?.addEventListener("input", applySkillLibraryFilter);
skillCategorySelect?.addEventListener("change", applySkillLibraryFilter);
closeSettingsButton?.addEventListener("click", closeSettings);
settingsBackdrop?.addEventListener("pointerdown", (event) => {
  settingsPointerStartedOnBackdrop = event.target === settingsBackdrop;
});
settingsBackdrop?.addEventListener("click", (event) => {
  if (event.target === settingsBackdrop && settingsPointerStartedOnBackdrop) closeSettings();
  settingsPointerStartedOnBackdrop = false;
});
saveSettingsButton?.addEventListener("click", saveSettings);
testSlackButton?.addEventListener("click", testSlackConnection);
testMysqlButton?.addEventListener("click", testMysqlConnection);
testTtsButton?.addEventListener("click", testTtsProvider);
uploadKnowledgeButton?.addEventListener("click", uploadKnowledgeFile);
saveScheduleTaskButton?.addEventListener("click", saveScheduledTask);
for (const button of document.querySelectorAll("[data-add-module]")) {
  button.addEventListener("click", () => addModule(button.dataset.addModule));
}
for (const chip of document.querySelectorAll("[data-skill-category-filter]")) {
  chip.addEventListener("click", () => setSkillCategoryFilter(chip.dataset.skillCategoryFilter || "all"));
}
window.addEventListener("resize", redrawLinks);
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") runAgent();
});
document.addEventListener("click", closeWorkflowMenus);

initTheme();
initSidebar();
loadCurrentWorkflowMeta();
loadConfig();
setupSpeechRecognition();
setupCanvas();
renderSavedWorkflows();
renderModuleGroups();
applySkillLibraryFilter();
renderScheduleWorkflowSelect();
renderScheduledTasks();
startScheduleTimer();
renderHistoryRecords();
prepareExecutionPlan({ reset: true });

