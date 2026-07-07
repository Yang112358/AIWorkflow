const workflowsKey = "uiagent-v6-workflows-v1";

const workflowNameInput = document.querySelector("#workflowNameInput");
const workflowMeta = document.querySelector("#workflowMeta");
const statusText = document.querySelector("#statusText");
const useAiInput = document.querySelector("#useAiInput");
const llmProviderSelect = document.querySelector("#llmProviderSelect");
const llmModelSelect = document.querySelector("#llmModelSelect");
const personaInput = document.querySelector("#personaInput");
const ttsProviderSelect = document.querySelector("#ttsProviderSelect");
const ttsApiUrlInput = document.querySelector("#ttsApiUrlInput");
const ttsStatus = document.querySelector("#ttsStatus");
const testTtsButton = document.querySelector("#testTtsButton");
const loadTtsConfigButton = document.querySelector("#loadTtsConfigButton");
const saveTtsConfigButton = document.querySelector("#saveTtsConfigButton");
const ttsVoiceInput = document.querySelector("#ttsVoiceInput");
const ttsModeSelect = document.querySelector("#ttsModeSelect");
const languageSelect = document.querySelector("#languageSelect");
const emotionSelect = document.querySelector("#emotionSelect");
const styleSelect = document.querySelector("#styleSelect");
const speedInput = document.querySelector("#speedInput");
const pitchInput = document.querySelector("#pitchInput");
const volumeInput = document.querySelector("#volumeInput");
const speedValue = document.querySelector("#speedValue");
const pitchValue = document.querySelector("#pitchValue");
const volumeValue = document.querySelector("#volumeValue");
const ttsOutputFormatSelect = document.querySelector("#ttsOutputFormatSelect");
const ttsSampleRateInput = document.querySelector("#ttsSampleRateInput");
const promptTextInput = document.querySelector("#promptTextInput");
const referenceAudioInput = document.querySelector("#referenceAudioInput");
const ttsInstructionInput = document.querySelector("#ttsInstructionInput");
const sourceTextInput = document.querySelector("#sourceTextInput");
const performanceTextInput = document.querySelector("#performanceTextInput");
const traceOutput = document.querySelector("#traceOutput");
const saveButton = document.querySelector("#saveButton");
const generateButton = document.querySelector("#generateButton");
const synthesizeButton = document.querySelector("#synthesizeButton");
const stopButton = document.querySelector("#stopButton");
const audioPreview = document.querySelector("#audioPreview");

let appConfig = {};
let workflow = null;
let ttsProviderPayload = null;
let running = false;

init();

async function init() {
  bindEvents();
  setStatus("加载中");
  appConfig = await fetchJson("/api/config");
  fillModelSelect();
  hydrateTtsDefaults(defaultTtsConfig());
  await loadTtsProviderConfig({ silent: true });
  workflow = await loadWorkflow();
  hydrateFromWorkflow(workflow);
  updateRangeLabels();
  setStatus("待机");
  document.body.dataset.voiceStudioReady = "true";
  window.__UIAGENT_VOICE_OUTPUT_STUDIO_READY__ = true;
}

function bindEvents() {
  llmProviderSelect.addEventListener("change", () => fillModelSelect());
  saveButton.addEventListener("click", () => saveWorkflow());
  generateButton.addEventListener("click", () => generatePerformanceText());
  synthesizeButton.addEventListener("click", () => synthesizeCurrentText({ autoplay: true }));
  stopButton.addEventListener("click", stopAudio);
  testTtsButton.addEventListener("click", testTtsProvider);
  loadTtsConfigButton.addEventListener("click", () => loadTtsProviderConfig({ silent: false }));
  saveTtsConfigButton.addEventListener("click", saveTtsProviderConfig);
  for (const input of [speedInput, pitchInput, volumeInput]) {
    input.addEventListener("input", updateRangeLabels);
  }
}

async function loadWorkflow() {
  const workflowId = workflowIdFromLocation();
  if (!workflowId) throw new Error("URL 中没有 workflow id。");
  try {
    const data = await fetchJson(`/api/workflows/${encodeURIComponent(workflowId)}`);
    if (data.workflow) return data.workflow;
  } catch {
    const local = localWorkflow(workflowId);
    if (local) return local;
  }
  return createDefaultWorkflow(workflowId);
}

function workflowIdFromLocation() {
  const match = window.location.pathname.match(/\/voice-output\/([^/]+)\/studio\/?$/);
  return match ? decodeURIComponent(match[1]) : new URLSearchParams(window.location.search).get("workflow_id");
}

function createDefaultWorkflow(id) {
  const profile = defaultProfile();
  const name = `语音 workflow ${new Date().toLocaleString()}`;
  return {
    id,
    name,
    savedAt: new Date().toISOString(),
    state: createVoiceOutputWorkflowState(profile),
    voice: profile,
    interface: voiceOutputInterface(id),
  };
}

function hydrateFromWorkflow(item) {
  const profile = { ...defaultProfile(), ...(item.voice || {}) };
  workflowNameInput.value = item.name || "Voice Runtime Workflow";
  workflowMeta.textContent = `Workflow ${item.id} · Transcript/Text -> Voice LLM -> Voice Runtime -> TTSProvider`;
  useAiInput.checked = profile.use_ai_performance !== false;
  llmProviderSelect.value = profile.llm_provider || "openai_compatible";
  fillModelSelect(profile.llm_model || "");
  personaInput.value = profile.persona || "";
  hydrateTtsDefaults(profile);
  const sample = profile.sample_text || "欢迎来到 UIAgent 语音 workflow 测试。这里的文本会先被改写成适合朗读的稿件，然后交给 TTSProvider 生成音频。";
  sourceTextInput.value = sourceTextInput.value || sample;
  performanceTextInput.value = profile.last_performance_text || "";
}

function hydrateTtsDefaults(profile) {
  ttsProviderSelect.value = profile.tts_provider || "cosyvoice";
  ttsApiUrlInput.value = profile.tts_api_url || appConfig.tts_api_url || "http://127.0.0.1:9880";
  ttsVoiceInput.value = profile.tts_default_voice || profile.voice || "default";
  ttsModeSelect.value = profile.tts_mode || profile.mode || "instruct";
  languageSelect.value = profile.language || "zh-CN";
  emotionSelect.value = profile.emotion || "warm";
  styleSelect.value = profile.style || "storytelling";
  speedInput.value = Number(profile.speed || 1);
  pitchInput.value = Number(profile.pitch || 1);
  volumeInput.value = Number(profile.volume || 1);
  ttsOutputFormatSelect.value = profile.tts_output_format || profile.output_format || "wav";
  ttsSampleRateInput.value = Number(profile.sample_rate || 22050);
  promptTextInput.value = profile.prompt_text || "";
  referenceAudioInput.value = profile.reference_audio_url || "";
  ttsInstructionInput.value = profile.instruction || "";
}

function fillModelSelect(preferred = "") {
  const provider = llmProviderSelect.value || "openai_compatible";
  const options = provider === "google"
    ? (appConfig.google_model_options || ["gemini-2.0-flash", "gemini-1.5-flash"])
    : (appConfig.model_options || ["qwen3:8b"]);
  const defaultModel = provider === "google" ? appConfig.google_default_model : appConfig.default_model;
  const selected = preferred || llmModelSelect.value || defaultModel || options[0] || "";
  llmModelSelect.innerHTML = options.map((model) => `<option value="${escapeHtml(model)}">${escapeHtml(model)}</option>`).join("");
  if (selected && !options.includes(selected)) {
    llmModelSelect.insertAdjacentHTML("afterbegin", `<option value="${escapeHtml(selected)}">${escapeHtml(selected)}</option>`);
  }
  llmModelSelect.value = selected;
}

function updateRangeLabels() {
  speedValue.textContent = Number(speedInput.value || 1).toFixed(2);
  pitchValue.textContent = Number(pitchInput.value || 1).toFixed(2);
  volumeValue.textContent = Number(volumeInput.value || 1).toFixed(2);
}

async function testTtsProvider() {
  setTtsStatus("检测中");
  const params = new URLSearchParams({
    provider: ttsProviderSelect.value || "cosyvoice",
    api_url: ttsApiUrlInput.value.trim() || "http://127.0.0.1:9880",
  });
  try {
    const data = await fetchJson(`/api/voice/tts/health?${params.toString()}`);
    setTtsStatus(data.ok ? `可用 · ${data.backend || data.provider || "tts"}` : "不可用");
    renderTrace(data);
  } catch (error) {
    setTtsStatus("检测失败");
    traceOutput.textContent = error.message;
  }
}

async function loadTtsProviderConfig({ silent = false } = {}) {
  if (!silent) setTtsStatus("读取中");
  const params = new URLSearchParams({
    provider: ttsProviderSelect.value || "cosyvoice",
    api_url: ttsApiUrlInput.value.trim() || appConfig.tts_api_url || "http://127.0.0.1:9880",
  });
  try {
    const data = await fetchJson(`/api/voice/tts/config?${params.toString()}`);
    ttsProviderPayload = data;
    if (data.config) hydrateTtsDefaults({ ...defaultProfile(), ...data.config, tts_api_url: data.api_url || ttsApiUrlInput.value });
    setTtsStatus(`已读取 · ${data.backend || data.provider || "tts"}`);
    if (!silent) renderTrace(data);
  } catch (error) {
    if (!silent) {
      setTtsStatus("读取失败");
      traceOutput.textContent = error.message;
    }
  }
}

async function saveTtsProviderConfig() {
  const profile = profileFromUi();
  setTtsStatus("保存中");
  try {
    const data = await fetchJson("/api/voice/tts/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: profile.tts_provider,
        api_url: profile.tts_api_url,
        config: providerConfigFromProfile(profile),
      }),
    });
    ttsProviderPayload = data;
    setTtsStatus(`已保存 · ${data.backend || data.provider || "tts"}`);
    renderTrace(data);
  } catch (error) {
    setTtsStatus("保存失败");
    traceOutput.textContent = error.message;
  }
}

async function generatePerformanceText() {
  const text = sourceTextInput.value.trim();
  if (!text) {
    setStatus("缺少文本");
    return;
  }
  setRunning(true, "生成中");
  try {
    const profile = profileFromUi();
    const data = await fetchJson("/api/voice-output/perform", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        workflow_id: workflow.id,
        workflow_name: workflowNameInput.value.trim() || workflow.name,
        provider: profile.llm_provider,
        model: profile.llm_model,
        persona: profile.persona,
        style: profile.style,
        emotion: profile.emotion,
        language: profile.language,
        use_ai: profile.use_ai_performance,
      }),
    });
    performanceTextInput.value = data.performance_text || text;
    renderTrace(data);
    setStatus(data.ai_used ? "已生成朗读稿" : "已使用原文");
  } catch (error) {
    setStatus("生成失败");
    traceOutput.textContent = error.message;
  } finally {
    setRunning(false);
  }
}

async function synthesizeCurrentText({ autoplay = false } = {}) {
  const text = (performanceTextInput.value || sourceTextInput.value).trim();
  if (!text) {
    setStatus("没有可生成音频的文本");
    return;
  }
  const profile = profileFromUi();
  setRunning(true, "生成音频中");
  stopAudio();
  try {
    const data = await fetchJson("/api/voice-output/synthesize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        workflow_id: workflow.id,
        provider: profile.tts_provider,
        api_url: profile.tts_api_url,
        voice: profile.tts_default_voice,
        mode: profile.tts_mode,
        language: profile.language,
        emotion: profile.emotion,
        style: profile.style,
        speed: profile.speed,
        pitch: profile.pitch,
        volume: profile.volume,
        output_format: profile.tts_output_format,
        prompt_text: profile.prompt_text,
        reference_audio_url: profile.reference_audio_url,
        instruction: profile.instruction || buildProviderInstruction(profile),
        sample_rate: profile.sample_rate,
      }),
    });
    if (data.audio_url && audioPreview) {
      audioPreview.src = data.audio_url;
      audioPreview.hidden = false;
      if (autoplay) await audioPreview.play();
    }
    renderTrace(data);
    setStatus("音频已生成");
  } catch (error) {
    setStatus("音频生成失败");
    traceOutput.textContent = error.message;
  } finally {
    setRunning(false);
  }
}

async function saveWorkflow() {
  const profile = profileFromUi();
  workflow = {
    ...workflow,
    name: workflowNameInput.value.trim() || workflow.name || "Voice Runtime Workflow",
    savedAt: new Date().toISOString(),
    state: createVoiceOutputWorkflowState(profile),
    voice: {
      ...profile,
      sample_text: sourceTextInput.value.trim(),
      last_performance_text: performanceTextInput.value.trim(),
    },
    interface: voiceOutputInterface(workflow.id),
  };
  setRunning(true, "保存中");
  try {
    const data = await fetchJson("/api/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(workflow),
    });
    syncLocalWorkflow(workflow);
    renderTrace(data);
    setStatus("已保存");
  } catch (error) {
    setStatus("保存失败");
    traceOutput.textContent = error.message;
  } finally {
    setRunning(false);
  }
}

function profileFromUi() {
  return {
    ...defaultProfile(),
    llm_provider: llmProviderSelect.value || "openai_compatible",
    llm_model: llmModelSelect.value || "",
    persona: personaInput.value.trim() || "温柔、清晰、可信赖的中文旁白",
    tts_provider: ttsProviderSelect.value || "cosyvoice",
    tts_api_url: ttsApiUrlInput.value.trim() || appConfig.tts_api_url || "http://127.0.0.1:9880",
    tts_default_voice: ttsVoiceInput.value.trim() || "default",
    tts_mode: ttsModeSelect.value || "instruct",
    language: languageSelect.value || "zh-CN",
    emotion: emotionSelect.value || "warm",
    style: styleSelect.value || "storytelling",
    speed: Number(speedInput.value || 1),
    pitch: Number(pitchInput.value || 1),
    volume: Number(volumeInput.value || 1),
    tts_output_format: ttsOutputFormatSelect.value || "wav",
    sample_rate: Number(ttsSampleRateInput.value || 22050),
    prompt_text: promptTextInput.value.trim(),
    reference_audio_url: referenceAudioInput.value.trim(),
    instruction: ttsInstructionInput.value.trim(),
    use_ai_performance: useAiInput.checked,
  };
}

function providerConfigFromProfile(profile) {
  return {
    voice: profile.tts_default_voice,
    mode: profile.tts_mode,
    language: profile.language,
    emotion: profile.emotion,
    style: profile.style,
    speed: profile.speed,
    pitch: profile.pitch,
    volume: profile.volume,
    output_format: profile.tts_output_format,
    prompt_text: profile.prompt_text,
    reference_audio_url: profile.reference_audio_url,
    instruction: profile.instruction,
    sample_rate: profile.sample_rate,
  };
}

function defaultTtsConfig() {
  const providerConfig = ttsProviderPayload?.config || {};
  return {
    tts_provider: appConfig.tts_provider || "cosyvoice",
    tts_api_url: appConfig.tts_api_url || "http://127.0.0.1:9880",
    tts_default_voice: providerConfig.voice || appConfig.tts_default_voice || "default",
    tts_mode: providerConfig.mode || "instruct",
    language: providerConfig.language || "zh-CN",
    emotion: providerConfig.emotion || "warm",
    style: providerConfig.style || "storytelling",
    speed: Number(providerConfig.speed || 1),
    pitch: Number(providerConfig.pitch || 1),
    volume: Number(providerConfig.volume || 1),
    tts_output_format: providerConfig.output_format || appConfig.tts_output_format || "wav",
    sample_rate: Number(providerConfig.sample_rate || 22050),
    prompt_text: providerConfig.prompt_text || "",
    reference_audio_url: providerConfig.reference_audio_url || "",
    instruction: providerConfig.instruction || "",
  };
}

function defaultProfile() {
  return {
    type: "voice-output-workflow",
    enabled: true,
    mode: "text_to_speech_agent",
    input_media: "text",
    output_media: "audio",
    stt_provider: "stt-provider-api-or-text",
    ...defaultTtsConfig(),
    llm_provider: "openai_compatible",
    llm_model: appConfig.default_model || "qwen3:8b",
    persona: "温柔、清晰、可信赖的中文旁白",
    use_ai_performance: true,
  };
}

function buildProviderInstruction(profile) {
  return `${profile.persona}；风格：${profile.style}；情感：${profile.emotion}；语言：${profile.language}`;
}

function stopAudio() {
  if (!audioPreview) return;
  audioPreview.pause();
  audioPreview.currentTime = 0;
  if (!running) setStatus("待机");
}

function setRunning(value, status = "") {
  running = value;
  for (const button of [generateButton, saveButton, synthesizeButton, testTtsButton, loadTtsConfigButton, saveTtsConfigButton]) {
    button.disabled = value;
  }
  if (status) setStatus(status);
}

function setStatus(text) {
  statusText.textContent = text;
}

function setTtsStatus(text) {
  ttsStatus.textContent = text;
}

function renderTrace(data) {
  traceOutput.textContent = JSON.stringify(data, null, 2);
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || "请求失败");
  return data;
}

function localWorkflow(id) {
  return loadLocalWorkflows().find((item) => item.id === id);
}

function loadLocalWorkflows() {
  try {
    const workflows = JSON.parse(localStorage.getItem(workflowsKey) || "[]");
    return Array.isArray(workflows) ? workflows : [];
  } catch {
    return [];
  }
}

function syncLocalWorkflow(item) {
  const workflows = [item, ...loadLocalWorkflows().filter((candidate) => candidate.id !== item.id)].slice(0, 40);
  localStorage.setItem(workflowsKey, JSON.stringify(workflows));
}

function voiceOutputInterface(workflowId) {
  return {
    type: "voice-output-workflow",
    route: `/voice-output/${encodeURIComponent(workflowId)}/studio`,
    input: { direction: "input", type: "chat", mediaTypes: ["text"], label: "文本/transcript" },
    output: { direction: "output", type: "output", mediaTypes: ["text", "audio"], label: "朗读稿/音频" },
  };
}

function createVoiceOutputWorkflowState(profile = defaultProfile()) {
  const model = escapeHtml(profile.llm_model || appConfig.default_model || "qwen3:8b");
  const sourceText = escapeHtml(sourceTextInput?.value || "把这里替换为要朗读的文本，或 STTProvider 返回的 transcript。");
  return {
    nodes: {
      "voice-transcript-input": {
        left: "260px",
        top: "260px",
        html: `<section class="module module-chat" data-node-id="voice-transcript-input" data-node-type="chat" style="left: 260px; top: 260px;"><button class="port module-port port-right" data-port="voice-transcript-input" data-input-media="text" type="button" aria-label="连接文本或 transcript 输入"></button><div class="module-head drag-handle"><p>文本 / transcript 输入</p><button class="delete-module" data-delete-node="voice-transcript-input" type="button" aria-label="删除文本输入">×</button></div><textarea class="text-input" placeholder="输入要朗读的文本，或放入 STTProvider 返回的 transcript">${sourceText}</textarea></section>`,
      },
      "voice-llm-input": {
        left: "600px",
        top: "260px",
        html: `<section class="module module-llm" data-node-id="voice-llm-input" data-node-type="llm" data-provider="openai_compatible" style="left: 600px; top: 260px;"><button class="port module-port port-bottom" data-port="voice-llm-input" type="button" aria-label="连接 Voice LLM"></button><div class="module-head drag-handle"><p>Voice LLM</p><button class="delete-module" data-delete-node="voice-llm-input" type="button" aria-label="删除 Voice LLM">×</button></div><label>朗读稿生成模型</label><select class="model-select" data-provider="openai_compatible"><option value="${model}" selected>${model}</option></select></section>`,
      },
      "voice-runtime-1": {
        left: "520px",
        top: "520px",
        html: `<section class="module module-runtime voice-runtime selected-runtime" data-node-id="voice-runtime-1" data-node-type="runtime" data-runtime-kind="voice-output" style="left: 520px; top: 520px;"><button class="port runtime-port runtime-chat" data-port="voice-runtime-1:chat" data-runtime-id="voice-runtime-1" data-accepts="chat" type="button" aria-label="Voice Runtime 文本输入端口"></button><button class="port runtime-port runtime-llm" data-port="voice-runtime-1:llm" data-runtime-id="voice-runtime-1" data-accepts="llm" type="button" aria-label="Voice Runtime LLM 端口"></button><button class="port runtime-port runtime-output" data-port="voice-runtime-1:output" data-runtime-id="voice-runtime-1" data-accepts="output" type="button" aria-label="Voice Runtime 朗读稿输出端口"></button><div class="module-head drag-handle centered"><p>Voice Runtime</p><button class="delete-module" data-delete-node="voice-runtime-1" type="button" aria-label="删除 Voice Runtime">×</button></div><div class="runtime-core"><div class="runtime-icon">AI</div><div><strong>等待调音</strong><span>${escapeHtml(profile.tts_provider || "cosyvoice")} · ${escapeHtml(profile.tts_default_voice || "default")}</span></div></div><div class="file-preview voice-runtime-provider-summary">语音 workflow 只保留文本/transcript、Voice LLM、Voice Runtime、朗读稿输出；实际音频由 TTSProvider API 生成。</div></section>`,
      },
      "voice-script-output": {
        left: "900px",
        top: "520px",
        html: `<section class="module module-output" data-node-id="voice-script-output" data-node-type="output" style="left: 900px; top: 520px;"><button class="port module-port port-left" data-port="voice-script-output" data-output-sink-media="text" type="button" aria-label="连接朗读稿输出"></button><button class="port module-port port-right output-chain-port" data-port="voice-script-output:as-chat" data-connects-as="chat" data-output-media="text" type="button" aria-label="输出朗读稿到文字输入或 Runtime"></button><div class="module-head drag-handle"><p>朗读稿输出</p><button class="delete-module" data-delete-node="voice-script-output" type="button" aria-label="删除朗读稿输出">×</button></div><textarea class="output-box" readonly placeholder="Voice Runtime 生成的朗读稿会显示在这里；音频由调音台调用 TTSProvider 生成"></textarea></section>`,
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

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;",
  }[char]));
}
