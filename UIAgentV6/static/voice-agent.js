const workflowsKey = "uiagent-v6-workflows-v1";

const titleEl = document.querySelector("#agentTitle");
const metaEl = document.querySelector("#agentMeta");
const logEl = document.querySelector("#conversationLog");
const statusEl = document.querySelector("#agentStatus");
const micButton = document.querySelector("#micButton");
const micLabel = document.querySelector("#micLabel");
const manualInput = document.querySelector("#manualInput");
const sendTextButton = document.querySelector("#sendTextButton");
const stopSpeechButton = document.querySelector("#stopSpeechButton");
const stopRunButton = document.querySelector("#stopRunButton");
const autoContinueInput = document.querySelector("#autoContinueInput");
const bargeInInput = document.querySelector("#bargeInInput");
const voiceSelect = document.querySelector("#voiceSelect");
const rateInput = document.querySelector("#rateInput");

let workflow = null;
let appConfig = {};
let recognition = null;
let listening = false;
let running = false;
let activeController = null;
let lastFinalTranscript = "";

init();

async function init() {
  setupSpeechRecognition();
  setupSpeechVoices();
  bindEvents();
  setStatus("加载中");
  try {
    appConfig = await fetchJson("/api/config");
    workflow = await loadWorkflow();
    titleEl.textContent = workflow.name || "Voice Agent";
    metaEl.textContent = `Workflow ${workflow.id} · ${runtimeIds(workflow.state).length} runtime`;
    const voiceConfig = workflow.voice || {};
    autoContinueInput.checked = Boolean(voiceConfig.auto_continue);
    bargeInInput.checked = voiceConfig.barge_in !== false;
    addMessage("system", "这个页面是已保存 workflow 的语音 Agent 运行界面。你可以说话，也可以直接输入文字。");
    setStatus("待机");
  } catch (error) {
    titleEl.textContent = "语音 Agent 加载失败";
    metaEl.textContent = error.message;
    addMessage("system", `加载失败：${error.message}`);
    setStatus("不可用");
  }
}

function bindEvents() {
  micButton.addEventListener("click", () => listening ? stopListening() : startListening());
  sendTextButton.addEventListener("click", () => runManualInput());
  manualInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) runManualInput();
  });
  stopSpeechButton.addEventListener("click", stopSpeaking);
  stopRunButton.addEventListener("click", stopRun);
}

async function loadWorkflow() {
  const workflowId = workflowIdFromLocation();
  if (!workflowId) throw new Error("URL 中没有 workflow id。");
  try {
    const data = await fetchJson(`/api/workflows/${encodeURIComponent(workflowId)}`);
    if (data.workflow?.state) return data.workflow;
  } catch {
    const local = localWorkflow(workflowId);
    if (local?.state) return local;
    throw new Error("找不到这个 workflow。请先在编辑器里保存流程，再点击保存流程菜单里的「语音」。");
  }
  throw new Error("Workflow 数据不完整。");
}

function workflowIdFromLocation() {
  const match = window.location.pathname.match(/\/agents\/([^/]+)\/voice\/?$/);
  return match ? decodeURIComponent(match[1]) : new URLSearchParams(window.location.search).get("workflow_id");
}

function localWorkflow(workflowId) {
  try {
    const workflows = JSON.parse(localStorage.getItem(workflowsKey) || "[]");
    return Array.isArray(workflows) ? workflows.find((item) => item.id === workflowId) : null;
  } catch {
    return null;
  }
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "请求失败");
  return data;
}

function setupSpeechRecognition() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    micButton.disabled = true;
    micLabel.textContent = "浏览器不支持听写";
    return;
  }
  recognition = new Recognition();
  recognition.lang = "zh-CN";
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.onresult = (event) => {
    let interim = "";
    let finalText = "";
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const text = event.results[index][0].transcript;
      if (event.results[index].isFinal) finalText += text;
      else interim += text;
    }
    const visible = (finalText || interim).trim();
    if (visible) {
      manualInput.value = visible;
      setStatus(finalText ? "已识别" : "听写中");
    }
    if (finalText.trim()) lastFinalTranscript = finalText.trim();
  };
  recognition.onerror = (event) => {
    setStatus(`听写失败：${event.error || "unknown"}`);
    stopListeningVisual();
  };
  recognition.onend = () => {
    stopListeningVisual();
    const transcript = lastFinalTranscript.trim();
    lastFinalTranscript = "";
    if (transcript) runTurn(transcript);
  };
}

function setupSpeechVoices() {
  if (!("speechSynthesis" in window)) {
    voiceSelect.innerHTML = `<option value="">浏览器不支持语音输出</option>`;
    return;
  }
  const render = () => {
    const voices = window.speechSynthesis.getVoices();
    const zhVoices = voices.filter((voice) => /^zh|Chinese|Mandarin/i.test(`${voice.lang} ${voice.name}`));
    const list = zhVoices.length ? zhVoices : voices;
    voiceSelect.innerHTML = [
      `<option value="">系统默认</option>`,
      ...list.map((voice) => `<option value="${escapeHtml(voice.name)}">${escapeHtml(voice.name)} · ${escapeHtml(voice.lang)}</option>`),
    ].join("");
  };
  render();
  window.speechSynthesis.onvoiceschanged = render;
}

function startListening() {
  if (!recognition || running) return;
  if (bargeInInput.checked) stopSpeaking();
  lastFinalTranscript = "";
  manualInput.value = "";
  listening = true;
  micButton.classList.add("listening");
  micLabel.textContent = "正在听";
  setStatus("听写中");
  recognition.start();
}

function stopListening() {
  if (!recognition || !listening) return;
  recognition.stop();
}

function stopListeningVisual() {
  listening = false;
  micButton.classList.remove("listening");
  micLabel.textContent = "开始说话";
}

function runManualInput() {
  const text = manualInput.value.trim();
  if (!text) return;
  if (bargeInInput.checked) stopSpeaking();
  runTurn(text);
}

async function runTurn(text) {
  if (!workflow || running) return;
  running = true;
  stopRunButton.disabled = false;
  sendTextButton.disabled = true;
  micButton.disabled = true;
  addMessage("user", text);
  manualInput.value = "";
  setStatus("思考中");
  try {
    const output = await runPublishedWorkflow(workflow, text);
    addMessage("agent", output || "这个 workflow 没有返回文本。");
    speak(output || "");
    setStatus("朗读中");
  } catch (error) {
    addMessage("system", `运行失败：${error.message}`);
    setStatus("运行失败");
  } finally {
    running = false;
    stopRunButton.disabled = true;
    sendTextButton.disabled = false;
    micButton.disabled = !recognition;
  }
}

async function runPublishedWorkflow(targetWorkflow, text) {
  const ids = runtimeIds(targetWorkflow.state);
  if (!ids.length) return text;
  let currentPayload = normalizeWorkflowPayload({
    text,
    audio: { name: null, mime_type: "audio/webm", size: null, transcript: text },
    mediaTypes: ["voice", "text"],
  });
  let lastOutput = text;
  for (const runtimeId of ids) {
    const request = buildRuntimeRequest(targetWorkflow, runtimeId, currentPayload);
    if (!request.canRun) throw new Error(request.error);
    const data = await postRuntimeRequest(request.payload);
    lastOutput = data.output || lastOutput;
    currentPayload = normalizeWorkflowPayload({
      ...currentPayload,
      text: lastOutput,
      images: data.output_images?.length ? data.output_images : currentPayload.images,
    });
  }
  return lastOutput;
}

function normalizeWorkflowPayload(payload = {}) {
  return {
    text: String(payload.text || "").trim(),
    images: Array.isArray(payload.images) ? payload.images.filter(Boolean) : [],
    file: payload.file || null,
    audio: payload.audio || null,
    useKnowledge: Boolean(payload.useKnowledge),
    mediaTypes: Array.isArray(payload.mediaTypes) ? payload.mediaTypes.filter(Boolean) : [],
  };
}

function runtimeIds(state) {
  return Object.entries(state?.nodes || {})
    .map(([id, nodeData]) => ({ id, node: stateNodeElement(nodeData), nodeData }))
    .filter((entry) => entry.node?.dataset.nodeType === "runtime")
    .sort((a, b) => stateNodeOrderValue(a.nodeData, a.node) - stateNodeOrderValue(b.nodeData, b.node))
    .map((entry) => entry.id);
}

function buildRuntimeRequest(targetWorkflow, runtimeId, inputPayload) {
  const state = targetWorkflow.state || {};
  const connected = stateConnectedModulesForRuntime(state, runtimeId);
  const llmModuleId = stateModuleIdsForRuntimePort(state, runtimeId, "llm").find((id) => stateNodeType(state, id) === "llm");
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
  const requestText = composeWorkflowText(inputPayload.text, internalText);
  const mysqlSql = stateMysqlSqlForRuntime(state, runtimeId);
  const documentWrite = stateDocumentWriteForRuntime(state, runtimeId);
  const fileExport = stateFileExportForRuntime(state, runtimeId);
  const chart = stateChartForRuntime(state, runtimeId);
  const playwright = statePlaywrightForRuntime(state, runtimeId);
  const shouldExportFile = fileExportSkillIds.length > 0 || (fileOutputIds.length > 0 && !chartSkillIds.length);
  const canRunMysqlDirect = mysqlSkillIds.length && Boolean(mysqlSql || requestText);
  const canRunWebSearchDirect = webSearchSkillIds.length && Boolean(requestText);
  const canRunWebScraperDirect = webScraperSkillIds.length && Boolean(requestText);
  const canRunPlaywrightDirect = playwrightSkillIds.length && Boolean(requestText || playwright.url);
  const canRunGithubDirect = githubSkillIds.length && Boolean(requestText);
  const canRunRssDirect = rssSkillIds.length && Boolean(requestText);
  const canRunVideoDirect = videoSkillIds.length && Boolean(requestText);
  const canRunDemoReadinessDirect = demoReadinessSkillIds.length > 0;
  const canRunDocumentWriteDirect = documentWriteSkillIds.length && Boolean(documentWrite.path || documentWrite.content || documentWrite.excelRows || documentWrite.excelCell || requestText);
  const canRunFileExportDirect = shouldExportFile && Boolean(requestText);
  const canRunChartDirect = chartSkillIds.length && Boolean(requestText || inputPayload.file);
  if (!llmModuleId && !canRunMysqlDirect && !canRunWebSearchDirect && !canRunWebScraperDirect && !canRunPlaywrightDirect && !canRunGithubDirect && !canRunRssDirect && !canRunVideoDirect && !canRunDemoReadinessDirect && !canRunDocumentWriteDirect && !canRunFileExportDirect && !canRunChartDirect) {
    return { canRun: false, error: `Workflow ${targetWorkflow.name || targetWorkflow.id} 的 ${runtimeId} 没有 LLM，也没有可直接执行的 Skill。` };
  }
  const provider = llmModuleId ? stateSelectedProvider(state, llmModuleId) : demoReadinessSkillIds.length ? "demo-readiness" : documentWriteSkillIds.length ? "document-write" : chartSkillIds.length ? "chart-skill" : mysqlSkillIds.length ? "mysql-skill" : githubSkillIds.length ? "github-code" : videoSkillIds.length ? "video-subtitle" : rssSkillIds.length ? "rss" : playwrightSkillIds.length ? "playwright-browser" : webScraperSkillIds.length ? "web-scraper" : webSearchSkillIds.length ? "web-search" : "file-export";
  const model = llmModuleId ? stateSelectedModel(state, llmModuleId, provider) : demoReadinessSkillIds.length ? "local-readiness-check" : documentWriteSkillIds.length ? "local-file-writer" : chartSkillIds.length ? "python-matplotlib" : mysqlSkillIds.length ? "mysql-skill" : githubSkillIds.length ? "github-code" : videoSkillIds.length ? "yt-dlp" : rssSkillIds.length ? "rss-feed" : playwrightSkillIds.length ? "playwright-chromium" : webScraperSkillIds.length ? "local-http-extractor" : webSearchSkillIds.length ? "web-search" : "local-file-exporter";
  const audioTranscript = inputPayload.audio?.transcript || (inputPayload.mediaTypes.includes("voice") ? inputPayload.text : "");
  return {
    canRun: true,
    payload: {
      text: requestText,
      provider,
      model,
      runtime_id: `voice-agent:${runtimeId}`,
      workflow_id: targetWorkflow.id,
      workflow_name: targetWorkflow.name,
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
      export_file_format: inferExportFormat(fileExport.path) || fileExport.format,
      export_file_path: fileExport.path,
      chart_type: chart.type,
      chart_title: chart.title,
      chart_file_path: chart.path,
      send_to_slack: slackIds.length > 0,
      slack_channel: stateSlackChannelForRuntime(state, runtimeId),
      image_data_url: inputPayload.images[0] || null,
      image_name: inputPayload.images[0] ? "voice-agent-image-input" : null,
      file: inputPayload.file || null,
      audio: inputPayload.audio || (audioTranscript ? { name: null, mime_type: "audio/webm", size: null, transcript: audioTranscript } : null),
    },
  };
}

async function postRuntimeRequest(payload) {
  activeController = new AbortController();
  const requestPayload = {
    ...payload,
    client_run_id: `voice-agent-${payload.workflow_id || "workflow"}-${Date.now()}`,
  };
  try {
    const response = await fetch("/api/run", {
      method: "POST",
      signal: activeController.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestPayload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "运行失败");
    return data;
  } finally {
    activeController = null;
  }
}

function stopRun() {
  if (activeController) {
    activeController.abort();
    setStatus("已停止");
  }
}

function speak(text) {
  if (!text.trim() || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = Number(rateInput.value || 1);
  const selectedVoice = voiceSelect.value;
  if (selectedVoice) {
    utterance.voice = window.speechSynthesis.getVoices().find((voice) => voice.name === selectedVoice) || null;
  }
  utterance.onend = () => {
    setStatus("待机");
    if (autoContinueInput.checked && !running) startListening();
  };
  utterance.onerror = () => setStatus("朗读失败");
  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  setStatus("待机");
}

function addMessage(role, text) {
  const item = document.createElement("div");
  item.className = `message ${role}`;
  const label = role === "user" ? "You" : role === "agent" ? "Agent" : "System";
  item.innerHTML = `<strong>${label}</strong>${escapeHtml(text || "")}`;
  logEl.append(item);
  logEl.scrollTop = logEl.scrollHeight;
}

function setStatus(text) {
  statusEl.textContent = text;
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

function isDirectLink(link) {
  return link?.kind === "module" || Boolean(link?.sourceId && link?.targetId);
}

function stateSelectedProvider(state, moduleId) {
  return stateNodeElement(state?.nodes?.[moduleId])?.dataset.provider || "openai_compatible";
}

function stateSelectedModel(state, moduleId, provider) {
  const node = stateNodeElement(state?.nodes?.[moduleId]);
  const select = node?.querySelector(".model-select");
  const selected = select?.querySelector("option:checked")?.value || select?.value?.trim();
  return selected || (provider === "google" ? appConfig.google_default_model : appConfig.default_model);
}

function stateTextareaValue(state, moduleId, selector) {
  const node = stateNodeElement(state?.nodes?.[moduleId]);
  return node?.querySelector(selector)?.value.trim() || "";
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

function stateCheckboxChecked(state, moduleId, selector, fallback = false) {
  const node = stateNodeElement(state?.nodes?.[moduleId]);
  const checkbox = node?.querySelector(selector);
  return checkbox ? checkbox.checked : fallback;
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
  return stateModuleIdsForRuntimePort(state, runtimeId, "mysql-skill").some((id) => stateCheckboxChecked(state, id, ".mysql-write-input"));
}

function stateDocumentWriteForRuntime(state, runtimeId) {
  const id = stateModuleIdsForRuntimePort(state, runtimeId, "document-write-skill").find((moduleId) => stateNodeType(state, moduleId) === "document-write-skill");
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
  const id = stateModuleIdsForRuntimePort(state, runtimeId, "file-export-skill").find((moduleId) => stateNodeType(state, moduleId) === "file-export-skill");
  const skillFormat = stateSelectValue(state, id, ".file-export-format-input") || "txt";
  const path = stateFileOutputPathForRuntime(state, runtimeId) || stateInputValue(state, id, ".file-export-path-input") || "";
  return { format: inferExportFormat(path) || skillFormat, path };
}

function stateChartForRuntime(state, runtimeId) {
  const id = stateModuleIdsForRuntimePort(state, runtimeId, "chart-skill").find((moduleId) => stateNodeType(state, moduleId) === "chart-skill");
  return {
    type: stateSelectValue(state, id, ".chart-type-input") || "auto",
    title: stateInputValue(state, id, ".chart-title-input") || "",
    path: stateFileOutputPathForRuntime(state, runtimeId),
  };
}

function statePlaywrightForRuntime(state, runtimeId) {
  const id = stateModuleIdsForRuntimePort(state, runtimeId, "playwright-skill").find((moduleId) => stateNodeType(state, moduleId) === "playwright-skill");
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
  return stateModuleIdsForRuntimePort(state, runtimeId, "auto-skill").some((id) => stateCheckboxChecked(state, id, ".force-skill-input"));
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
  return stateInputValue(state, slackId, ".slack-channel-input") || appConfig.slack_channel || "";
}

function composeWorkflowText(externalText, internalTexts) {
  const usefulInternalTexts = internalTexts.filter((text) => text && text !== "测试链接");
  if (externalText && usefulInternalTexts.length) {
    return [`语音 Agent 输入:\n${externalText}`, `Workflow 内部指令:\n${usefulInternalTexts.join("\n\n")}`].join("\n\n");
  }
  return externalText || usefulInternalTexts.join("\n\n");
}

function inferExportFormat(path) {
  const match = String(path || "").trim().toLowerCase().match(/\.([a-z0-9]+)$/);
  if (!match) return "";
  const aliases = { excel: "xlsx", xls: "xlsx", word: "docx", doc: "docx", text: "txt" };
  const format = aliases[match[1]] || match[1];
  return ["xlsx", "csv", "docx", "txt", "pdf"].includes(format) ? format : "";
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;",
  }[char]));
}

window.__UIAGENT_VOICE_READY__ = true;
