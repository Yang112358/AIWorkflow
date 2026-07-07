from __future__ import annotations

import asyncio
import base64
import csv
import html
import io
import json
import os
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, quote_plus, unquote, urljoin, urlparse
from uuid import uuid4

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, model_validator


ROOT = Path(__file__).resolve().parent
CONFIG_DIR = ROOT / "config"
LOCAL_CONFIG = CONFIG_DIR / "llm.local.json"
EXAMPLE_CONFIG = CONFIG_DIR / "llm.example.json"
USER_DOCS_DIR = ROOT / "docs"
USER_KNOWLEDGE_DIR = USER_DOCS_DIR / "knowledge"
USER_HISTORY_DIR = USER_DOCS_DIR / "history"
USER_HISTORY_RUNS_DIR = USER_HISTORY_DIR / "runs"
USER_UPLOADS_DIR = USER_DOCS_DIR / "uploads"
USER_GITHUB_DIR = USER_DOCS_DIR / "github"
USER_OUTPUTS_DIR = USER_DOCS_DIR / "outputs"
USER_WORKFLOWS_DIR = USER_DOCS_DIR / "workflows"
KNOWLEDGE_EXTENSIONS = {".txt", ".md", ".markdown", ".json", ".csv", ".tsv", ".log", ".py", ".js", ".ts", ".tsx", ".html", ".css", ".pdf", ".docx", ".pptx", ".xlsx"}


class LlmConfig(BaseModel):
    provider: str = "openai_compatible"
    local_interface: str = "openai_compatible"
    api_url: str = "https://api.myaisat.com/v1/chat/completions"
    bearer_token: str = ""
    default_model: str = "qwen3.6:8b"
    model_options: list[str] = Field(default_factory=lambda: ["qwen3.6:8b", "qwen3:8b"])
    google_api_key: str = ""
    google_default_model: str = "gemini-2.0-flash"
    google_model_options: list[str] = Field(default_factory=lambda: ["gemini-2.0-flash", "gemini-1.5-flash", "gemma-4-31b-it"])
    web_search_provider: str = "duckduckgo"
    web_search_google_api_key: str = ""
    web_search_google_cx: str = ""
    web_search_bing_api_key: str = ""
    system_prompt: str = "你是一个高效的 AI 助手，回答请尽可能简练。"
    temperature: float = 0.7
    timeout_seconds: float = 60
    knowledge_base_path: str = Field(default_factory=lambda: str(USER_KNOWLEDGE_DIR))
    knowledge_max_files: int = 6
    slack_webhook_url: str = ""
    slack_bot_token: str = ""
    slack_channel: str = ""
    mysql_host: str = ""
    mysql_port: int = 3306
    mysql_database: str = ""
    mysql_user: str = ""
    mysql_password: str = ""
    tts_provider: str = "cosyvoice"
    tts_api_url: str = "http://127.0.0.1:9880"
    tts_default_voice: str = "default"
    tts_output_format: str = "wav"
    tts_timeout_seconds: float = 120


class FileInput(BaseModel):
    name: str = Field(max_length=260)
    mime_type: str = Field(default="application/octet-stream", max_length=120)
    text: str = Field(default="", max_length=20000)
    data_url: str | None = Field(default=None, max_length=20_000_000)
    size: int | None = None


class AudioInput(BaseModel):
    name: str | None = Field(default=None, max_length=260)
    mime_type: str = Field(default="audio/webm", max_length=120)
    transcript: str = Field(default="", max_length=12000)
    size: int | None = None


class RunRequest(BaseModel):
    client_run_id: str = Field(default="", max_length=120)
    text: str = Field(default="", max_length=12000)
    image_data_url: str | None = Field(default=None, max_length=12_000_000)
    image_name: str | None = Field(default=None, max_length=260)
    file: FileInput | None = None
    audio: AudioInput | None = None
    model: str | None = None
    provider: str | None = Field(default=None, max_length=40)
    runtime_id: str | None = Field(default=None, max_length=80)
    workflow_id: str | None = Field(default=None, max_length=120)
    workflow_name: str | None = Field(default=None, max_length=260)
    connected_modules: list[str] = Field(default_factory=list, max_length=30)
    use_knowledge_base: bool = False
    use_auto_skill: bool = False
    use_mysql_skill: bool = False
    use_history_skill: bool = False
    use_web_search_skill: bool = False
    use_github_skill: bool = False
    use_rss_skill: bool = False
    use_video_skill: bool = False
    use_web_scraper_skill: bool = False
    use_playwright_skill: bool = False
    use_demo_readiness_skill: bool = False
    use_document_write_skill: bool = False
    use_file_export_skill: bool = False
    use_chart_skill: bool = False
    force_skill_call: bool = False
    history_use_context: bool = True
    history_record_run: bool = True
    mysql_sql: str = Field(default="", max_length=50000)
    mysql_allow_write: bool = False
    document_action: str = Field(default="", max_length=40)
    document_path: str = Field(default="", max_length=500)
    document_content: str = Field(default="", max_length=200000)
    document_sheet: str = Field(default="Sheet1", max_length=80)
    document_excel_rows: str = Field(default="", max_length=200000)
    document_excel_cell: str = Field(default="", max_length=20)
    document_excel_value: str = Field(default="", max_length=5000)
    playwright_url: str = Field(default="", max_length=1000)
    playwright_action: str = Field(default="ui_check", max_length=40)
    playwright_selector: str = Field(default="", max_length=1000)
    playwright_save_screenshot: bool = True
    export_file_format: str = Field(default="txt", max_length=20)
    export_file_path: str = Field(default="", max_length=500)
    chart_type: str = Field(default="auto", max_length=40)
    chart_title: str = Field(default="", max_length=160)
    chart_file_path: str = Field(default="", max_length=500)
    send_to_slack: bool = False
    slack_channel: str | None = Field(default=None, max_length=120)
    temperature: float | None = Field(default=None, ge=0, le=2)

    @model_validator(mode="after")
    def require_any_input(self) -> "RunRequest":
        has_file = bool(self.file and (self.file.text.strip() or self.file.data_url or self.file.name))
        has_audio = bool(self.audio and (self.audio.transcript.strip() or self.audio.name))
        has_document_write = self.use_document_write_skill and (self.document_path.strip() or self.document_content.strip() or self.document_excel_rows.strip() or self.document_excel_cell.strip())
        if not self.text.strip() and not self.mysql_sql.strip() and not self.image_data_url and not has_file and not has_audio and not self.use_knowledge_base and not self.use_auto_skill and not self.use_mysql_skill and not self.use_history_skill and not self.use_web_search_skill and not self.use_github_skill and not self.use_rss_skill and not self.use_video_skill and not self.use_web_scraper_skill and not self.use_playwright_skill and not self.use_demo_readiness_skill and not self.use_file_export_skill and not self.use_chart_skill and not has_document_write:
            raise ValueError("Text, image, file, or audio input is required.")
        return self


class KnowledgeUploadRequest(BaseModel):
    name: str = Field(max_length=260)
    mime_type: str = Field(default="text/plain", max_length=120)
    text: str = Field(default="", max_length=500000)
    data_url: str | None = Field(default=None, max_length=20_000_000)
    size: int | None = None


class HistoryDeleteRequest(BaseModel):
    record_ids: list[str] = Field(default_factory=list, max_length=100)
    workflow_id: str | None = Field(default=None, max_length=120)


class WorkflowSaveRequest(BaseModel):
    id: str = Field(max_length=120)
    name: str = Field(default="Untitled workflow", max_length=260)
    savedAt: str | None = Field(default=None, max_length=80)
    state: dict[str, Any] = Field(default_factory=dict)
    voice: dict[str, Any] = Field(default_factory=dict)
    interface: dict[str, Any] = Field(default_factory=dict)


class VoicePerformanceRequest(BaseModel):
    text: str = Field(max_length=50000)
    workflow_id: str | None = Field(default=None, max_length=120)
    workflow_name: str | None = Field(default=None, max_length=260)
    provider: str | None = Field(default=None, max_length=40)
    model: str | None = Field(default=None, max_length=120)
    persona: str = Field(default="温柔、清晰、可信赖的中文旁白", max_length=260)
    style: str = Field(default="storytelling", max_length=80)
    emotion: str = Field(default="warm", max_length=80)
    language: str = Field(default="zh-CN", max_length=40)
    use_ai: bool = True
    temperature: float | None = Field(default=None, ge=0, le=2)


class VoiceSynthesisRequest(BaseModel):
    text: str = Field(max_length=50000)
    workflow_id: str | None = Field(default=None, max_length=120)
    provider: str | None = Field(default=None, max_length=40)
    api_url: str | None = Field(default=None, max_length=500)
    voice: str | None = Field(default=None, max_length=160)
    mode: str = Field(default="instruct", max_length=40)
    language: str = Field(default="zh-CN", max_length=40)
    emotion: str = Field(default="warm", max_length=80)
    style: str = Field(default="storytelling", max_length=80)
    speed: float = Field(default=1.0, ge=0.5, le=2.0)
    pitch: float = Field(default=1.0, ge=0.5, le=2.0)
    volume: float = Field(default=1.0, ge=0.0, le=1.0)
    output_format: str | None = Field(default=None, max_length=20)
    prompt_text: str = Field(default="", max_length=2000)
    reference_audio_url: str = Field(default="", max_length=1000)
    instruction: str = Field(default="", max_length=2000)
    sample_rate: int | None = Field(default=None, ge=8000, le=48000)


class VoiceTtsProviderConfigRequest(BaseModel):
    provider: str | None = Field(default=None, max_length=40)
    api_url: str | None = Field(default=None, max_length=500)
    config: dict[str, Any] = Field(default_factory=dict)


class LlmSettingsUpdate(BaseModel):
    provider: str | None = Field(default=None, max_length=40)
    local_interface: str | None = Field(default=None, max_length=40)
    api_url: str | None = Field(default=None, max_length=500)
    bearer_token: str | None = Field(default=None, max_length=1000)
    default_model: str | None = Field(default=None, max_length=120)
    model_options: list[str | None] | None = Field(default=None, max_length=100)
    google_api_key: str | None = Field(default=None, max_length=400)
    google_default_model: str | None = Field(default=None, max_length=120)
    web_search_provider: str | None = Field(default=None, max_length=40)
    web_search_google_api_key: str | None = Field(default=None, max_length=400)
    web_search_google_cx: str | None = Field(default=None, max_length=200)
    web_search_bing_api_key: str | None = Field(default=None, max_length=400)
    knowledge_base_path: str | None = Field(default=None, max_length=1000)
    knowledge_max_files: int | None = Field(default=None, ge=1, le=30)
    slack_webhook_url: str | None = Field(default=None, max_length=1000)
    slack_bot_token: str | None = Field(default=None, max_length=2000)
    slack_channel: str | None = Field(default=None, max_length=120)
    mysql_host: str | None = Field(default=None, max_length=260)
    mysql_port: int | None = Field(default=None, ge=1, le=65535)
    mysql_database: str | None = Field(default=None, max_length=260)
    mysql_user: str | None = Field(default=None, max_length=260)
    mysql_password: str | None = Field(default=None, max_length=2000)
    tts_provider: str | None = Field(default=None, max_length=40)
    tts_api_url: str | None = Field(default=None, max_length=500)
    tts_default_voice: str | None = Field(default=None, max_length=160)
    tts_output_format: str | None = Field(default=None, max_length=20)
    tts_timeout_seconds: float | None = Field(default=None, ge=1, le=600)
    temperature: float | None = Field(default=None, ge=0, le=2)
    timeout_seconds: float | None = Field(default=None, ge=1, le=300)


class SlackTestRequest(BaseModel):
    text: str = Field(default="UIAgent V6 Slack test message.", max_length=4000)
    channel: str | None = Field(default=None, max_length=120)
    slack_webhook_url: str | None = Field(default=None, max_length=1000)
    slack_bot_token: str | None = Field(default=None, max_length=2000)


class RunCancelRequest(BaseModel):
    client_run_id: str = Field(max_length=120)


RUN_CANCEL_TTL_SECONDS = 3600
RUN_CANCELLED_AT: dict[str, float] = {}


def current_timestamp() -> float:
    return datetime.now(timezone.utc).timestamp()


def prune_cancelled_runs() -> None:
    cutoff = current_timestamp() - RUN_CANCEL_TTL_SECONDS
    for run_id, cancelled_at in list(RUN_CANCELLED_AT.items()):
        if cancelled_at < cutoff:
            RUN_CANCELLED_AT.pop(run_id, None)


def mark_run_cancelled(run_id: str) -> None:
    value = run_id.strip()
    if not value:
        return
    prune_cancelled_runs()
    RUN_CANCELLED_AT[value] = current_timestamp()


def run_cancel_requested(run_id: str | None) -> bool:
    if not run_id:
        return False
    prune_cancelled_runs()
    return run_id.strip() in RUN_CANCELLED_AT


async def raise_if_run_cancelled(request: RunRequest, http_request: Request | None = None) -> None:
    if run_cancel_requested(request.client_run_id):
        raise HTTPException(status_code=499, detail="Run cancelled by client.")
    if http_request is not None and await http_request.is_disconnected():
        raise HTTPException(status_code=499, detail="Client disconnected.")


def load_config() -> LlmConfig:
    ensure_user_data_dirs()
    config_path = LOCAL_CONFIG if LOCAL_CONFIG.exists() else EXAMPLE_CONFIG
    raw: dict[str, Any] = {}
    if config_path.exists():
        raw = read_json_file(config_path)
    raw_has_model_options = isinstance(raw.get("model_options"), list)

    env_map = {
        "UIAGENTV6_LLM_PROVIDER": "provider",
        "UIAGENTV6_LLM_INTERFACE": "local_interface",
        "UIAGENTV6_LLM_URL": "api_url",
        "UIAGENTV6_LLM_TOKEN": "bearer_token",
        "UIAGENTV6_LLM_MODEL": "default_model",
        "UIAGENTV6_GOOGLE_API_KEY": "google_api_key",
        "UIAGENTV6_GOOGLE_MODEL": "google_default_model",
        "UIAGENTV6_WEB_SEARCH_PROVIDER": "web_search_provider",
        "UIAGENTV6_GOOGLE_SEARCH_API_KEY": "web_search_google_api_key",
        "UIAGENTV6_GOOGLE_SEARCH_CX": "web_search_google_cx",
        "UIAGENTV6_BING_SEARCH_API_KEY": "web_search_bing_api_key",
        "UIAGENTV6_KNOWLEDGE_PATH": "knowledge_base_path",
        "UIAGENTV6_SLACK_WEBHOOK_URL": "slack_webhook_url",
        "UIAGENTV6_SLACK_BOT_TOKEN": "slack_bot_token",
        "UIAGENTV6_SLACK_CHANNEL": "slack_channel",
        "UIAGENTV6_MYSQL_HOST": "mysql_host",
        "UIAGENTV6_MYSQL_DATABASE": "mysql_database",
        "UIAGENTV6_MYSQL_USER": "mysql_user",
        "UIAGENTV6_MYSQL_PASSWORD": "mysql_password",
        "UIAGENTV6_TTS_PROVIDER": "tts_provider",
        "UIAGENTV6_TTS_API_URL": "tts_api_url",
        "UIAGENTV6_TTS_DEFAULT_VOICE": "tts_default_voice",
        "UIAGENTV6_TTS_OUTPUT_FORMAT": "tts_output_format",
    }
    for env_name, key in env_map.items():
        if os.getenv(env_name):
            raw[key] = os.environ[env_name]

    config = LlmConfig(**raw)
    if not config.knowledge_base_path.strip():
        config.knowledge_base_path = str(USER_KNOWLEDGE_DIR)
    ollama_models = discover_ollama_models()
    discovered_models = [] if raw_has_model_options else ollama_models
    if raw_has_model_options:
        config.model_options = unique_models(config.model_options)
    else:
        config.model_options = unique_models([config.default_model, *config.model_options, *discovered_models])
    if config.default_model not in config.model_options:
        if raw_has_model_options and config.model_options:
            config.default_model = config.model_options[0]
        else:
            config.model_options.insert(0, config.default_model)

    if config.google_default_model not in config.google_model_options:
        config.google_model_options.insert(0, config.google_default_model)
    return config


def unique_models(models: list[str]) -> list[str]:
    unique: list[str] = []
    for model in models:
        value = model.strip()
        if value and value not in unique:
            unique.append(value)
    return unique


def read_json_file(path: Path) -> dict[str, Any]:
    text = path.read_text(encoding="utf-8-sig")
    text = text.replace("\ufeff", "", 1)
    return json.loads(text)


def safe_filename(name: str, fallback: str = "upload.txt") -> str:
    raw = Path(name or fallback).name.strip()
    raw = re.sub(r"[^A-Za-z0-9._ -]+", "_", raw).strip(" .")
    if not raw:
        raw = fallback
    return raw[:180]


def count_files(root: Path) -> int:
    if not root.exists():
        return 0
    return sum(1 for path in root.rglob("*") if path.is_file() and path.name != ".gitkeep")


def count_history_records() -> int:
    history_file = USER_HISTORY_DIR / "runtime_records.jsonl"
    if not history_file.exists():
        return 0
    try:
        return sum(1 for line in history_file.read_text(encoding="utf-8").splitlines() if line.strip())
    except OSError:
        return 0


def safe_workflow_storage_id(workflow_id: str) -> str:
    raw = str(workflow_id or "").strip()
    safe = re.sub(r"[^A-Za-z0-9._-]+", "_", raw).strip("._-")
    return (safe or f"workflow-{uuid4().hex}")[:120]


def workflow_storage_path(workflow_id: str) -> Path:
    return USER_WORKFLOWS_DIR / f"{safe_workflow_storage_id(workflow_id)}.json"


def workflow_summary(workflow: dict[str, Any]) -> dict[str, Any]:
    state = workflow.get("state") if isinstance(workflow.get("state"), dict) else {}
    nodes = state.get("nodes") if isinstance(state.get("nodes"), dict) else {}
    links = state.get("links") if isinstance(state.get("links"), list) else []
    return {
        "id": str(workflow.get("id") or ""),
        "name": str(workflow.get("name") or "Untitled workflow"),
        "savedAt": workflow.get("savedAt") or workflow.get("updatedAt") or "",
        "updatedAt": workflow.get("updatedAt") or "",
        "voice": workflow.get("voice") if isinstance(workflow.get("voice"), dict) else {},
        "node_count": len(nodes),
        "link_count": len(links),
        "voice_url": f"/agents/{quote_plus(str(workflow.get('id') or ''))}/voice",
    }


def load_saved_workflow(workflow_id: str) -> dict[str, Any] | None:
    path = workflow_storage_path(workflow_id)
    if not path.exists():
        return None
    try:
        workflow = read_json_file(path)
    except (OSError, json.JSONDecodeError):
        return None
    return workflow if isinstance(workflow, dict) else None


def persist_saved_workflow(request: WorkflowSaveRequest) -> dict[str, Any]:
    workflow_id = request.id.strip() or f"workflow-{uuid4().hex}"
    if not isinstance(request.state.get("nodes"), dict):
        raise HTTPException(status_code=400, detail="Workflow state must include nodes.")
    saved_at = request.savedAt or utc_now_iso()
    try:
        voice_payload = json.loads(json.dumps(request.voice if isinstance(request.voice, dict) else {}, ensure_ascii=False))
    except (TypeError, ValueError):
        voice_payload = {}
    if not isinstance(voice_payload, dict):
        voice_payload = {}
    voice_payload.setdefault("enabled", True)
    voice_payload.setdefault("mode", "push_to_talk")
    voice_payload.setdefault("stt_provider", "browser")
    voice_payload.setdefault("tts_provider", "browser")
    voice_payload.setdefault("voice", "default")
    voice_payload.setdefault("speed", 1.0)
    voice_payload.setdefault("barge_in", True)
    voice_payload.setdefault("auto_continue", False)
    payload = {
        "id": workflow_id,
        "name": request.name.strip() or "Untitled workflow",
        "savedAt": saved_at,
        "updatedAt": utc_now_iso(),
        "state": request.state,
        "voice": voice_payload,
        "interface": request.interface if isinstance(request.interface, dict) else {},
    }
    workflow_storage_path(workflow_id).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return payload


def save_knowledge_upload(upload: KnowledgeUploadRequest) -> Path:
    filename = safe_filename(upload.name)
    suffix = Path(filename).suffix.lower()
    if suffix and suffix not in KNOWLEDGE_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported knowledge file extension: {suffix}")
    if not suffix:
        filename = f"{filename}.txt"
    target = unique_path(USER_KNOWLEDGE_DIR / filename)
    if upload.text:
        target.write_text(upload.text, encoding="utf-8")
        set_config_value("knowledge_base_path", str(USER_KNOWLEDGE_DIR))
        return target
    if upload.data_url:
        _, encoded = split_data_url(upload.data_url)
        if not encoded:
            raise HTTPException(status_code=400, detail="Upload data_url is invalid.")
        target.write_bytes(base64.b64decode(encoded))
        set_config_value("knowledge_base_path", str(USER_KNOWLEDGE_DIR))
        return target
    raise HTTPException(status_code=400, detail="Upload must include text or data_url.")


def set_config_value(key: str, value: Any) -> None:
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    config_path = LOCAL_CONFIG if LOCAL_CONFIG.exists() else EXAMPLE_CONFIG
    raw: dict[str, Any] = {}
    if config_path.exists():
        raw = read_json_file(config_path)
    raw[key] = value
    LOCAL_CONFIG.write_text(json.dumps(raw, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def unique_path(path: Path) -> Path:
    if not path.exists():
        return path
    stem = path.stem
    suffix = path.suffix
    for index in range(2, 1000):
        candidate = path.with_name(f"{stem}-{index}{suffix}")
        if not candidate.exists():
            return candidate
    return path.with_name(f"{stem}-{uuid4().hex[:8]}{suffix}")


def discover_ollama_models() -> list[str]:
    try:
        result = subprocess.run(
            ["ollama", "list"],
            check=True,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=5,
        )
    except Exception:
        return []

    models: list[str] = []
    for line in result.stdout.splitlines()[1:]:
        parts = line.split()
        if parts:
            models.append(parts[0])
    return models


def runtime_step(module: str, status: str, input_data: Any, output_data: Any) -> dict[str, Any]:
    return {"module": module, "status": status, "input": input_data, "output": output_data}


def ensure_user_data_dirs() -> None:
    for path in [USER_DOCS_DIR, USER_KNOWLEDGE_DIR, USER_HISTORY_DIR, USER_HISTORY_RUNS_DIR, USER_UPLOADS_DIR, USER_GITHUB_DIR, USER_OUTPUTS_DIR, USER_WORKFLOWS_DIR]:
        path.mkdir(parents=True, exist_ok=True)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


app = FastAPI(title="UIAgent V6 Minimal", version="0.6.0")
USER_OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")
app.mount("/outputs", StaticFiles(directory=USER_OUTPUTS_DIR), name="outputs")


@app.get("/", response_class=HTMLResponse)
async def index() -> str:
    return (ROOT / "static" / "index.html").read_text(encoding="utf-8")


@app.get("/agents/{workflow_id}/voice", response_class=HTMLResponse)
async def voice_agent_page(workflow_id: str) -> str:
    return (ROOT / "static" / "voice-agent.html").read_text(encoding="utf-8")


@app.get("/voice-output/{workflow_id}/studio", response_class=HTMLResponse)
async def voice_output_studio_page(workflow_id: str) -> str:
    return (ROOT / "static" / "voice-output-studio.html").read_text(encoding="utf-8")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"ok": "true"}


@app.get("/api/docs/layout")
async def docs_layout() -> dict[str, Any]:
    ensure_user_data_dirs()
    return {
        "ok": True,
        "docs_root": str(USER_DOCS_DIR),
        "knowledge_path": str(USER_KNOWLEDGE_DIR),
        "history_path": str(USER_HISTORY_DIR),
        "uploads_path": str(USER_UPLOADS_DIR),
        "workflows_path": str(USER_WORKFLOWS_DIR),
        "history_records": count_history_records(),
        "knowledge_files": count_files(USER_KNOWLEDGE_DIR),
        "uploaded_files": count_files(USER_UPLOADS_DIR),
        "saved_workflows": count_files(USER_WORKFLOWS_DIR),
    }


@app.get("/api/workflows")
async def list_saved_workflows() -> dict[str, Any]:
    ensure_user_data_dirs()
    workflows = []
    for path in sorted(USER_WORKFLOWS_DIR.glob("*.json"), key=lambda item: item.stat().st_mtime, reverse=True):
        try:
            workflow = read_json_file(path)
        except Exception:
            continue
        workflows.append(workflow_summary(workflow))
    return {"ok": True, "workflows": workflows}


@app.get("/api/workflows/{workflow_id}")
async def get_saved_workflow(workflow_id: str) -> dict[str, Any]:
    ensure_user_data_dirs()
    workflow = load_saved_workflow(workflow_id)
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found.")
    return {"ok": True, "workflow": workflow}


@app.post("/api/workflows")
async def save_workflow(workflow: WorkflowSaveRequest) -> dict[str, Any]:
    ensure_user_data_dirs()
    saved = persist_saved_workflow(workflow)
    return {
        "ok": True,
        "workflow": workflow_summary(saved),
        "voice_url": f"/agents/{quote_plus(saved['id'])}/voice",
    }


@app.post("/api/voice-output/perform")
async def perform_voice_output(request: VoicePerformanceRequest) -> dict[str, Any]:
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text input is required.")
    config = load_config()
    provider = normalize_provider(request.provider or config.provider)
    model = (request.model or default_model_for_provider(config, provider)).strip()
    temperature = request.temperature if request.temperature is not None else min(max(config.temperature, 0.35), 1.15)
    profile = {
        "persona": request.persona.strip() or "温柔、清晰、可信赖的中文旁白",
        "style": request.style.strip() or "storytelling",
        "emotion": request.emotion.strip() or "warm",
        "language": request.language.strip() or "zh-CN",
    }
    if not request.use_ai:
        return {
            "ok": True,
            "ai_used": False,
            "provider": "none",
            "model": "plain-text",
            "input_text": text,
            "performance_text": text,
            "voice_profile": profile,
            "trace": [runtime_step("Voice Output Studio", "completed", {"use_ai": False}, "Returned original text.")],
        }

    prompt = build_voice_performance_prompt(text, profile)
    llm_request = RunRequest(
        text=prompt,
        provider=provider,
        model=model,
        runtime_id="voice-output-studio",
        workflow_id=request.workflow_id,
        workflow_name=request.workflow_name or "Voice Output Workflow",
        connected_modules=["voice-output-studio", "voice-performance-agent"],
        temperature=temperature,
    )
    if provider == "google":
        output_text, _, raw_payload = await call_google(config, llm_request, "", "", "", model, temperature)
    else:
        output_text, _, raw_payload = await call_openai_compatible(config, llm_request, "", "", "", model, temperature)
    performance_text = clean_voice_performance_output(output_text) or text
    return {
        "ok": True,
        "ai_used": True,
        "provider": provider,
        "model": model,
        "input_text": text,
        "performance_text": performance_text,
        "voice_profile": profile,
        "trace": [
            runtime_step("Voice Output Studio", "configured", {"provider": provider, "model": model, **profile}, provider_status(config, provider)),
            runtime_step("Voice Performance Agent", "completed", {"characters": len(text)}, {"characters": len(performance_text)}),
        ],
        "request": payload_without_secret(raw_payload),
    }


@app.get("/api/history")
async def recent_history(limit: int = 30, workflow_id: str | None = None) -> dict[str, Any]:
    ensure_user_data_dirs()
    limit = max(1, min(limit, 100))
    return {"ok": True, "workflow_id": normalize_workflow_id(workflow_id), "records": load_recent_history_records(limit, workflow_id)}


@app.get("/api/history/{record_id}/detail")
async def history_record_detail(record_id: str, workflow_id: str | None = None) -> dict[str, Any]:
    ensure_user_data_dirs()
    safe_id = safe_history_record_id(record_id)
    target_workflow = normalize_workflow_id(workflow_id) if workflow_id else None
    record = find_history_record(safe_id, workflow_id=target_workflow)
    if not record:
        raise HTTPException(status_code=404, detail="History record not found for this workflow.")
    detail_path = history_detail_path(record)
    detail: dict[str, Any] = {**record}
    if detail_path.exists():
        try:
            detail = json.loads(detail_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            raise HTTPException(status_code=500, detail=f"History detail file is invalid: {exc}") from exc
    detail_workflow = normalize_workflow_id(detail.get("workflow_id"))
    if target_workflow and detail_workflow != target_workflow:
        raise HTTPException(status_code=404, detail="History record not found for this workflow.")
    return {"ok": True, "workflow_id": detail_workflow, "record": record, "detail": detail}


@app.delete("/api/history/{record_id}")
async def delete_history_record(record_id: str, workflow_id: str | None = None) -> dict[str, Any]:
    ensure_user_data_dirs()
    deleted = delete_history_records([record_id], workflow_id=workflow_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="History record not found for this workflow.")
    return {"ok": True, "deleted": deleted, "workflow_id": normalize_workflow_id(workflow_id)}


@app.post("/api/history/delete")
async def delete_history_records_api(request: HistoryDeleteRequest) -> dict[str, Any]:
    ensure_user_data_dirs()
    if not request.record_ids:
        raise HTTPException(status_code=400, detail="No history record ids provided.")
    deleted = delete_history_records(request.record_ids, workflow_id=request.workflow_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="History record not found for this workflow.")
    return {"ok": True, "deleted": deleted, "workflow_id": normalize_workflow_id(request.workflow_id)}


@app.post("/api/docs/knowledge/upload")
async def upload_knowledge_file(upload: KnowledgeUploadRequest) -> dict[str, Any]:
    ensure_user_data_dirs()
    saved_path = save_knowledge_upload(upload)
    return {
        "ok": True,
        "name": saved_path.name,
        "path": str(saved_path),
        "knowledge_base_path": str(USER_KNOWLEDGE_DIR),
        "bytes": saved_path.stat().st_size,
    }


@app.get("/api/config")
async def public_config() -> dict[str, Any]:
    config = load_config()
    return public_config_payload(config)


def public_config_payload(config: LlmConfig) -> dict[str, Any]:
    return {
        "provider": config.provider,
        "local_interface": config.local_interface,
        "api_url": config.api_url,
        "api_url_configured": bool(config.api_url),
        "token_configured": bool(config.bearer_token),
        "local_auth_required": local_auth_required(config),
        "google_configured": bool(config.google_api_key),
        "default_model": config.default_model,
        "model_options": config.model_options,
        "google_default_model": config.google_default_model,
        "google_model_options": config.google_model_options,
        "web_search_provider": normalize_web_search_provider(config.web_search_provider),
        "web_search_google_configured": bool(config.web_search_google_api_key and config.web_search_google_cx),
        "web_search_google_cx_configured": bool(config.web_search_google_cx),
        "web_search_bing_configured": bool(config.web_search_bing_api_key),
        "temperature": config.temperature,
        "timeout_seconds": config.timeout_seconds,
        "knowledge_base_path": config.knowledge_base_path,
        "docs_root": str(USER_DOCS_DIR),
        "default_knowledge_path": str(USER_KNOWLEDGE_DIR),
        "history_path": str(USER_HISTORY_DIR),
        "uploads_path": str(USER_UPLOADS_DIR),
        "outputs_path": str(USER_OUTPUTS_DIR),
        "workflows_path": str(USER_WORKFLOWS_DIR),
        "knowledge_base_configured": knowledge_base_ready(config),
        "knowledge_max_files": config.knowledge_max_files,
        "slack_configured": slack_ready(config),
        "slack_webhook_configured": bool(config.slack_webhook_url),
        "slack_token_configured": bool(config.slack_bot_token),
        "slack_channel": config.slack_channel,
        "slack_missing_fields": slack_missing_fields(config),
        "mysql_configured": mysql_ready(config),
        "mysql_host": config.mysql_host,
        "mysql_port": config.mysql_port,
        "mysql_database": config.mysql_database,
        "mysql_user": config.mysql_user,
        "mysql_password_configured": bool(config.mysql_password),
        "mysql_missing_fields": mysql_missing_fields(config),
        "tts_provider": normalize_tts_provider(config.tts_provider),
        "tts_api_url": config.tts_api_url,
        "tts_default_voice": config.tts_default_voice,
        "tts_output_format": normalize_tts_output_format(config.tts_output_format),
        "tts_timeout_seconds": config.tts_timeout_seconds,
        "tts_configured": tts_ready(config),
    }


def local_auth_required(config: LlmConfig) -> bool:
    return config.local_interface not in {"ollama"}


def knowledge_base_ready(config: LlmConfig) -> bool:
    path = knowledge_base_path(config)
    return bool(path and path.exists() and path.is_dir())


def knowledge_base_path(config: LlmConfig) -> Path:
    raw_path = config.knowledge_base_path.strip() if config.knowledge_base_path else ""
    return Path(raw_path).expanduser() if raw_path else USER_KNOWLEDGE_DIR


def slack_ready(config: LlmConfig) -> bool:
    return bool(config.slack_webhook_url or (config.slack_bot_token and config.slack_channel))


def slack_test_config(config: LlmConfig, request: SlackTestRequest) -> LlmConfig:
    raw = config.model_dump()
    if request.slack_webhook_url and request.slack_webhook_url.strip():
        raw["slack_webhook_url"] = request.slack_webhook_url.strip()
    if request.slack_bot_token and request.slack_bot_token.strip():
        raw["slack_bot_token"] = request.slack_bot_token.strip()
    if request.channel and request.channel.strip():
        raw["slack_channel"] = request.channel.strip()
    return LlmConfig(**raw)


def slack_missing_fields(config: LlmConfig) -> list[str]:
    if config.slack_webhook_url:
        return []
    missing: list[str] = []
    if not config.slack_bot_token:
        missing.append("webhook_url_or_bot_token")
    if config.slack_bot_token and not config.slack_channel:
        missing.append("channel")
    if not config.slack_bot_token and not config.slack_channel:
        missing.append("channel_for_bot_token")
    return missing


def slack_delivery_method(config: LlmConfig, channel: str | None = None) -> str:
    if config.slack_bot_token and (channel or config.slack_channel):
        return "bot_token"
    if config.slack_webhook_url:
        return "incoming_webhook"
    return "not_configured"


def slack_output_status(config: LlmConfig, request: RunRequest) -> dict[str, Any]:
    return {
        "configured": slack_ready(config),
        "method": slack_delivery_method(config, request.slack_channel),
        "channel": request.slack_channel or config.slack_channel or "",
        "webhook_configured": bool(config.slack_webhook_url),
        "bot_token_configured": bool(config.slack_bot_token),
        "missing_fields": slack_missing_fields(config),
    }


def mysql_ready(config: LlmConfig) -> bool:
    return bool(config.mysql_host and config.mysql_database and config.mysql_user)


def clean_mysql_config_value(value: str) -> str:
    return value.strip().strip("`'\"").strip()


def mysql_missing_fields(config: LlmConfig) -> list[str]:
    fields: list[str] = []
    if not config.mysql_host:
        fields.append("host")
    if not config.mysql_port:
        fields.append("port")
    if not config.mysql_database:
        fields.append("database")
    if not config.mysql_user:
        fields.append("user")
    if not config.mysql_password:
        fields.append("password")
    return fields


def normalize_web_search_provider(value: str | None) -> str:
    provider = (value or "").strip().lower().replace("_", "-")
    aliases = {
        "ddg": "duckduckgo",
        "duckduckgo-html": "duckduckgo",
        "duckduckgo_html": "duckduckgo",
        "google-custom-search": "google",
        "google-cse": "google",
        "bing-web-search": "bing",
        "local": "duckduckgo",
    }
    provider = aliases.get(provider, provider)
    return provider if provider in {"auto", "duckduckgo", "google", "bing"} else "duckduckgo"


def normalize_tts_provider(provider: str | None) -> str:
    value = (provider or "cosyvoice").strip().lower().replace("_", "-")
    aliases = {
        "cosy": "cosyvoice",
        "cosy-voice": "cosyvoice",
        "local": "cosyvoice",
        "browser-tts": "browser",
    }
    value = aliases.get(value, value)
    return value if value in {"cosyvoice", "browser"} else "cosyvoice"


def normalize_tts_output_format(value: str | None) -> str:
    normalized = (value or "wav").strip().lower().lstrip(".")
    return normalized if normalized in {"wav", "mp3"} else "wav"


def tts_ready(config: LlmConfig) -> bool:
    provider = normalize_tts_provider(config.tts_provider)
    return provider == "browser" or bool(config.tts_api_url.strip())


@app.post("/api/config/google")
@app.post("/api/settings/google")
@app.post("/api/settings/llm")
async def save_llm_settings(update: LlmSettingsUpdate) -> dict[str, Any]:
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    raw: dict[str, Any] = {}
    config_path = LOCAL_CONFIG if LOCAL_CONFIG.exists() else EXAMPLE_CONFIG
    if config_path.exists():
        raw = read_json_file(config_path)

    if update.provider is not None:
        raw["provider"] = update.provider.strip() or "openai_compatible"
    if update.local_interface is not None:
        raw["local_interface"] = update.local_interface.strip() or "openai_compatible"
    if update.api_url is not None:
        raw["api_url"] = update.api_url.strip()
    if update.bearer_token is not None and update.bearer_token.strip():
        raw["bearer_token"] = update.bearer_token.strip()
    if update.model_options is not None:
        options = unique_models([*(model or "" for model in update.model_options)])
        desired_default = (update.default_model or raw.get("default_model") or "").strip()
        if not options:
            options = unique_models([desired_default or "qwen3.6:8b"])
        if desired_default not in options:
            desired_default = options[0]
        raw["default_model"] = desired_default
        raw["model_options"] = options
    elif update.default_model:
        raw["default_model"] = update.default_model.strip()
        options = raw.get("model_options") or [raw["default_model"]]
        raw["model_options"] = unique_models([raw["default_model"], *options])
    if update.google_api_key is not None:
        raw["google_api_key"] = update.google_api_key.strip()
    if update.google_default_model:
        raw["google_default_model"] = update.google_default_model.strip()
        options = raw.get("google_model_options") or ["gemini-2.0-flash", "gemini-1.5-flash", "gemma-4-31b-it"]
        if raw["google_default_model"] not in options:
            options.insert(0, raw["google_default_model"])
        raw["google_model_options"] = options
    if update.web_search_provider is not None:
        raw["web_search_provider"] = normalize_web_search_provider(update.web_search_provider)
    if update.web_search_google_api_key is not None and update.web_search_google_api_key.strip():
        raw["web_search_google_api_key"] = update.web_search_google_api_key.strip()
    if update.web_search_google_cx is not None:
        raw["web_search_google_cx"] = update.web_search_google_cx.strip()
    if update.web_search_bing_api_key is not None and update.web_search_bing_api_key.strip():
        raw["web_search_bing_api_key"] = update.web_search_bing_api_key.strip()
    if update.knowledge_base_path is not None:
        raw["knowledge_base_path"] = update.knowledge_base_path.strip()
    if update.knowledge_max_files is not None:
        raw["knowledge_max_files"] = update.knowledge_max_files
    if update.slack_webhook_url is not None and update.slack_webhook_url.strip():
        raw["slack_webhook_url"] = update.slack_webhook_url.strip()
    if update.slack_bot_token is not None and update.slack_bot_token.strip():
        raw["slack_bot_token"] = update.slack_bot_token.strip()
    if update.slack_channel is not None:
        raw["slack_channel"] = update.slack_channel.strip()
    if update.mysql_host is not None:
        if update.mysql_host.strip() or "mysql_host" not in raw:
            raw["mysql_host"] = clean_mysql_config_value(update.mysql_host)
    if update.mysql_port is not None:
        raw["mysql_port"] = update.mysql_port
    if update.mysql_database is not None:
        if update.mysql_database.strip() or "mysql_database" not in raw:
            raw["mysql_database"] = clean_mysql_config_value(update.mysql_database)
    if update.mysql_user is not None:
        if update.mysql_user.strip() or "mysql_user" not in raw:
            raw["mysql_user"] = clean_mysql_config_value(update.mysql_user)
    if update.mysql_password is not None and update.mysql_password.strip():
        raw["mysql_password"] = update.mysql_password.strip()
    if update.tts_provider is not None:
        raw["tts_provider"] = normalize_tts_provider(update.tts_provider)
    if update.tts_api_url is not None:
        raw["tts_api_url"] = update.tts_api_url.strip()
    if update.tts_default_voice is not None:
        raw["tts_default_voice"] = update.tts_default_voice.strip() or "default"
    if update.tts_output_format is not None:
        raw["tts_output_format"] = normalize_tts_output_format(update.tts_output_format)
    if update.tts_timeout_seconds is not None:
        raw["tts_timeout_seconds"] = update.tts_timeout_seconds
    if update.temperature is not None:
        raw["temperature"] = update.temperature
    if update.timeout_seconds is not None:
        raw["timeout_seconds"] = update.timeout_seconds

    LOCAL_CONFIG.write_text(json.dumps(raw, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    config = load_config()
    return {"ok": True, **public_config_payload(config)}


@app.get("/api/settings/mysql/test")
async def test_mysql_settings() -> dict[str, Any]:
    config = load_config()
    missing = mysql_missing_fields(config)
    if missing:
        return {"ok": False, "configured": False, "missing_fields": missing, "port": config.mysql_port}
    try:
        tables = mysql_show_tables(config)
    except Exception as exc:
        return {
            "ok": False,
            "configured": True,
            "host": config.mysql_host,
            "port": config.mysql_port,
            "database": config.mysql_database,
            "user": config.mysql_user,
            "error": str(exc),
        }
    return {
        "ok": True,
        "configured": True,
        "host": config.mysql_host,
        "port": config.mysql_port,
        "database": config.mysql_database,
        "user": config.mysql_user,
        "table_count": len(tables),
        "tables": tables[:50],
    }


@app.post("/api/settings/slack/test")
async def test_slack_settings(request: SlackTestRequest) -> dict[str, Any]:
    config = slack_test_config(load_config(), request)
    if not slack_ready(config):
        return {
            "ok": False,
            "configured": False,
            "missing_fields": slack_missing_fields(config),
            "webhook_configured": bool(config.slack_webhook_url),
            "bot_token_configured": bool(config.slack_bot_token),
            "channel": request.channel or config.slack_channel,
            "error": "Slack webhook or bot token/channel is not configured.",
        }
    status = await send_slack_message(config, request.text, request.channel)
    return {
        "configured": True,
        "webhook_configured": bool(config.slack_webhook_url),
        "bot_token_configured": bool(config.slack_bot_token),
        **status,
    }


@app.post("/api/run/cancel")
async def cancel_run(request: RunCancelRequest) -> dict[str, Any]:
    mark_run_cancelled(request.client_run_id)
    return {"ok": True, "client_run_id": request.client_run_id}


@app.post("/api/run")
async def run_agent(request: RunRequest, http_request: Request) -> dict[str, Any]:
    await raise_if_run_cancelled(request, http_request)
    config = load_config()
    provider = normalize_provider(request.provider or config.provider)
    model = (request.model or default_model_for_provider(config, provider)).strip()
    temperature = request.temperature if request.temperature is not None else config.temperature
    file_text, file_status = extract_file_text(request.file)
    persisted_file = persist_runtime_upload(request.file)
    knowledge_text, knowledge_status = retrieve_knowledge_context(config, request.text) if request.use_knowledge_base else ("", {"enabled": False})
    skill_plan = auto_detect_skill_plan(request) if request.use_auto_skill else {"enabled": False}
    history_text, history_status = retrieve_history_context(request) if request.use_history_skill and request.history_use_context else ("", {"enabled": request.use_history_skill, "used": False})
    skill_context = build_skill_context(config, request, skill_plan, history_text, history_status)

    trace: list[dict[str, Any]] = [
        runtime_step(
            "Workflow Dispatch",
            "ready",
            {"runtime_id": request.runtime_id, "connected_modules": request.connected_modules},
            {"rule": "Only modules connected to the selected Agent Runtime participate."},
        ),
        runtime_step("Chat Input", "received" if request.text.strip() else "empty", None, {"characters": len(request.text), "preview": request.text[:120]}),
        runtime_step("Voice Input", "received" if request.audio else "empty", None, audio_input_summary(request.audio)),
        runtime_step("Image Input", "received" if request.image_data_url else "empty", None, image_input_summary(request)),
        runtime_step("File Input", "received" if request.file else "empty", None, {**file_input_summary(request.file, file_status), "saved_path": persisted_file}),
        runtime_step("Knowledge Base", "ready" if knowledge_text else ("empty" if request.use_knowledge_base else "skipped"), {"path": config.knowledge_base_path}, knowledge_status),
        runtime_step("History Skill", "ready" if request.use_history_skill else "skipped", {"connected": request.use_history_skill}, history_status),
        runtime_step("Auto Skill Detect", "ready" if request.use_auto_skill else "skipped", {"connected": request.use_auto_skill}, skill_plan),
        runtime_step("MySQL Skill", "ready" if request.use_mysql_skill else "skipped", {"connected": request.use_mysql_skill}, mysql_skill_status(config, request, skill_plan)),
        runtime_step("Web Search Skill", "ready" if request.use_web_search_skill else "skipped", {"connected": request.use_web_search_skill}, web_search_skill_status(config, request, skill_plan)),
        runtime_step("GitHub Code Skill", "ready" if request.use_github_skill else "skipped", {"connected": request.use_github_skill}, github_skill_status(request, skill_plan)),
        runtime_step("RSS Skill", "ready" if request.use_rss_skill else "skipped", {"connected": request.use_rss_skill}, rss_skill_status(request, skill_plan)),
        runtime_step("Video Subtitle Skill", "ready" if request.use_video_skill else "skipped", {"connected": request.use_video_skill}, video_skill_status(request, skill_plan)),
        runtime_step("Web Scraper Skill", "ready" if request.use_web_scraper_skill else "skipped", {"connected": request.use_web_scraper_skill}, web_scraper_skill_status(request, skill_plan)),
        runtime_step("Playwright Browser Skill", "ready" if request.use_playwright_skill else "skipped", {"connected": request.use_playwright_skill}, playwright_skill_status(request, skill_plan)),
        runtime_step("Demo Readiness Skill", "ready" if request.use_demo_readiness_skill else "skipped", {"connected": request.use_demo_readiness_skill}, demo_readiness_skill_status(config, request, skill_plan)),
        runtime_step("Document Write Skill", "ready" if request.use_document_write_skill else "skipped", {"connected": request.use_document_write_skill}, document_write_skill_status(request, skill_plan)),
        runtime_step("File Export Skill", "ready" if request.use_file_export_skill else "skipped", {"connected": request.use_file_export_skill}, file_export_skill_status(request, skill_plan)),
        runtime_step("Chart Skill", "ready" if request.use_chart_skill or request_wants_chart_output(request) else "skipped", {"connected": request.use_chart_skill, "auto_from_output": request_wants_chart_output(request)}, chart_skill_status(request, skill_plan)),
        runtime_step("Slack Output", "ready" if request.send_to_slack and slack_ready(config) else ("blocked" if request.send_to_slack else "skipped"), {"connected": request.send_to_slack}, slack_output_status(config, request)),
        runtime_step("LLM Input", "configured", {"provider": provider, "model": model, "temperature": temperature}, provider_status(config, provider)),
    ]

    await raise_if_run_cancelled(request, http_request)
    demo_direct = demo_readiness_direct_response(config, request)
    if demo_direct is not None:
        output_text, demo_status = demo_direct
        trace.append(runtime_step("Demo Readiness Execute", "completed", {"checks": demo_status.get("check_count")}, demo_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "demo-readiness"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        output_files = append_file_export_trace(request, trace, output_text)
        return await finalize_runtime_response(config, request, trace, output_text, [], output_files, "demo-readiness", "local-readiness-check", history_status)

    document_direct = document_write_direct_response(request, skill_plan)
    if document_direct is not None:
        output_text, document_status = document_direct
        trace.append(runtime_step("Document Write Execute", "completed" if document_status.get("ok") else "blocked", {"action": document_status.get("action"), "path": document_status.get("path")}, document_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "document-write"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        output_files = append_file_export_trace(request, trace, output_text)
        return await finalize_runtime_response(config, request, trace, output_text, [], output_files, "document-write", "local-file-writer", history_status)

    file_export_direct = file_export_direct_response(request, skill_plan)
    if file_export_direct is not None:
        output_text, export_status, output_files = file_export_direct
        trace.append(runtime_step("File Export Execute", "completed" if export_status.get("ok") else "blocked", {"format": export_status.get("format"), "path": export_status.get("path")}, export_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "file-export"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        trace.append(runtime_step("Save File Output", "ready" if output_files else "blocked", {"connected": any("file-output" in str(module) for module in request.connected_modules)}, {"files": output_files, "file_count": len(output_files)}))
        return await finalize_runtime_response(config, request, trace, output_text, [], output_files, "file-export", "local-file-exporter", history_status)

    chart_direct = chart_direct_response(request, skill_plan)
    if chart_direct is not None:
        output_text, chart_status, chart_files = chart_direct
        output_images = chart_image_urls(chart_files)
        trace.append(runtime_step("Chart Execute", "completed" if chart_status.get("ok") else "blocked", {"chart_type": chart_status.get("chart_type"), "path": chart_status.get("path")}, chart_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "chart-skill"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        trace.append(runtime_step("Image Output", "ready" if output_images else "blocked", {"images": output_images}, {"image_count": len(output_images)}))
        trace.append(runtime_step("Chart Output File", "ready" if chart_files else "blocked", {"connected": any("file-output" in str(module) for module in request.connected_modules)}, {"files": chart_files, "file_count": len(chart_files)}))
        export_files = append_file_export_trace(request, trace, output_text)
        output_files = chart_files + export_files
        return await finalize_runtime_response(config, request, trace, output_text, output_images, output_files, "chart-skill", "python-matplotlib", history_status)

    mysql_direct = mysql_direct_response(config, request)
    if mysql_direct is not None:
        output_text, mysql_status = mysql_direct
        trace.append(runtime_step("MySQL Skill Execute", "completed" if mysql_status.get("ok") else "blocked", {"action": mysql_status.get("action")}, mysql_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "mysql-skill"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        chart_files: list[dict[str, Any]] = []
        output_images: list[str] = []
        if mysql_status.get("ok") and request_wants_chart_output(request):
            chart_request = chart_request_from_runtime_output(request, output_text, mysql_status)
            chart_status = execute_chart_skill(chart_request)
            chart_files = chart_status.get("files", []) if chart_status.get("ok") else []
            output_images = chart_image_urls(chart_files)
            trace.append(runtime_step("Chart Execute", "completed" if chart_status.get("ok") else "blocked", {"chart_type": chart_status.get("chart_type"), "path": chart_status.get("path"), "source": "mysql-output"}, chart_status))
            trace.append(runtime_step("Image Output", "ready" if output_images else "blocked", {"images": output_images}, {"image_count": len(output_images)}))
            trace.append(runtime_step("Chart Output File", "ready" if chart_files else "blocked", {"connected": any("file-output" in str(module) for module in request.connected_modules)}, {"files": chart_files, "file_count": len(chart_files)}))
        output_files = chart_files + append_file_export_trace(request, trace, output_text)
        return await finalize_runtime_response(config, request, trace, output_text, output_images, output_files, "mysql-skill", "mysql-skill", history_status)

    await raise_if_run_cancelled(request, http_request)
    github_direct = await github_direct_response(request, skill_plan)
    if github_direct is not None:
        output_text, github_status = github_direct
        trace.append(runtime_step("GitHub Code Execute", "completed" if github_status.get("ok") else "blocked", {"action": github_status.get("action")}, github_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "github-code"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        output_files = append_file_export_trace(request, trace, output_text)
        return await finalize_runtime_response(config, request, trace, output_text, [], output_files, "github-code", "github-api", history_status)

    await raise_if_run_cancelled(request, http_request)
    rss_direct = await rss_direct_response(request, skill_plan)
    if rss_direct is not None:
        output_text, rss_status = rss_direct
        trace.append(runtime_step("RSS Execute", "completed" if rss_status.get("ok") else "blocked", {"url": rss_status.get("url")}, rss_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "rss"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        output_files = append_file_export_trace(request, trace, output_text)
        return await finalize_runtime_response(config, request, trace, output_text, [], output_files, "rss", "rss-feed", history_status)

    await raise_if_run_cancelled(request, http_request)
    video_direct = await video_direct_response(request, skill_plan)
    if video_direct is not None:
        output_text, video_status = video_direct
        trace.append(runtime_step("Video Subtitle Execute", "completed" if video_status.get("ok") else "blocked", {"url": video_status.get("url")}, video_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "video-subtitle"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        output_files = append_file_export_trace(request, trace, output_text)
        return await finalize_runtime_response(config, request, trace, output_text, [], output_files, "video-subtitle", "yt-dlp", history_status)

    await raise_if_run_cancelled(request, http_request)
    web_scraper_direct = await web_scraper_direct_response(request, skill_plan)
    if web_scraper_direct is not None:
        output_text, scraper_status = web_scraper_direct
        trace.append(runtime_step("Web Scraper Execute", "completed" if scraper_status.get("ok") else "blocked", {"urls": scraper_status.get("urls")}, scraper_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "web-scraper"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        output_files = append_file_export_trace(request, trace, output_text)
        return await finalize_runtime_response(config, request, trace, output_text, [], output_files, "web-scraper", "local-http-extractor", history_status)

    await raise_if_run_cancelled(request, http_request)
    web_search_direct = await web_search_direct_response(config, request, skill_plan)
    if web_search_direct is not None:
        output_text, web_status = web_search_direct
        trace.append(runtime_step("Web Search Execute", "completed" if web_status.get("ok") else "blocked", {"query": web_status.get("query")}, web_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "web-search"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        output_files = append_file_export_trace(request, trace, output_text)
        return await finalize_runtime_response(config, request, trace, output_text, [], output_files, "web-search", web_status.get("provider") or "web-search", history_status)

    await raise_if_run_cancelled(request, http_request)
    playwright_direct = await playwright_direct_response(request, skill_plan)
    if playwright_direct is not None:
        output_text, browser_status, browser_files = playwright_direct
        trace.append(runtime_step("Playwright Browser Execute", "completed" if browser_status.get("ok") else "blocked", {"url": browser_status.get("url"), "action": browser_status.get("action")}, browser_status))
        trace.append(runtime_step("Agent Runtime", "completed", {"provider": "playwright-browser"}, output_text))
        trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
        output_files = browser_files + append_file_export_trace(request, trace, output_text)
        return await finalize_runtime_response(config, request, trace, output_text, [], output_files, "playwright-browser", "playwright-chromium", history_status)

    try:
        await raise_if_run_cancelled(request, http_request)
        if provider == "google":
            output_text, output_images, raw_payload = await call_google(config, request, file_text, knowledge_text, skill_context, model, temperature)
        else:
            output_text, output_images, raw_payload = await call_openai_compatible(config, request, file_text, knowledge_text, skill_context, model, temperature)
        await raise_if_run_cancelled(request, http_request)
    except HTTPException as exc:
        trace.append(runtime_step("Agent Runtime", "failed", {"provider": provider, "model": model}, exc.detail))
        raise
    except Exception as exc:
        trace.append(runtime_step("Agent Runtime", "failed", {"provider": provider, "model": model}, str(exc)))
        raise HTTPException(status_code=502, detail=f"LLM request failed: {exc}") from exc

    trace.append(runtime_step("Agent Runtime", "completed", payload_without_secret(raw_payload), output_text))
    trace.append(runtime_step("Text Output", "ready", {"text": output_text}, {"characters": len(output_text)}))
    trace.append(runtime_step("Image Output", "ready", {"images": output_images}, {"image_count": len(output_images)}))
    output_files = append_file_export_trace(request, trace, output_text)
    return await finalize_runtime_response(config, request, trace, output_text, output_images, output_files, provider, model, history_status)


async def finalize_runtime_response(
    config: LlmConfig,
    request: RunRequest,
    trace: list[dict[str, Any]],
    output_text: str,
    output_images: list[str],
    output_files: list[dict[str, Any]],
    provider: str,
    model: str,
    history_status: dict[str, Any],
) -> dict[str, Any]:
    if request.use_file_export_skill and output_files:
        output_text = file_export_visible_output(output_files)
        update_text_output_trace(trace, output_text)

    if run_cancel_requested(request.client_run_id):
        raise HTTPException(status_code=499, detail="Run cancelled by client.")
    if request.send_to_slack:
        slack_status = await send_slack_message(config, output_text, request.slack_channel)
        trace.append(runtime_step(
            "Slack Output",
            "sent" if slack_status.get("ok") else "failed",
            {
                "channel": request.slack_channel or config.slack_channel or "",
                "method": slack_status.get("method") or slack_delivery_method(config, request.slack_channel),
            },
            slack_status,
        ))

    runtime = {"agent": "UIAgentV6MinimalRuntime", "runtime_id": request.runtime_id, "provider": provider, "model": model, "steps": trace}
    if request.use_history_skill and request.history_record_run:
        history_record = record_runtime_history(request, runtime, output_text, "completed", history_status)
        trace.append(runtime_step("History Skill Record", "saved", {"path": history_record["artifacts"]["detail_path"]}, {"id": history_record["id"], "history_path": str(USER_HISTORY_DIR)}))

    return {
        "ok": True,
        "output": output_text,
        "output_images": output_images,
        "output_files": output_files,
        "runtime": runtime,
    }


def file_export_visible_output(output_files: list[dict[str, Any]]) -> str:
    lines = ["File Export Skill completed.", "", "Saved files:"]
    for file_info in output_files:
        name = file_info.get("name") or "output file"
        file_format = (file_info.get("format") or "").upper()
        url = file_info.get("url") or ""
        bytes_count = file_info.get("bytes")
        detail = f"- {name}"
        if file_format:
            detail += f" ({file_format})"
        if url:
            detail += f": {url}"
        if bytes_count is not None:
            detail += f" - {bytes_count} bytes"
        lines.append(detail)
    lines.append("")
    lines.append("Use the Save File Output card links to download the generated files.")
    return "\n".join(lines).strip()


def update_text_output_trace(trace: list[dict[str, Any]], output_text: str) -> None:
    for step in reversed(trace):
        if step.get("module") == "Text Output":
            step["input"] = {"text": output_text}
            step["output"] = {"characters": len(output_text)}
            return


def normalize_provider(provider: str) -> str:
    value = provider.strip().lower().replace("-", "_")
    if value in {"google", "gemini", "google_gemini"}:
        return "google"
    return "openai_compatible"


def default_model_for_provider(config: LlmConfig, provider: str) -> str:
    return config.google_default_model if provider == "google" else config.default_model


def provider_status(config: LlmConfig, provider: str) -> dict[str, bool]:
    if provider == "google":
        return {"google_api_key_configured": bool(config.google_api_key)}
    return {
        "api_url_configured": bool(config.api_url),
        "token_configured": bool(config.bearer_token),
        "token_required": local_auth_required(config),
    }


def tts_provider_base_url(config: LlmConfig, api_url: str | None = None) -> str:
    raw = (api_url or config.tts_api_url or "http://127.0.0.1:9880").strip()
    return raw.rstrip("/")


@app.get("/api/voice/tts/health")
async def tts_provider_health(provider: str | None = None, api_url: str | None = None) -> dict[str, Any]:
    config = load_config()
    selected_provider = normalize_tts_provider(provider or config.tts_provider)
    if selected_provider == "browser":
        return {"ok": True, "provider": "browser", "configured": True, "mode": "client-side"}
    base_url = tts_provider_base_url(config, api_url)
    try:
        async with httpx.AsyncClient(timeout=min(config.tts_timeout_seconds, 30)) as client:
            response = await client.get(f"{base_url}/health")
        data = response.json() if response.headers.get("content-type", "").lower().startswith("application/json") else {"raw": response.text[:500]}
        return {
            "ok": response.status_code < 400 and bool(data.get("ok", True)),
            "provider": selected_provider,
            "configured": True,
            "api_url": base_url,
            **data,
        }
    except Exception as exc:
        return {
            "ok": False,
            "provider": selected_provider,
            "configured": False,
            "api_url": base_url,
            "error": str(exc),
        }


@app.get("/api/voice/tts/config")
async def get_tts_provider_config(provider: str | None = None, api_url: str | None = None) -> dict[str, Any]:
    config = load_config()
    selected_provider = normalize_tts_provider(provider or config.tts_provider)
    if selected_provider == "browser":
        return {
            "ok": True,
            "provider": "browser",
            "configured": True,
            "config": {
                "voice": config.tts_default_voice or "default",
                "mode": "client",
                "language": "zh-CN",
                "emotion": "neutral",
                "style": "browser",
                "speed": 1,
                "pitch": 1,
                "volume": 1,
                "output_format": "wav",
            },
            "options": {},
            "voices": [],
        }
    base_url = tts_provider_base_url(config, api_url)
    try:
        async with httpx.AsyncClient(timeout=min(config.tts_timeout_seconds, 30)) as client:
            response = await client.get(f"{base_url}/api/tts/config")
        data = response.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"TTS provider config request failed: {exc}") from exc
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=data.get("detail") or data.get("error") or "TTS provider config returned an error.")
    return {
        "ok": bool(data.get("ok", True)),
        "provider": selected_provider,
        "api_url": base_url,
        **data,
    }


@app.put("/api/voice/tts/config")
@app.post("/api/voice/tts/config")
async def update_tts_provider_config(request: VoiceTtsProviderConfigRequest) -> dict[str, Any]:
    config = load_config()
    selected_provider = normalize_tts_provider(request.provider or config.tts_provider)
    if selected_provider == "browser":
        raise HTTPException(status_code=400, detail="Browser TTS has no provider-side configuration. Select CosyVoice Local API.")
    base_url = tts_provider_base_url(config, request.api_url)
    try:
        async with httpx.AsyncClient(timeout=min(config.tts_timeout_seconds, 30)) as client:
            response = await client.put(f"{base_url}/api/tts/config", json=request.config)
        data = response.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"TTS provider config update failed: {exc}") from exc
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=data.get("detail") or data.get("error") or "TTS provider config update returned an error.")
    return {
        "ok": bool(data.get("ok", True)),
        "provider": selected_provider,
        "api_url": base_url,
        **data,
    }


@app.post("/api/voice/tts/synthesize")
@app.post("/api/voice-output/synthesize")
async def synthesize_voice(request: VoiceSynthesisRequest) -> dict[str, Any]:
    config = load_config()
    provider = normalize_tts_provider(request.provider or config.tts_provider)
    if provider == "browser":
        return {
            "ok": False,
            "provider": "browser",
            "error": "Browser TTS is client-side only. Select CosyVoice Local API for generated audio files.",
        }
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is required for TTS synthesis.")
    base_url = tts_provider_base_url(config, request.api_url)
    payload = {
        "text": text,
        "workflow_id": request.workflow_id or "",
        "voice": request.voice or config.tts_default_voice or "default",
        "mode": request.mode or "instruct",
        "language": request.language or "zh-CN",
        "emotion": request.emotion or "warm",
        "style": request.style or "storytelling",
        "speed": request.speed,
        "pitch": request.pitch,
        "volume": request.volume,
        "output_format": normalize_tts_output_format(request.output_format or config.tts_output_format),
        "prompt_text": request.prompt_text,
        "reference_audio_url": request.reference_audio_url,
        "instruction": request.instruction,
        "sample_rate": request.sample_rate,
    }
    try:
        async with httpx.AsyncClient(timeout=config.tts_timeout_seconds) as client:
            response = await client.post(f"{base_url}/api/tts/synthesize", json=payload)
        data = response.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"TTS provider request failed: {exc}") from exc
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=data.get("detail") or data.get("error") or "TTS provider returned an error.")
    audio_url = data.get("audio_url")
    if isinstance(audio_url, str) and audio_url.startswith("/"):
        data["audio_url"] = urljoin(f"{base_url}/", audio_url.lstrip("/"))
    return {
        "ok": bool(data.get("ok", True)),
        "provider": provider,
        "api_url": base_url,
        **data,
    }


def build_voice_performance_prompt(text: str, profile: dict[str, str]) -> str:
    return (
        "你是一个专业中文语音导演和旁白改写助手。\n"
        "任务：把用户提供的原文改写成适合 TTS/语音 Agent 朗读的表演稿。\n\n"
        "硬性要求：\n"
        "1. 不要编造原文没有的信息。\n"
        "2. 保留原文事实、数字、名称和关键顺序。\n"
        "3. 允许调整断句、标点、停顿感、口语化连接词，让它更适合自然朗读。\n"
        "4. 不要输出解释、标题、Markdown、项目符号或代码块。\n"
        "5. 不要输出舞台提示，例如“[开心]”“（停顿）”，除非原文本身需要读出来。\n"
        "6. 输出只能是最终要朗读的文本。\n\n"
        f"语言：{profile.get('language', 'zh-CN')}\n"
        f"语音人物：{profile.get('persona', '')}\n"
        f"朗读风格：{profile.get('style', '')}\n"
        f"情绪倾向：{profile.get('emotion', '')}\n\n"
        "原文：\n"
        f"{text.strip()}"
    )


def clean_voice_performance_output(text: str) -> str:
    cleaned = text.strip()
    cleaned = re.sub(r"^```(?:text|markdown|md)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    cleaned = re.sub(r"^(朗读稿|表演稿|最终朗读文本|输出)\s*[:：]\s*", "", cleaned.strip(), flags=re.IGNORECASE)
    return cleaned.strip()


async def call_openai_compatible(config: LlmConfig, request: RunRequest, file_text: str, knowledge_text: str, skill_context: str, model: str, temperature: float) -> tuple[str, list[str], dict[str, Any]]:
    if not config.api_url:
        raise HTTPException(status_code=500, detail="OpenAI-compatible api_url is not configured.")
    if local_auth_required(config) and not config.bearer_token:
        raise HTTPException(status_code=500, detail="OpenAI-compatible bearer_token is not configured.")

    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": config.system_prompt},
            {"role": "user", "content": build_openai_user_content(request, file_text, knowledge_text, skill_context)},
        ],
        "temperature": temperature,
        "stream": False,
    }
    try:
        async with httpx.AsyncClient(timeout=config.timeout_seconds) as client:
            headers = {"Content-Type": "application/json"}
            if config.bearer_token:
                headers["Authorization"] = f"Bearer {config.bearer_token}"
            response = await client.post(
                config.api_url,
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=502, detail=f"LLM request failed: {exc.response.text[:500]}") from exc

    output_text = extract_openai_message(data)
    return output_text, extract_openai_images(data, output_text), payload


async def call_google(config: LlmConfig, request: RunRequest, file_text: str, knowledge_text: str, skill_context: str, model: str, temperature: float) -> tuple[str, list[str], dict[str, Any]]:
    google_api_key = config.google_api_key.strip()
    if not google_api_key:
        raise HTTPException(status_code=500, detail="Google Gemini API key is not configured.")

    payload = {
        "systemInstruction": {"parts": [{"text": config.system_prompt}]},
        "contents": [{"role": "user", "parts": build_google_parts(request, file_text, knowledge_text, skill_context)}],
        "generationConfig": {"temperature": temperature},
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    try:
        async with httpx.AsyncClient(timeout=config.timeout_seconds) as client:
            response = await client.post(
                url,
                params={"key": google_api_key},
                headers={"Content-Type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=502, detail=f"Google Gemini request failed: {exc.response.text[:500]}") from exc

    return extract_google_message(data), extract_google_images(data), {"provider": "google", "model": model, **payload}


def build_text_block(request: RunRequest, file_text: str, knowledge_text: str = "", skill_context: str = "") -> str:
    text_parts: list[str] = []
    if request.text.strip():
        text_parts.append(request.text.strip())
    if request.audio:
        transcript = request.audio.transcript.strip()
        if transcript:
            text_parts.append(f"语音输入转写:\n{transcript}")
        elif request.audio.name:
            text_parts.append(f"语音文件已上传: {request.audio.name}\n当前没有可用转写文本，请基于用户其他输入继续。")
    if request.file:
        text_parts.append(
            f"上传文件: {request.file.name}\n"
            f"文件类型: {request.file.mime_type}\n"
            f"文件内容:\n{file_text or '文件已上传，但未能提取到可读文本。'}"
        )
    if knowledge_text:
        text_parts.append(
            "知识库检索上下文:\n"
            "如果回答使用了这些资料，请在相关句子后引用 citation 标记，例如 [K1]、[K2]。\n"
            f"{knowledge_text}"
        )
    if skill_context:
        text_parts.append(f"Skill context:\n{skill_context}")
    return "\n\n".join(text_parts).strip()


def build_openai_user_content(request: RunRequest, file_text: str, knowledge_text: str = "", skill_context: str = "") -> str | list[dict[str, Any]]:
    text = build_text_block(request, file_text, knowledge_text, skill_context)
    if not request.image_data_url:
        return text
    return [
        {"type": "text", "text": text or "请分析这张图片，并给出简洁回答。"},
        {"type": "image_url", "image_url": {"url": request.image_data_url}},
    ]


def build_google_parts(request: RunRequest, file_text: str, knowledge_text: str = "", skill_context: str = "") -> list[dict[str, Any]]:
    parts: list[dict[str, Any]] = [{"text": build_text_block(request, file_text, knowledge_text, skill_context) or "请分析输入内容，并给出简洁回答。"}]
    if request.image_data_url:
        mime_type, encoded = split_data_url(request.image_data_url)
        if encoded:
            parts.append({"inlineData": {"mimeType": mime_type or "image/png", "data": encoded}})
    return parts


def auto_detect_skill_plan(request: RunRequest) -> dict[str, Any]:
    text = request.text.lower()
    mysql_terms = (
        "mysql",
        "sql",
        "database",
        "db",
        "table",
        "tables",
        "schema",
        "query",
        "select",
        "insert",
        "update",
        "delete",
        "join",
        "\u6570\u636e\u5e93",
        "\u6570\u636e",
        "\u8868",
        "\u8868\u683c",
        "\u56fe\u8868",
        "\u67e5\u8be2",
        "\u5217",
        "\u5b57\u6bb5",
    )
    history_terms = ("history", "previous", "last time", "record", "records", "\u5386\u53f2", "\u8bb0\u5f55", "\u4e0a\u6b21", "\u4e4b\u524d")
    web_terms = (
        "search",
        "web",
        "internet",
        "online",
        "latest",
        "news",
        "url",
        "website",
        "http://",
        "https://",
        "\u641c\u7d22",
        "\u8054\u7f51",
        "\u7f51\u7edc",
        "\u7f51\u9875",
        "\u7f51\u5740",
        "\u6700\u65b0",
        "\u65b0\u95fb",
        "\u67e5\u4e00\u4e0b",
    )
    github_terms = (
        "github",
        "repo",
        "repository",
        "clone",
        "download code",
        "source code",
        "github.com/",
        "raw.githubusercontent.com/",
        "下载代码",
        "下载源码",
        "仓库",
        "代码仓库",
        "源码",
    )
    rss_terms = (
        "rss",
        "atom",
        "feed",
        "/feed",
        "/rss",
        ".xml",
        "订阅",
        "订阅源",
        "信息流",
        "更新列表",
    )
    video_terms = (
        "youtube",
        "youtu.be",
        "bilibili",
        "b23.tv",
        "video",
        "subtitle",
        "subtitles",
        "caption",
        "captions",
        "transcript",
        "视频",
        "字幕",
        "转录",
        "台词",
        "讲了什么",
        "总结视频",
    )
    scraper_terms = (
        "scrape",
        "scraper",
        "crawler",
        "crawl",
        "extract page",
        "extract webpage",
        "structured",
        "links",
        "images",
        "抓取",
        "爬取",
        "爬虫",
        "提取网页",
        "网页结构",
        "页面结构",
        "结构化",
        "链接列表",
        "图片列表",
    )
    playwright_terms = (
        "playwright",
        "browser automation",
        "browser test",
        "ui test",
        "e2e",
        "screenshot",
        "virtual browser",
        "open browser",
        "click",
        "fill form",
        "虚拟浏览器",
        "浏览器检测",
        "浏览器测试",
        "真实浏览器",
        "自动化浏览器",
        "页面截图",
        "打开网页",
        "点击",
        "填写表单",
        "ui 检测",
    )
    demo_terms = (
        "demo readiness",
        "readiness",
        "health check",
        "smoke",
        "检查配置",
        "检查环境",
        "演示检查",
        "demo 检查",
        "就绪",
        "可用性",
    )
    document_terms = (
        "write file",
        "save file",
        "append file",
        "update file",
        "edit file",
        "excel",
        "xlsx",
        ".txt",
        ".md",
        ".xlsx",
        "写入",
        "保存文档",
        "保存文件",
        "追加",
        "修改文档",
        "更改文档",
        "改 excel",
        "写 excel",
    )
    export_terms = (
        "export",
        "export file",
        "save output",
        "download",
        "xlsx",
        "excel",
        "csv",
        "docx",
        "word",
        "pdf",
        "txt",
        "导出",
        "输出文件",
        "保存结果",
        "保存输出",
        "下载文件",
        "保存成",
        "导出成",
    )
    chart_terms = (
        "chart",
        "plot",
        "graph",
        "histogram",
        "histigram",
        "bar chart",
        "line chart",
        "scatter",
        "pie chart",
        "visualize",
        "visualization",
        "画图",
        "绘图",
        "图表",
        "柱状图",
        "条形图",
        "折线图",
        "散点图",
        "直方图",
        "饼图",
        "可视化",
    )
    wants_mysql = request.use_mysql_skill and (request.force_skill_call or any(term in text for term in mysql_terms))
    wants_history = request.use_history_skill and any(term in text for term in history_terms)
    wants_web = request.use_web_search_skill and (request.force_skill_call or any(term in text for term in web_terms))
    wants_github = request.use_github_skill and (request.force_skill_call or any(term in text for term in github_terms))
    wants_rss = request.use_rss_skill and (request.force_skill_call or any(term in text for term in rss_terms))
    wants_video = request.use_video_skill and (request.force_skill_call or any(term in text for term in video_terms))
    wants_scraper = request.use_web_scraper_skill and (request.force_skill_call or any(term in text for term in scraper_terms) or bool(extract_urls_from_text(text)))
    wants_playwright = request.use_playwright_skill and (request.force_skill_call or any(term in text for term in playwright_terms) or bool(request.playwright_url.strip()))
    wants_demo = request.use_demo_readiness_skill and (request.force_skill_call or any(term in text for term in demo_terms))
    wants_document = request.use_document_write_skill and (request.force_skill_call or any(term in text for term in document_terms) or bool(request.document_path.strip()))
    wants_export = request.use_file_export_skill and (request.force_skill_call or any(term in text for term in export_terms) or bool(request.export_file_path.strip()))
    wants_chart = request.use_chart_skill and (request.force_skill_call or any(term in text for term in chart_terms) or bool(request.chart_file_path.strip()))
    available_skills: list[str] = []
    if request.use_mysql_skill:
        available_skills.append("mysql")
    if request.use_history_skill:
        available_skills.append("history")
    if request.use_web_search_skill:
        available_skills.append("web_search")
    if request.use_github_skill:
        available_skills.append("github_code")
    if request.use_rss_skill:
        available_skills.append("rss")
    if request.use_video_skill:
        available_skills.append("video_subtitle")
    if request.use_web_scraper_skill:
        available_skills.append("web_scraper")
    if request.use_playwright_skill:
        available_skills.append("playwright_browser")
    if request.use_demo_readiness_skill:
        available_skills.append("demo_readiness")
    if request.use_document_write_skill:
        available_skills.append("document_write")
    if request.use_file_export_skill:
        available_skills.append("file_export")
    if request.use_chart_skill:
        available_skills.append("chart")
    selected_skill = "demo_readiness" if wants_demo else "document_write" if wants_document else "chart" if wants_chart else "file_export" if wants_export else "mysql" if wants_mysql else "github_code" if wants_github else "video_subtitle" if wants_video else "rss" if wants_rss else "playwright_browser" if wants_playwright else "web_scraper" if wants_scraper else "web_search" if wants_web else "history" if wants_history else None
    return {
        "enabled": True,
        "available_skills": available_skills,
        "should_call_skill": bool(selected_skill),
        "selected_skill": selected_skill,
        "reason": "Force Skill Call is enabled." if request.force_skill_call and selected_skill else "Input asks for a chart or data visualization." if wants_chart else "Input looks like a database/SQL task." if wants_mysql else "Input asks for GitHub code access." if wants_github else "Input asks for video metadata/subtitles." if wants_video else "Input asks for RSS/Atom feed reading." if wants_rss else "Input asks for real browser automation." if wants_playwright else "Input asks for structured web page scraping." if wants_scraper else "Input asks for web/search access." if wants_web else "Input asks for previous records/history." if wants_history else "No connected skill appears necessary from the current input.",
        "forced": request.force_skill_call,
    }


def mysql_skill_status(config: LlmConfig, request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "mysql") if request.use_auto_skill else request.use_mysql_skill
    return {
        "enabled": request.use_mysql_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "mysql"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "configured": mysql_ready(config),
        "missing_fields": mysql_missing_fields(config),
        "host": config.mysql_host,
        "port": config.mysql_port,
        "database": config.mysql_database,
        "user": config.mysql_user,
        "mode": "direct_execution",
        "message": "MySQL Skill can execute read SQL directly. INSERT/UPDATE/DELETE/REPLACE require Allow write SQL on the module.",
    }


def web_search_skill_status(config: LlmConfig, request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "web_search") if request.use_auto_skill else request.use_web_search_skill
    provider = normalize_web_search_provider(config.web_search_provider)
    return {
        "enabled": request.use_web_search_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "web_search"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": provider,
        "google_configured": bool(config.web_search_google_api_key and config.web_search_google_cx),
        "bing_configured": bool(config.web_search_bing_api_key),
        "mode": "direct_execution",
        "message": "Web Search Skill runs live search through the configured provider and returns source citation cards.",
    }


def github_skill_status(request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "github_code") if request.use_auto_skill else request.use_github_skill
    return {
        "enabled": request.use_github_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "github_code"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": "github-api",
        "download_dir": str(USER_GITHUB_DIR),
        "mode": "direct_execution",
        "message": "GitHub Code Skill downloads public repository archives or single source files into docs/github.",
    }


def rss_skill_status(request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "rss") if request.use_auto_skill else request.use_rss_skill
    return {
        "enabled": request.use_rss_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "rss"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": "rss-atom-http",
        "mode": "direct_execution",
        "message": "RSS Skill reads RSS/Atom feed URLs directly and returns recent entries with links.",
    }


def video_skill_status(request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "video_subtitle") if request.use_auto_skill else request.use_video_skill
    command = video_skill_command() if request.use_video_skill else []
    return {
        "enabled": request.use_video_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "video_subtitle"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": "yt-dlp",
        "yt_dlp_available": bool(command),
        "command": command or "",
        "mode": "direct_execution",
        "message": "Video Subtitle Skill uses yt-dlp to read YouTube/Bilibili metadata and subtitle URLs.",
    }


def web_scraper_skill_status(request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "web_scraper") if request.use_auto_skill else request.use_web_scraper_skill
    return {
        "enabled": request.use_web_scraper_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "web_scraper"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": "local-http-extractor",
        "apify_ready": False,
        "mode": "direct_execution",
        "message": "Web Scraper Skill extracts title, meta, headings, text, links, images, and JSON-LD from URL pages. Apify actor mode can be added when credentials are configured.",
    }


def playwright_available() -> bool:
    try:
        import playwright  # noqa: F401
        return True
    except Exception:
        return False


def playwright_skill_status(request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "playwright_browser") if request.use_auto_skill else request.use_playwright_skill
    return {
        "enabled": request.use_playwright_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "playwright_browser"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": "python-playwright",
        "playwright_available": playwright_available(),
        "target_url": resolve_playwright_url(request),
        "action": normalize_playwright_action(request.playwright_action),
        "mode": "direct_execution",
        "message": "Playwright Browser Skill opens a real Chromium page for UI checks, visible-text extraction, console-error review, and screenshots.",
    }


def demo_readiness_skill_status(config: LlmConfig, request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "demo_readiness") if request.use_auto_skill else request.use_demo_readiness_skill
    return {
        "enabled": request.use_demo_readiness_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "demo_readiness"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": "local-readiness-check",
        "mode": "direct_execution",
        "quick_status": {
            "local_llm": bool(config.api_url and (not local_auth_required(config) or config.bearer_token)),
            "google_llm": bool(config.google_api_key),
            "mysql": mysql_ready(config),
            "knowledge": knowledge_base_ready(config),
            "web_research_provider": normalize_web_search_provider(config.web_search_provider),
            "slack": slack_ready(config),
        },
        "message": "Demo Readiness Skill checks local configuration, user-data folders, core skill readiness, and secret-safe public config.",
    }


def document_write_skill_status(request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "document_write") if request.use_auto_skill else request.use_document_write_skill
    return {
        "enabled": request.use_document_write_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "document_write"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": "local-file-writer",
        "mode": "direct_execution",
        "allowed_root": str(USER_DOCS_DIR),
        "supported_extensions": [".txt", ".md", ".xlsx"],
        "message": "Document Write Skill can create, save, append, and edit TXT/MD/XLSX files under docs/.",
    }


def file_export_skill_status(request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    should_call = bool(skill_plan.get("selected_skill") == "file_export") if request.use_auto_skill else request.use_file_export_skill
    return {
        "enabled": request.use_file_export_skill,
        "auto_selected": bool(skill_plan.get("selected_skill") == "file_export"),
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": "local-file-exporter",
        "mode": "post_process_export",
        "allowed_root": str(USER_OUTPUTS_DIR),
        "format": normalize_export_format(request.export_file_format),
        "supported_formats": ["xlsx", "csv", "docx", "txt", "pdf"],
        "message": "File Export Skill chooses the export format. When Save File Output is connected, that output box's file-name field is the final filename under docs/outputs.",
    }


def charting_available() -> bool:
    try:
        import matplotlib  # noqa: F401
        return True
    except Exception:
        return False


def chart_skill_status(request: RunRequest, skill_plan: dict[str, Any]) -> dict[str, Any]:
    auto_from_output = request_wants_chart_output(request) and not request.use_chart_skill
    should_call = bool(skill_plan.get("selected_skill") == "chart") if request.use_auto_skill else (request.use_chart_skill or auto_from_output)
    return {
        "enabled": request.use_chart_skill or auto_from_output,
        "auto_selected": bool(skill_plan.get("selected_skill") == "chart"),
        "auto_from_output": auto_from_output,
        "should_call": should_call,
        "forced": request.force_skill_call,
        "provider": "python-matplotlib",
        "mode": "direct_execution",
        "matplotlib_available": charting_available(),
        "chart_type": normalize_chart_type(request.chart_type),
        "output_root": str(USER_OUTPUTS_DIR / "charts"),
        "message": "Chart Skill uses local Python matplotlib to generate polished PNG charts from text, CSV-like input, or uploaded file text.",
    }


def build_skill_context(config: LlmConfig, request: RunRequest, skill_plan: dict[str, Any], history_text: str = "", history_status: dict[str, Any] | None = None) -> str:
    blocks: list[str] = []
    if request.use_auto_skill:
        blocks.append(
            "Auto Skill Detect:\n"
            f"- should_call_skill: {skill_plan.get('should_call_skill')}\n"
            f"- selected_skill: {skill_plan.get('selected_skill') or 'none'}\n"
            f"- reason: {skill_plan.get('reason')}"
        )
    if request.use_mysql_skill:
        missing = mysql_missing_fields(config)
        blocks.append(
            "MySQL Skill:\n"
            f"- configured: {mysql_ready(config)}\n"
            f"- missing_fields: {', '.join(missing) if missing else 'none'}\n"
            f"- host: {config.mysql_host or 'not configured'}\n"
            f"- port: {config.mysql_port}\n"
            f"- database: {config.mysql_database or 'not configured'}\n"
            f"- user: {config.mysql_user or 'not configured'}\n"
            "- The port above is read from API Settings at runtime. Always use exactly that configured port value.\n"
            "- Never infer, replace, or normalize the configured port to another MySQL port.\n"
            "- If any required MySQL field is not configured, do not generate a runnable connection command with placeholders. Ask the user to complete API Settings first.\n"
            "- If the user asks for database work, reason in MySQL terms.\n"
            "- Prefer direct execution when the MySQL Skill SQL Batch is connected.\n"
            "- Read SQL can execute directly. Write SQL requires Allow write SQL on the MySQL Skill module.\n"
            "- Do not claim a query was executed unless the MySQL Skill Execute step returns results."
        )
    if request.use_history_skill:
        status = history_status or {}
        blocks.append(
            "History Skill:\n"
            f"- enabled: {request.use_history_skill}\n"
            f"- record_current_run: {request.history_record_run}\n"
            f"- use_relevant_history: {request.history_use_context}\n"
            f"- matched_records: {status.get('matched_records', 0)}\n"
            "- Use relevant prior runs only as context; do not copy stale answers when the current user request differs."
        )
    if request.use_web_search_skill:
        blocks.append(
            "Web Search Skill:\n"
            f"- enabled: {request.use_web_search_skill}\n"
            f"- auto_selected: {skill_plan.get('selected_skill') == 'web_search'}\n"
            f"- provider: {normalize_web_search_provider(config.web_search_provider)}\n"
            f"- google_configured: {bool(config.web_search_google_api_key and config.web_search_google_cx)}\n"
            f"- bing_configured: {bool(config.web_search_bing_api_key)}\n"
            "- When this skill executes directly, use the returned search results and links as live web evidence.\n"
            "- Cite source ids such as [S1] when Web Search Execute returns citations.\n"
            "- Do not invent current facts when live search returned no usable result."
        )
    if request.use_demo_readiness_skill:
        blocks.append(
            "Demo Readiness Skill:\n"
            "- Runs direct readiness checks for LLM config, Google config, Web Research provider, MySQL, Knowledge Base, Slack, History folders, and static app assets.\n"
            "- Prefer direct execution. Do not claim a demo check passed unless the Demo Readiness Execute step returns pass/warn/fail rows."
        )
    if request.use_document_write_skill:
        blocks.append(
            "Document Write Skill:\n"
            f"- allowed_root: {USER_DOCS_DIR}\n"
            "- supported_extensions: .txt, .md, .xlsx\n"
            "- Can create/overwrite/append text and Markdown files, and create/append/update simple Excel workbooks.\n"
            "- Never write outside docs/. Do not claim a file was saved unless Document Write Execute returns a saved path."
        )
    if request.use_file_export_skill:
        blocks.append(
            "File Export Skill:\n"
            f"- allowed_root: {USER_OUTPUTS_DIR}\n"
            f"- requested_format: {normalize_export_format(request.export_file_format)}\n"
            "- supported_formats: xlsx, csv, docx, txt, pdf\n"
            "- This skill exports the final Runtime text output after the main answer is produced.\n"
            "- Save File Output's file-name field is the final exported filename when it is connected. File Export Skill only chooses the export format.\n"
            "- Save File Output displays generated file links. Do not claim a file was exported unless File Export Execute returns files."
        )
    if request.use_chart_skill:
        blocks.append(
            "Chart Skill:\n"
            f"- matplotlib_available: {charting_available()}\n"
            f"- requested_chart_type: {normalize_chart_type(request.chart_type)}\n"
            f"- output_root: {USER_OUTPUTS_DIR / 'charts'}\n"
            "- Generates PNG charts locally from CSV-like text, uploaded file text, or numeric lists.\n"
            "- Save File Output's file-name field is the final PNG filename for chart output when it is connected."
        )
    if request.use_github_skill:
        blocks.append(
            "GitHub Code Skill:\n"
            f"- enabled: {request.use_github_skill}\n"
            f"- download_dir: {USER_GITHUB_DIR}\n"
            "- For GitHub repository URLs, download a zip archive into docs/github.\n"
            "- For GitHub file URLs, download the raw source file into docs/github.\n"
            "- Report saved paths and do not claim code was downloaded unless the GitHub Code Execute step succeeded."
        )
    if request.use_rss_skill:
        blocks.append(
            "RSS Skill:\n"
            f"- enabled: {request.use_rss_skill}\n"
            f"- auto_selected: {skill_plan.get('selected_skill') == 'rss'}\n"
            "- Feed URLs are read directly with HTTP and parsed as RSS/Atom.\n"
            "- Return item titles, links, dates, and short summaries from the feed."
        )
    if request.use_video_skill:
        blocks.append(
            "Video Subtitle Skill:\n"
            f"- enabled: {request.use_video_skill}\n"
            f"- auto_selected: {skill_plan.get('selected_skill') == 'video_subtitle'}\n"
            "- YouTube/Bilibili URLs are inspected with yt-dlp.\n"
            "- Prefer subtitle/transcript excerpts when available; otherwise return video metadata and installation/status guidance."
        )
    if request.use_web_scraper_skill:
        blocks.append(
            "Web Scraper Skill:\n"
            f"- enabled: {request.use_web_scraper_skill}\n"
            f"- auto_selected: {skill_plan.get('selected_skill') == 'web_scraper'}\n"
            "- URL pages are fetched directly and converted into structured page data.\n"
            "- Output includes metadata, headings, text excerpts, links, images, JSON-LD count, and extraction warnings."
        )
    if request.use_playwright_skill:
        blocks.append(
            "Playwright Browser Skill:\n"
            f"- enabled: {request.use_playwright_skill}\n"
            f"- auto_selected: {skill_plan.get('selected_skill') == 'playwright_browser'}\n"
            f"- target_url: {resolve_playwright_url(request) or 'not provided'}\n"
            f"- action: {normalize_playwright_action(request.playwright_action)}\n"
            "- Uses Python Playwright with Chromium for real browser UI checks, visible text extraction, console errors, selector checks, and screenshots.\n"
            "- Do not claim browser actions succeeded unless Playwright Browser Execute returns ok=true."
        )
    if history_text:
        blocks.append(f"Relevant prior runtime records:\n{history_text}")
    return "\n\n".join(blocks)


def retrieve_history_context(request: RunRequest, limit: int = 5) -> tuple[str, dict[str, Any]]:
    ensure_user_data_dirs()
    workflow_id = normalize_workflow_id(request.workflow_id)
    records = load_recent_history_records(200, workflow_id=workflow_id)
    query = history_query_text(request)
    if not records:
        return "", {"enabled": True, "used": False, "matched_records": 0, "workflow_id": workflow_id, "history_path": str(USER_HISTORY_DIR), "message": "No prior runtime records for this workflow yet."}
    scored: list[tuple[int, dict[str, Any]]] = []
    for record in records:
        score = history_match_score(query, record)
        if score > 0:
            scored.append((score, record))
    scored.sort(key=lambda item: (item[0], item[1].get("created_at", "")), reverse=True)
    matches = [record for _, record in scored[:limit]]
    if not matches:
        return "", {"enabled": True, "used": False, "matched_records": 0, "workflow_id": workflow_id, "history_path": str(USER_HISTORY_DIR), "message": "No relevant prior runtime records found for this workflow."}
    lines: list[str] = []
    for index, record in enumerate(matches, start=1):
        lines.append(
            f"[{index}] {record.get('created_at', '')} | provider={record.get('provider', '')} | model={record.get('model', '')}\n"
            f"Input: {record.get('input_preview', '')}\n"
            f"Output: {record.get('output_preview', '')}"
        )
    return "\n\n".join(lines), {
        "enabled": True,
        "used": True,
        "matched_records": len(matches),
        "workflow_id": workflow_id,
        "history_path": str(USER_HISTORY_DIR),
        "records": [{"id": record.get("id"), "created_at": record.get("created_at"), "input_preview": record.get("input_preview")} for record in matches],
    }


def history_query_text(request: RunRequest) -> str:
    parts = [request.text, request.mysql_sql]
    if request.file:
        parts.extend([request.file.name, request.file.text[:1000]])
    if request.audio:
        parts.append(request.audio.transcript)
    return "\n".join(part for part in parts if part).strip()


def history_match_score(query: str, record: dict[str, Any]) -> int:
    query_terms = tokenize_for_history(query)
    if not query_terms:
        return 1
    record_text = " ".join([
        str(record.get("input_preview", "")),
        str(record.get("output_preview", "")),
        " ".join(str(module) for module in record.get("connected_modules", [])),
    ])
    record_terms = tokenize_for_history(record_text)
    return len(query_terms & record_terms)


def tokenize_for_history(text: str) -> set[str]:
    lowered = text.lower()
    tokens = set(re.findall(r"[a-z0-9_]{3,}", lowered))
    tokens.update(re.findall(r"[\u4e00-\u9fff]{2,}", text))
    return tokens


async def github_direct_response(request: RunRequest, skill_plan: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
    if not request.use_github_skill:
        return None
    should_call = request.force_skill_call or not request.use_auto_skill or skill_plan.get("selected_skill") == "github_code"
    text = clean_runtime_input_labels(request.text.strip())
    target = parse_github_target(text)
    if not should_call or not target:
        return None
    try:
        if target["kind"] == "file":
            status = await download_github_file(target)
        else:
            status = await download_github_repo(target)
    except Exception as exc:
        status = {
            "ok": False,
            "action": "download_github_code",
            "target": target,
            "error": str(exc),
        }
    return format_github_download_result(status), status


def parse_github_target(text: str) -> dict[str, Any] | None:
    urls = extract_urls_from_text(text)
    for url in urls:
        parsed = urlparse(url)
        host = parsed.netloc.lower()
        parts = [part for part in parsed.path.strip("/").split("/") if part]
        if host == "raw.githubusercontent.com" and len(parts) >= 4:
            return {
                "kind": "file",
                "owner": parts[0],
                "repo": parts[1],
                "ref": parts[2],
                "path": "/".join(parts[3:]),
                "url": url,
                "raw_url": url,
            }
        if host.endswith("github.com") and len(parts) >= 2:
            owner, repo = parts[0], parts[1].removesuffix(".git")
            if len(parts) >= 5 and parts[2] == "blob":
                ref = parts[3]
                file_path = "/".join(parts[4:])
                return {
                    "kind": "file",
                    "owner": owner,
                    "repo": repo,
                    "ref": ref,
                    "path": file_path,
                    "url": url,
                    "raw_url": f"https://raw.githubusercontent.com/{owner}/{repo}/{ref}/{file_path}",
                }
            ref = ""
            subpath = ""
            if len(parts) >= 4 and parts[2] == "tree":
                ref = parts[3]
                subpath = "/".join(parts[4:])
            return {
                "kind": "repo",
                "owner": owner,
                "repo": repo,
                "ref": ref,
                "path": subpath,
                "url": url,
            }
    match = re.search(r"(?<![\w.-])([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)(?:\.git)?(?![\w.-])", text)
    if match and "github" in text.lower():
        return {"kind": "repo", "owner": match.group(1), "repo": match.group(2).removesuffix(".git"), "ref": "", "path": "", "url": ""}
    return None


async def download_github_repo(target: dict[str, Any]) -> dict[str, Any]:
    owner = target["owner"]
    repo = target["repo"]
    ref = target.get("ref") or ""
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "UIAgentV6 GitHub Code Skill"}
    ensure_user_data_dirs()
    async with httpx.AsyncClient(timeout=120, follow_redirects=True, headers=headers) as client:
        meta_response = await client.get(f"https://api.github.com/repos/{owner}/{repo}")
        meta_response.raise_for_status()
        meta = meta_response.json()
        ref = ref or meta.get("default_branch") or "main"
        archive_url = f"https://api.github.com/repos/{owner}/{repo}/zipball/{ref}"
        archive_response = await client.get(archive_url)
        archive_response.raise_for_status()
        content = archive_response.content
    if len(content) > 200 * 1024 * 1024:
        raise ValueError("GitHub archive is larger than the 200MB safety limit.")
    filename = safe_filename(f"{owner}-{repo}-{ref}-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}.zip", "github-repo.zip")
    target_path = (USER_GITHUB_DIR / filename).resolve()
    if target_path.parent != USER_GITHUB_DIR.resolve():
        raise ValueError("Invalid GitHub download path.")
    target_path.write_bytes(content)
    return {
        "ok": True,
        "action": "download_repo_zip",
        "owner": owner,
        "repo": repo,
        "ref": ref,
        "source_url": target.get("url") or f"https://github.com/{owner}/{repo}",
        "saved_path": str(target_path),
        "bytes": len(content),
        "default_branch": meta.get("default_branch"),
        "description": meta.get("description") or "",
        "stars": meta.get("stargazers_count"),
        "language": meta.get("language") or "",
    }


async def download_github_file(target: dict[str, Any]) -> dict[str, Any]:
    owner = target["owner"]
    repo = target["repo"]
    ref = target["ref"]
    file_path = target["path"]
    raw_url = target["raw_url"]
    headers = {"User-Agent": "UIAgentV6 GitHub Code Skill"}
    ensure_user_data_dirs()
    async with httpx.AsyncClient(timeout=60, follow_redirects=True, headers=headers) as client:
        response = await client.get(raw_url)
        response.raise_for_status()
        content = response.content
    if len(content) > 20 * 1024 * 1024:
        raise ValueError("GitHub file is larger than the 20MB safety limit.")
    filename = safe_filename(f"{owner}-{repo}-{ref}-{Path(file_path).name}", "github-file.txt")
    target_path = (USER_GITHUB_DIR / filename).resolve()
    if target_path.parent != USER_GITHUB_DIR.resolve():
        raise ValueError("Invalid GitHub download path.")
    target_path.write_bytes(content)
    preview = content[:4000].decode("utf-8", errors="replace")
    return {
        "ok": True,
        "action": "download_file",
        "owner": owner,
        "repo": repo,
        "ref": ref,
        "path": file_path,
        "source_url": target.get("url") or raw_url,
        "raw_url": raw_url,
        "saved_path": str(target_path),
        "bytes": len(content),
        "preview": preview,
    }


def format_github_download_result(status: dict[str, Any]) -> str:
    if not status.get("ok"):
        target = status.get("target") or {}
        return (
            "GitHub Code Skill 下载失败。\n\n"
            f"Target: {target.get('url') or target.get('owner', '') + '/' + target.get('repo', '')}\n"
            f"Error: {status.get('error') or 'unknown'}"
        )
    if status.get("action") == "download_file":
        return (
            "GitHub file downloaded.\n\n"
            f"Repo: {status.get('owner')}/{status.get('repo')}\n"
            f"Ref: {status.get('ref')}\n"
            f"Path: {status.get('path')}\n"
            f"Source: {status.get('source_url')}\n"
            f"Saved path: {status.get('saved_path')}\n"
            f"Bytes: {status.get('bytes')}\n\n"
            f"Preview:\n{status.get('preview', '')[:2000]}"
        )
    return (
        "GitHub repository archive downloaded.\n\n"
        f"Repo: {status.get('owner')}/{status.get('repo')}\n"
        f"Ref: {status.get('ref')}\n"
        f"Source: {status.get('source_url')}\n"
        f"Saved path: {status.get('saved_path')}\n"
        f"Bytes: {status.get('bytes')}\n"
        f"Default branch: {status.get('default_branch')}\n"
        f"Language: {status.get('language')}\n"
        f"Stars: {status.get('stars')}\n"
        f"Description: {status.get('description') or 'No description'}"
    )


async def rss_direct_response(request: RunRequest, skill_plan: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
    if not request.use_rss_skill:
        return None
    should_call = request.force_skill_call or not request.use_auto_skill or skill_plan.get("selected_skill") == "rss"
    query = rss_query_from_request(request)
    urls = extract_urls_from_text(query)
    feed_url = next((url for url in urls if looks_like_feed_url(url)), "")
    if not should_call or not feed_url:
        return None
    try:
        status = await fetch_rss_feed(feed_url)
    except Exception as exc:
        status = {"ok": False, "action": "fetch_rss", "url": feed_url, "error": str(exc)}
    return format_rss_feed_result(status), status


def rss_query_from_request(request: RunRequest) -> str:
    text = clean_runtime_input_labels(request.text.strip())
    text = re.sub(r"^\s*(请|帮我|麻烦)?\s*(读取|查看|订阅|rss|feed|atom)\s*[:：]?\s*", "", text, flags=re.I)
    return text[:800].strip()


def looks_like_feed_url(url: str) -> bool:
    parsed = urlparse(url)
    value = f"{parsed.path}?{parsed.query}".lower()
    return any(token in value for token in ("/feed", "/rss", "rss", "atom", ".xml"))


async def fetch_rss_feed(url: str) -> dict[str, Any]:
    headers = {
        "User-Agent": "UIAgentV6 RSS Skill",
        "Accept": "application/rss+xml,application/atom+xml,application/xml,text/xml,text/html;q=0.7,*/*;q=0.5",
    }
    async with httpx.AsyncClient(timeout=25, follow_redirects=True, headers=headers) as client:
        response = await client.get(url)
        response.raise_for_status()
    content = response.text.strip()
    if not content:
        return {"ok": False, "action": "fetch_rss", "url": str(response.url), "error": "Feed response was empty."}
    try:
        root = ET.fromstring(content.encode("utf-8"))
    except ET.ParseError as exc:
        return {"ok": False, "action": "fetch_rss", "url": str(response.url), "content_type": response.headers.get("content-type", ""), "error": f"Response is not valid RSS/Atom XML: {exc}"}
    parsed = parse_rss_or_atom(root)
    return {
        "ok": bool(parsed["entries"]),
        "action": "fetch_rss",
        "url": str(response.url),
        "content_type": response.headers.get("content-type", ""),
        **parsed,
    }


def parse_rss_or_atom(root: ET.Element) -> dict[str, Any]:
    channel = first_child_by_local_name(root, "channel")
    source = channel or root
    title = text_of_first(source, ["title"])
    description = text_of_first(source, ["description", "subtitle", "tagline"])
    feed_link = link_from_element(source)
    item_nodes = children_by_local_name(source, "item")
    if not item_nodes:
        item_nodes = children_by_local_name(root, "entry")
    entries = [parse_feed_entry(item) for item in item_nodes[:12]]
    entries = [entry for entry in entries if entry.get("title") or entry.get("link")]
    return {
        "feed_title": title,
        "feed_description": description,
        "feed_link": feed_link,
        "entry_count": len(entries),
        "entries": entries,
    }


def parse_feed_entry(item: ET.Element) -> dict[str, str]:
    return {
        "title": text_of_first(item, ["title"]),
        "link": link_from_element(item) or text_of_first(item, ["link", "guid", "id"]),
        "published": text_of_first(item, ["pubDate", "published", "updated", "date"]),
        "author": text_of_first(item, ["author", "creator", "name"]),
        "summary": summarize_text(clean_html_text(text_of_first(item, ["description", "summary", "content", "encoded"])), 500),
    }


def children_by_local_name(element: ET.Element, name: str) -> list[ET.Element]:
    return [child for child in list(element) if local_xml_name(child.tag) == name]


def first_child_by_local_name(element: ET.Element, name: str) -> ET.Element | None:
    return next((child for child in list(element) if local_xml_name(child.tag) == name), None)


def text_of_first(element: ET.Element, names: list[str]) -> str:
    wanted = set(names)
    for child in element.iter():
        if child is element:
            continue
        if local_xml_name(child.tag) in wanted:
            return clean_html_text("".join(child.itertext()))
    return ""


def link_from_element(element: ET.Element) -> str:
    for child in element.iter():
        if child is element or local_xml_name(child.tag) != "link":
            continue
        href = child.attrib.get("href") or ""
        if href:
            return href.strip()
        text = "".join(child.itertext()).strip()
        if text:
            return text
    return ""


def local_xml_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1] if "}" in tag else tag


def format_rss_feed_result(status: dict[str, Any]) -> str:
    if not status.get("ok"):
        return (
            "RSS Skill 读取失败。\n\n"
            f"URL: {status.get('url') or ''}\n"
            f"Content-Type: {status.get('content_type') or 'unknown'}\n"
            f"Error: {status.get('error') or 'unknown'}"
        )
    lines = [
        "RSS Feed results",
        f"Feed: {status.get('feed_title') or 'Untitled feed'}",
        f"URL: {status.get('url')}",
    ]
    if status.get("feed_description"):
        lines.append(f"Description: {status.get('feed_description')}")
    for index, entry in enumerate(status.get("entries") or [], start=1):
        lines.append(
            f"\n{index}. {entry.get('title') or 'Untitled entry'}\n"
            f"Link: {entry.get('link') or 'No link'}\n"
            f"Date: {entry.get('published') or 'No date'}\n"
            f"Author: {entry.get('author') or 'No author'}\n"
            f"Summary: {entry.get('summary') or 'No summary in feed item.'}"
        )
    return "\n".join(lines).strip()


async def video_direct_response(request: RunRequest, skill_plan: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
    if not request.use_video_skill:
        return None
    should_call = request.force_skill_call or not request.use_auto_skill or skill_plan.get("selected_skill") == "video_subtitle"
    query = video_query_from_request(request)
    target = parse_video_target(query)
    if not should_call or not target:
        return None
    command = video_skill_command()
    if not command:
        status = {
            "ok": False,
            "action": "read_video_subtitles",
            "url": target,
            "error": "yt-dlp is not installed for this Python environment and no yt-dlp executable is available.",
            "install": f"{sys.executable} -m pip install yt-dlp",
        }
        return format_video_result(status), status
    try:
        status = await read_video_with_ytdlp(command, target)
    except Exception as exc:
        status = {"ok": False, "action": "read_video_subtitles", "url": target, "error": str(exc), "command": " ".join(command)}
    return format_video_result(status), status


def video_query_from_request(request: RunRequest) -> str:
    text = clean_runtime_input_labels(request.text.strip())
    text = re.sub(r"^\s*(请|帮我|麻烦)?\s*(读取|查看|总结|分析)?\s*(视频|字幕|youtube|bilibili|transcript|subtitle)\s*[:：]?\s*", "", text, flags=re.I)
    return text[:1000].strip()


def parse_video_target(text: str) -> str:
    for url in extract_urls_from_text(text):
        if is_video_url(url):
            return url
    return ""


def is_video_url(url: str) -> bool:
    host = urlparse(url).netloc.lower()
    return any(domain in host for domain in ("youtube.com", "youtu.be", "bilibili.com", "b23.tv"))


def video_skill_command() -> list[str]:
    executable = shutil.which("yt-dlp")
    if executable:
        return [executable]
    result = subprocess.run(
        [sys.executable, "-m", "yt_dlp", "--version"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=5,
    )
    if result.returncode == 0:
        return [sys.executable, "-m", "yt_dlp"]
    return []


async def read_video_with_ytdlp(command: list[str], url: str) -> dict[str, Any]:
    result = await asyncio.to_thread(
        subprocess.run,
        [
            *command,
            "--dump-single-json",
            "--skip-download",
            "--no-warnings",
            "--no-playlist",
            "--user-agent",
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
            "--referer",
            "https://www.bilibili.com/",
            url,
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=90,
    )
    if result.returncode != 0:
        return {
            "ok": False,
            "action": "read_video_subtitles",
            "url": url,
            "command": " ".join(command),
            "error": (result.stderr or result.stdout or "yt-dlp failed").strip()[:4000],
        }
    info = json.loads(result.stdout)
    subtitle = select_video_subtitle(info)
    subtitle_text = ""
    subtitle_status: dict[str, Any] = {"selected": subtitle}
    if subtitle:
        subtitle_status = await fetch_video_subtitle(subtitle)
        subtitle_text = subtitle_status.get("text", "")
    return {
        "ok": True,
        "action": "read_video_subtitles",
        "url": url,
        "command": " ".join(command),
        "site": info.get("extractor_key") or info.get("extractor") or "",
        "id": info.get("id") or "",
        "title": info.get("title") or "",
        "uploader": info.get("uploader") or info.get("channel") or "",
        "duration": info.get("duration"),
        "webpage_url": info.get("webpage_url") or url,
        "description": summarize_text(info.get("description") or "", 1000),
        "thumbnail": info.get("thumbnail") or "",
        "view_count": info.get("view_count"),
        "subtitles_available": sorted((info.get("subtitles") or {}).keys()),
        "automatic_captions_available": sorted((info.get("automatic_captions") or {}).keys()),
        "subtitle_status": subtitle_status,
        "subtitle_text": subtitle_text,
    }


def select_video_subtitle(info: dict[str, Any]) -> dict[str, str] | None:
    for source_name, source in (("subtitles", info.get("subtitles") or {}), ("automatic_captions", info.get("automatic_captions") or {})):
        for lang in preferred_subtitle_languages(source):
            candidates = source.get(lang) or []
            selected = preferred_subtitle_format(candidates)
            if selected:
                return {"source": source_name, "lang": lang, **selected}
    return None


def preferred_subtitle_languages(source: dict[str, Any]) -> list[str]:
    keys = [key for key in source.keys() if not is_ignored_subtitle_language(key)]
    preferred_prefixes = ("zh", "en")
    preferred = [key for prefix in preferred_prefixes for key in keys if key.lower().startswith(prefix)]
    return preferred + [key for key in keys if key not in preferred]


def preferred_subtitle_format(candidates: list[dict[str, Any]]) -> dict[str, str] | None:
    if not candidates:
        return None
    for ext in ("vtt", "srt", "json3", "srv3", "ttml"):
        for item in candidates:
            if valid_subtitle_candidate(item) and str(item.get("ext") or "").lower() == ext:
                return {"url": item["url"], "ext": item.get("ext") or ext}
    for item in candidates:
        if valid_subtitle_candidate(item):
            return {"url": item["url"], "ext": item.get("ext") or ""}
    return None


def is_ignored_subtitle_language(language: str) -> bool:
    value = (language or "").lower()
    return value in {"live_chat", "storyboard"} or "chat" in value


def valid_subtitle_candidate(item: dict[str, Any]) -> bool:
    url = str(item.get("url") or "")
    ext = str(item.get("ext") or "").lower()
    if not url:
        return False
    if ext in {"json", "html", "htm"}:
        return False
    if "live_chat" in url.lower():
        return False
    return ext in {"vtt", "srt", "json3", "srv3", "ttml", "xml"}


async def fetch_video_subtitle(subtitle: dict[str, str]) -> dict[str, Any]:
    url = subtitle.get("url") or ""
    if not url:
        return {"ok": False, "selected": subtitle, "error": "Selected subtitle has no URL."}
    try:
        async with httpx.AsyncClient(timeout=30, follow_redirects=True, headers={"User-Agent": "UIAgentV6 Video Subtitle Skill"}) as client:
            response = await client.get(url)
            response.raise_for_status()
        content_type = response.headers.get("content-type", "")
        if subtitle_response_looks_like_html(response.text, content_type):
            return {"ok": False, "selected": subtitle, "content_type": content_type, "error": "Subtitle URL returned an HTML/JavaScript page instead of subtitle text."}
        text = subtitle_text_from_payload(response.text, subtitle.get("ext") or "")
        if subtitle_text_looks_like_script(text):
            return {"ok": False, "selected": subtitle, "content_type": content_type, "error": "Extracted subtitle looked like page JavaScript, so it was discarded."}
        return {"ok": bool(text), "selected": subtitle, "characters": len(text), "text": text[:8000]}
    except Exception as exc:
        return {"ok": False, "selected": subtitle, "error": str(exc)}


def subtitle_text_from_payload(payload: str, ext: str) -> str:
    if ext.lower() == "json3":
        try:
            data = json.loads(payload)
            parts: list[str] = []
            for event in data.get("events") or []:
                text = "".join(segment.get("utf8", "") for segment in event.get("segs") or [])
                if text.strip():
                    parts.append(text.strip())
            return clean_subtitle_text("\n".join(parts))
        except json.JSONDecodeError:
            pass
    text = re.sub(r"WEBVTT.*?(\n\n|\r\n\r\n)", "", payload, flags=re.I | re.S)
    text = re.sub(r"^\d+\s*$", "", text, flags=re.M)
    text = re.sub(r"\d{1,2}:\d{2}:\d{2}[.,]\d{3}\s+-->\s+\d{1,2}:\d{2}:\d{2}[.,]\d{3}.*", "", text)
    text = re.sub(r"<[^>]+>", "", text)
    return clean_subtitle_text(text)


def subtitle_response_looks_like_html(payload: str, content_type: str) -> bool:
    head = (payload or "").lstrip()[:500].lower()
    return "text/html" in content_type.lower() or head.startswith("<!doctype html") or head.startswith("<html") or "window.ytcfg" in head or "window.wiz_global_data" in head


def subtitle_text_looks_like_script(text: str) -> bool:
    value = (text or "").lstrip()[:1000].lower()
    script_markers = ("window.", "ytcfg", "function(", "var ", "polymer", "wiz_global_data")
    return any(marker in value for marker in script_markers)


def clean_subtitle_text(text: str) -> str:
    lines: list[str] = []
    previous = ""
    for line in text.splitlines():
        value = html.unescape(line).strip()
        value = re.sub(r"\s+", " ", value)
        if not value or value == previous:
            continue
        lines.append(value)
        previous = value
    return "\n".join(lines)


def format_video_result(status: dict[str, Any]) -> str:
    if not status.get("ok"):
        install = status.get("install")
        install_text = f"\nInstall: {install}" if install else ""
        return (
            "Video Subtitle Skill 读取失败。\n\n"
            f"URL: {status.get('url') or ''}\n"
            f"Error: {status.get('error') or 'unknown'}"
            f"{install_text}"
        )
    duration = status.get("duration")
    duration_text = f"{int(duration // 60)}m {int(duration % 60)}s" if isinstance(duration, (int, float)) else "unknown"
    subtitle_status = status.get("subtitle_status") or {}
    selected = subtitle_status.get("selected") or {}
    subtitle_text = status.get("subtitle_text") or ""
    lines = [
        "Video Subtitle results",
        f"Title: {status.get('title') or 'Untitled video'}",
        f"URL: {status.get('webpage_url') or status.get('url')}",
        f"Site: {status.get('site') or 'unknown'}",
        f"Uploader: {status.get('uploader') or 'unknown'}",
        f"Duration: {duration_text}",
    ]
    if status.get("description"):
        lines.append(f"Description: {status.get('description')}")
    if selected:
        lines.append(f"Subtitle: {selected.get('source')} / {selected.get('lang')} / {selected.get('ext')}")
    else:
        lines.append(
            "Subtitle: No subtitle URL found. "
            f"Available subtitles={status.get('subtitles_available') or []}; "
            f"auto={status.get('automatic_captions_available') or []}"
        )
    if subtitle_status.get("error"):
        lines.append(f"Subtitle fetch error: {subtitle_status.get('error')}")
    lines.append("\n字幕摘录:")
    lines.append(subtitle_text[:6000] if subtitle_text else "没有提取到字幕文本；上方视频元信息仍可用于确认链接是否可读。")
    return "\n".join(lines).strip()


async def web_scraper_direct_response(request: RunRequest, skill_plan: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
    if not request.use_web_scraper_skill:
        return None
    should_call = request.force_skill_call or not request.use_auto_skill or skill_plan.get("selected_skill") == "web_scraper"
    query = clean_runtime_input_labels(request.text.strip())
    urls = extract_urls_from_text(query)
    if not should_call or not urls:
        return None
    try:
        pages = await scrape_web_pages(urls[:3])
    except Exception as exc:
        status = {"ok": False, "action": "scrape_web_pages", "urls": urls[:3], "error": str(exc)}
        return format_web_scraper_results(status), status
    status = {
        "ok": any(page.get("ok") for page in pages),
        "action": "scrape_web_pages",
        "provider": "local-http-extractor",
        "urls": urls[:3],
        "page_count": len(pages),
        "pages": pages,
    }
    return format_web_scraper_results(status), status


async def playwright_direct_response(request: RunRequest, skill_plan: dict[str, Any]) -> tuple[str, dict[str, Any], list[dict[str, Any]]] | None:
    if not request.use_playwright_skill:
        return None
    should_call = request.force_skill_call or not request.use_auto_skill or skill_plan.get("selected_skill") in {None, "playwright_browser"}
    if not should_call:
        return None
    try:
        status = await execute_playwright_browser(request)
    except Exception as exc:
        error = str(exc)
        status = {"ok": False, "action": normalize_playwright_action(request.playwright_action), "url": resolve_playwright_url(request), "error": error}
        if "Executable doesn't exist" in error or "playwright install" in error.lower() or "browser" in error.lower() and "install" in error.lower():
            status["install"] = "python -m playwright install chromium"
    return format_playwright_result(status), status, status.get("files", [])


def normalize_playwright_action(action: str | None) -> str:
    value = (action or "").strip().lower().replace("-", "_")
    return value if value in {"ui_check", "extract", "screenshot"} else "ui_check"


def resolve_playwright_url(request: RunRequest) -> str:
    value = (request.playwright_url or "").strip()
    if not value:
        urls = extract_urls_from_text(request.text)
        value = urls[0] if urls else ""
    if not value:
        return ""
    if value.startswith("localhost") or value.startswith("127.0.0.1") or value.startswith("[::1]"):
        return f"http://{value}"
    if re.match(r"^[a-z][a-z0-9+.-]*://", value, flags=re.I) or re.match(r"^(data|file|about):", value, flags=re.I):
        return value
    return f"https://{value}"


def playwright_selectors(request: RunRequest) -> list[str]:
    raw = request.playwright_selector or ""
    return [item.strip() for item in re.split(r"[,;\n]+", raw) if item.strip()][:20]


async def execute_playwright_browser(request: RunRequest) -> dict[str, Any]:
    target_url = resolve_playwright_url(request)
    if not target_url:
        return {"ok": False, "action": normalize_playwright_action(request.playwright_action), "url": "", "error": "No target URL provided. Fill Target URL or include a URL in the text input."}
    try:
        from playwright.async_api import async_playwright
    except Exception as exc:
        return {"ok": False, "action": normalize_playwright_action(request.playwright_action), "url": target_url, "error": f"Python Playwright is not installed: {exc}", "install": "python -m pip install playwright && python -m playwright install chromium"}

    action = normalize_playwright_action(request.playwright_action)
    console_errors: list[str] = []
    page_errors: list[str] = []
    files: list[dict[str, Any]] = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda exc: page_errors.append(str(exc)))
        response = await page.goto(target_url, wait_until="domcontentloaded", timeout=30_000)
        try:
            await page.wait_for_load_state("networkidle", timeout=5_000)
        except Exception:
            pass
        title = await page.title()
        body_text = await page.locator("body").inner_text(timeout=5_000) if await page.locator("body").count() else ""
        selector_results = await playwright_selector_results(page, playwright_selectors(request))
        stats = await page.evaluate(
            """() => ({
                buttons: document.querySelectorAll('button').length,
                inputs: document.querySelectorAll('input, textarea, select').length,
                links: document.querySelectorAll('a[href]').length,
                forms: document.querySelectorAll('form').length,
                modules: document.querySelectorAll('.module').length
            })"""
        )
        if request.playwright_save_screenshot or action == "screenshot":
            screenshot = USER_OUTPUTS_DIR / "playwright" / f"playwright-{datetime.now().strftime('%Y%m%d-%H%M%S')}.png"
            screenshot.parent.mkdir(parents=True, exist_ok=True)
            await page.screenshot(path=str(screenshot), full_page=True)
            files.append(output_file_info(screenshot, "png", "image/png"))
        current_url = page.url
        await browser.close()
    return {
        "ok": True,
        "action": action,
        "url": target_url,
        "final_url": current_url,
        "http_status": response.status if response else None,
        "title": title,
        "visible_text_characters": len(body_text),
        "visible_text_preview": summarize_text(body_text, 3000),
        "stats": stats,
        "selector_results": selector_results,
        "console_errors": console_errors[:20],
        "page_errors": page_errors[:20],
        "files": files,
    }


async def playwright_selector_results(page: Any, selectors: list[str]) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    for selector in selectors:
        try:
            locator = page.locator(selector)
            count = await locator.count()
            visible = await locator.first.is_visible(timeout=1000) if count else False
            text = ""
            if visible:
                try:
                    text = await locator.first.inner_text(timeout=1000)
                except Exception:
                    text = ""
            results.append({"selector": selector, "count": count, "visible": visible, "text_preview": summarize_text(text, 300)})
        except Exception as exc:
            results.append({"selector": selector, "count": 0, "visible": False, "error": str(exc)})
    return results


def format_playwright_result(status: dict[str, Any]) -> str:
    if not status.get("ok"):
        install = status.get("install")
        install_text = f"\nInstall: {install}" if install else ""
        return (
            "Playwright Browser Skill failed.\n\n"
            f"URL: {status.get('url') or ''}\n"
            f"Action: {status.get('action') or 'ui_check'}\n"
            f"Error: {status.get('error') or 'unknown'}"
            f"{install_text}"
        )
    files = status.get("files") or []
    selectors = status.get("selector_results") or []
    selector_lines = [
        f"- {item.get('selector')}: count={item.get('count')}, visible={item.get('visible')}"
        for item in selectors
    ] or ["- none"]
    stats = status.get("stats") or {}
    lines = [
        "Playwright Browser Skill results",
        f"Action: {status.get('action')}",
        f"URL: {status.get('url')}",
        f"Final URL: {status.get('final_url')}",
        f"HTTP status: {status.get('http_status')}",
        f"Title: {status.get('title') or 'Untitled page'}",
        f"Visible text characters: {status.get('visible_text_characters')}",
        f"Controls: buttons={stats.get('buttons', 0)}, inputs={stats.get('inputs', 0)}, links={stats.get('links', 0)}, forms={stats.get('forms', 0)}, modules={stats.get('modules', 0)}",
        f"Console errors: {len(status.get('console_errors') or [])}",
        f"Page errors: {len(status.get('page_errors') or [])}",
        "Selector checks:",
        *selector_lines,
    ]
    if files:
        lines.append("Files:")
        lines.extend(f"- {file.get('name')} ({file.get('url')})" for file in files)
    if status.get("visible_text_preview") and status.get("action") != "screenshot":
        lines.extend(["", "Visible text preview:", status.get("visible_text_preview")])
    return "\n".join(lines).strip()


async def scrape_web_pages(urls: list[str]) -> list[dict[str, Any]]:
    headers = {
        "User-Agent": "Mozilla/5.0 UIAgentV6 Web Scraper Skill",
        "Accept": "text/html,application/xhtml+xml,text/plain,application/json",
    }
    pages: list[dict[str, Any]] = []
    async with httpx.AsyncClient(timeout=30, follow_redirects=True, headers=headers) as client:
        for url in urls:
            try:
                response = await client.get(url)
                response.raise_for_status()
                content_type = response.headers.get("content-type", "")
                text = response.text
                if "text/html" in content_type or text.lstrip().startswith("<"):
                    pages.append({"ok": True, "url": str(response.url), "content_type": content_type, **extract_structured_web_page(text, str(response.url))})
                elif "json" in content_type:
                    pages.append({"ok": True, "url": str(response.url), "content_type": content_type, "title": "JSON response", "text": summarize_text(text, 4000), "links": [], "images": [], "headings": [], "json_ld": []})
                else:
                    pages.append({"ok": True, "url": str(response.url), "content_type": content_type, "title": "Plain text response", "text": summarize_text(text, 4000), "links": [], "images": [], "headings": [], "json_ld": []})
            except Exception as exc:
                pages.append({"ok": False, "url": url, "error": str(exc)})
    return pages


def extract_structured_web_page(page: str, base_url: str) -> dict[str, Any]:
    basic = extract_web_page_content(page)
    links = extract_page_links(page, base_url)
    images = extract_page_images(page, base_url)
    json_ld = extract_json_ld_blocks(page)
    canonical = extract_link_rel(page, "canonical", base_url)
    return {
        **basic,
        "canonical": canonical,
        "links": links[:40],
        "link_count": len(links),
        "images": images[:30],
        "image_count": len(images),
        "json_ld": json_ld[:5],
        "json_ld_count": len(json_ld),
    }


def extract_page_links(page: str, base_url: str) -> list[dict[str, str]]:
    links: list[dict[str, str]] = []
    for href, label in re.findall(r"<a\b[^>]*href=[\"']([^\"']+)[\"'][^>]*>(.*?)</a>", page, flags=re.I | re.S):
        url = absolutize_url(html.unescape(href), base_url)
        if not url or url.startswith(("mailto:", "javascript:", "tel:")):
            continue
        text = clean_html_text(label)
        if not any(item["url"] == url for item in links):
            links.append({"url": url, "text": text[:160]})
    return links


def extract_page_images(page: str, base_url: str) -> list[dict[str, str]]:
    images: list[dict[str, str]] = []
    for attrs in re.findall(r"<img\b([^>]+)>", page, flags=re.I | re.S):
        src_match = re.search(r"\b(?:src|data-src|data-original)=[\"']([^\"']+)[\"']", attrs, flags=re.I)
        if not src_match:
            continue
        src = absolutize_url(html.unescape(src_match.group(1)), base_url)
        if not src:
            continue
        alt_match = re.search(r"\balt=[\"']([^\"']*)[\"']", attrs, flags=re.I)
        alt = clean_html_text(alt_match.group(1)) if alt_match else ""
        if not any(item["url"] == src for item in images):
            images.append({"url": src, "alt": alt[:160]})
    return images


def extract_json_ld_blocks(page: str) -> list[dict[str, Any]]:
    blocks: list[dict[str, Any]] = []
    for raw in re.findall(r"<script[^>]+type=[\"']application/ld\+json[\"'][^>]*>(.*?)</script>", page, flags=re.I | re.S):
        text = html.unescape(raw).strip()
        if not text:
            continue
        try:
            data = json.loads(text)
        except json.JSONDecodeError:
            blocks.append({"type": "invalid", "preview": summarize_text(text, 500)})
            continue
        items = data if isinstance(data, list) else [data]
        for item in items[:5]:
            if isinstance(item, dict):
                blocks.append({
                    "type": item.get("@type") or "unknown",
                    "name": summarize_text(str(item.get("name") or item.get("headline") or ""), 180),
                })
    return blocks


def extract_link_rel(page: str, rel: str, base_url: str) -> str:
    pattern = rf"<link\b[^>]*rel=[\"'][^\"']*\b{re.escape(rel)}\b[^\"']*[\"'][^>]*>"
    match = re.search(pattern, page, flags=re.I | re.S)
    if not match:
        return ""
    href_match = re.search(r"\bhref=[\"']([^\"']+)[\"']", match.group(0), flags=re.I)
    return absolutize_url(html.unescape(href_match.group(1)), base_url) if href_match else ""


def absolutize_url(url: str, base_url: str) -> str:
    from urllib.parse import urljoin

    value = (url or "").strip()
    if not value or value.startswith("#"):
        return ""
    return urljoin(base_url, value)


def format_web_scraper_results(status: dict[str, Any]) -> str:
    if not status.get("ok"):
        return (
            "Web Scraper Skill 抓取失败。\n\n"
            f"URLs: {', '.join(status.get('urls') or [])}\n"
            f"Error: {status.get('error') or 'unknown'}"
        )
    lines = ["Web Scraper results"]
    for index, page in enumerate(status.get("pages") or [], start=1):
        if not page.get("ok"):
            lines.append(f"\n{index}. 抓取失败\nURL: {page.get('url')}\nError: {page.get('error')}")
            continue
        headings = page.get("headings") or []
        links = page.get("links") or []
        images = page.get("images") or []
        json_ld = page.get("json_ld") or []
        text = page.get("text") or ""
        lines.append(
            f"\n{index}. {page.get('title') or 'Untitled page'}\n"
            f"URL: {page.get('url')}\n"
            f"Canonical: {page.get('canonical') or 'none'}\n"
            f"Content-Type: {page.get('content_type') or 'unknown'}\n"
            f"Description: {page.get('description') or 'No meta description'}\n"
            f"Headings: {', '.join(headings[:10]) if headings else 'No headings'}\n"
            f"Links: {page.get('link_count', len(links))} total\n"
            f"Images: {page.get('image_count', len(images))} total\n"
            f"JSON-LD: {page.get('json_ld_count', len(json_ld))} blocks\n\n"
            f"正文摘录:\n{text[:2500] if text else 'No readable text extracted.'}"
        )
        if links:
            lines.append("\nTop links:")
            for link in links[:8]:
                lines.append(f"- {link.get('text') or 'link'}: {link.get('url')}")
        if images:
            lines.append("\nTop images:")
            for image in images[:5]:
                lines.append(f"- {image.get('alt') or 'image'}: {image.get('url')}")
        if json_ld:
            lines.append("\nStructured data:")
            for item in json_ld[:5]:
                lines.append(f"- {item.get('type')}: {item.get('name') or ''}")
    return "\n".join(lines).strip()


async def web_search_direct_response(config: LlmConfig, request: RunRequest, skill_plan: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
    if not request.use_web_search_skill:
        return None
    should_call = request.force_skill_call or not request.use_auto_skill or skill_plan.get("selected_skill") == "web_search"
    query = web_search_query_from_request(request)
    if not should_call or not query:
        return None
    urls = extract_urls_from_text(query)
    if urls:
        try:
            pages = await fetch_web_pages(urls[:3])
        except Exception as exc:
            status = {
                "ok": False,
                "action": "fetch_url",
                "query": query,
                "urls": urls[:3],
                "provider": "direct-url-fetch",
                "citations": [],
                "error": str(exc),
            }
            return format_web_page_results([], status), status
        citations = web_page_citations_from_pages(pages)
        status = {
            "ok": any(page.get("ok") for page in pages),
            "action": "fetch_url",
            "query": query,
            "urls": urls[:3],
            "provider": "direct-url-fetch",
            "pages": pages,
            "citations": citations,
        }
        return format_web_page_results(pages, status), status
    results, status = await configured_web_search(config, query, limit=5)
    status["citations"] = web_search_citations_from_results(results, status.get("provider") or "")
    return format_web_search_results(query, results, status), status


async def configured_web_search(config: LlmConfig, query: str, limit: int = 5) -> tuple[list[dict[str, str]], dict[str, Any]]:
    requested = normalize_web_search_provider(config.web_search_provider)
    providers = web_search_provider_order(config, requested)
    last_error = ""
    for provider in providers:
        try:
            if provider == "google":
                if not (config.web_search_google_api_key and config.web_search_google_cx):
                    last_error = "Google Custom Search requires API key and CX."
                    continue
                results = await google_custom_search(config, query, limit)
                return results, {
                    "ok": bool(results),
                    "query": query,
                    "provider": "google-custom-search",
                    "provider_requested": requested,
                    "result_count": len(results),
                    "results": results,
                }
            if provider == "bing":
                if not config.web_search_bing_api_key:
                    last_error = "Bing Web Search requires API key."
                    continue
                results = await bing_web_search(config, query, limit)
                return results, {
                    "ok": bool(results),
                    "query": query,
                    "provider": "bing-web-search",
                    "provider_requested": requested,
                    "result_count": len(results),
                    "results": results,
                }
            results = await duckduckgo_html_search(query, limit=limit)
            return results, {
                "ok": bool(results),
                "query": query,
                "provider": "duckduckgo-html",
                "provider_requested": requested,
                "result_count": len(results),
                "results": results,
            }
        except Exception as exc:
            last_error = str(exc)
            if requested != "auto":
                break
    return [], {
        "ok": False,
        "query": query,
        "provider": requested,
        "provider_requested": requested,
        "result_count": 0,
        "results": [],
        "error": last_error or "No configured web search provider is available.",
    }


def web_search_provider_order(config: LlmConfig, requested: str) -> list[str]:
    if requested == "auto":
        providers: list[str] = []
        if config.web_search_google_api_key and config.web_search_google_cx:
            providers.append("google")
        if config.web_search_bing_api_key:
            providers.append("bing")
        providers.append("duckduckgo")
        return providers
    return [requested]


async def google_custom_search(config: LlmConfig, query: str, limit: int = 5) -> list[dict[str, str]]:
    params = {
        "key": config.web_search_google_api_key,
        "cx": config.web_search_google_cx,
        "q": query,
        "num": max(1, min(limit, 10)),
    }
    async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
        response = await client.get("https://www.googleapis.com/customsearch/v1", params=params)
        response.raise_for_status()
    payload = response.json()
    results: list[dict[str, str]] = []
    for item in payload.get("items") or []:
        title = str(item.get("title") or "").strip()
        url = str(item.get("link") or "").strip()
        snippet = str(item.get("snippet") or "").strip()
        if title and url:
            results.append({"title": title, "url": url, "snippet": snippet})
        if len(results) >= limit:
            break
    return results


async def bing_web_search(config: LlmConfig, query: str, limit: int = 5) -> list[dict[str, str]]:
    headers = {"Ocp-Apim-Subscription-Key": config.web_search_bing_api_key}
    params = {"q": query, "count": max(1, min(limit, 10)), "responseFilter": "Webpages"}
    async with httpx.AsyncClient(timeout=20, follow_redirects=True, headers=headers) as client:
        response = await client.get("https://api.bing.microsoft.com/v7.0/search", params=params)
        response.raise_for_status()
    payload = response.json()
    results: list[dict[str, str]] = []
    for item in ((payload.get("webPages") or {}).get("value") or []):
        title = str(item.get("name") or "").strip()
        url = str(item.get("url") or "").strip()
        snippet = str(item.get("snippet") or "").strip()
        if title and url:
            results.append({"title": title, "url": url, "snippet": snippet})
        if len(results) >= limit:
            break
    return results


def web_search_citations_from_results(results: list[dict[str, str]], provider: str) -> list[dict[str, str]]:
    citations: list[dict[str, str]] = []
    for index, result in enumerate(results, start=1):
        citations.append({
            "id": f"S{index}",
            "type": "web_search",
            "provider": provider,
            "title": result.get("title", ""),
            "source": result.get("url", ""),
            "url": result.get("url", ""),
            "preview": result.get("snippet", ""),
        })
    return citations


def web_page_citations_from_pages(pages: list[dict[str, Any]]) -> list[dict[str, str]]:
    citations: list[dict[str, str]] = []
    for index, page in enumerate(pages, start=1):
        if not page.get("ok"):
            continue
        citations.append({
            "id": f"S{index}",
            "type": "web_page",
            "provider": "direct-url-fetch",
            "title": str(page.get("title") or "Untitled page"),
            "source": str(page.get("url") or ""),
            "url": str(page.get("url") or ""),
            "preview": str(page.get("description") or page.get("text") or "")[:500],
        })
    return citations


def web_search_query_from_request(request: RunRequest) -> str:
    text = clean_runtime_input_labels(request.text.strip())
    text = re.sub(r"^\s*(请|帮我|麻烦)?\s*(联网|搜索|查一下|搜一下|web search|search)\s*[:：]?\s*", "", text, flags=re.I)
    return text[:500].strip()


def clean_runtime_input_labels(text: str) -> str:
    lines: list[str] = []
    for line in text.splitlines():
        value = line.strip()
        if re.fullmatch(r"\[[^\]]{1,80}\]", value):
            continue
        if value.startswith("当前 Runtime 对话输入:") or value.startswith("上游 Runtime 输出:"):
            continue
        lines.append(line)
    return "\n".join(lines).strip()


def extract_urls_from_text(text: str) -> list[str]:
    urls: list[str] = []
    for match in re.findall(r"https?://[^\s<>'\"，。；、)）]+", text):
        value = match.rstrip(".,;:!?)]}）】")
        if value and value not in urls:
            urls.append(value)
    return urls


async def fetch_web_pages(urls: list[str]) -> list[dict[str, Any]]:
    headers = {
        "User-Agent": "Mozilla/5.0 UIAgentV6 Web Search Skill",
        "Accept": "text/html,application/xhtml+xml,text/plain",
    }
    pages: list[dict[str, Any]] = []
    async with httpx.AsyncClient(timeout=25, follow_redirects=True, headers=headers) as client:
        for url in urls:
            try:
                response = await client.get(url)
                response.raise_for_status()
                content_type = response.headers.get("content-type", "")
                if "text/html" not in content_type and "text/plain" not in content_type and not response.text.strip().startswith("<"):
                    pages.append({"ok": False, "url": url, "content_type": content_type, "error": "URL did not return readable text/html content."})
                    continue
                pages.append({"ok": True, "url": str(response.url), "content_type": content_type, **extract_web_page_content(response.text)})
            except Exception as exc:
                pages.append({"ok": False, "url": url, "error": str(exc)})
    return pages


def extract_web_page_content(page: str) -> dict[str, Any]:
    title_match = re.search(r"<title[^>]*>(.*?)</title>", page, flags=re.I | re.S)
    title = clean_html_text(title_match.group(1)) if title_match else ""
    desc_match = re.search(r'<meta[^>]+(?:name|property)=["\'](?:description|og:description)["\'][^>]+content=["\']([^"\']+)["\']', page, flags=re.I | re.S)
    if not desc_match:
        desc_match = re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:name|property)=["\'](?:description|og:description)["\']', page, flags=re.I | re.S)
    description = clean_html_text(desc_match.group(1)) if desc_match else ""
    body = re.sub(r"<(script|style|noscript|svg|canvas|iframe|form|nav|footer|header)[^>]*>.*?</\1>", " ", page, flags=re.I | re.S)
    headings = [clean_html_text(item) for item in re.findall(r"<h[1-3][^>]*>(.*?)</h[1-3]>", body, flags=re.I | re.S)]
    paragraphs = [clean_html_text(item) for item in re.findall(r"<p[^>]*>(.*?)</p>", body, flags=re.I | re.S)]
    if not paragraphs:
        body_text = clean_html_text(body)
        paragraphs = [part.strip() for part in re.split(r"(?<=[。！？.!?])\s+", body_text) if len(part.strip()) > 30]
    useful_paragraphs = [paragraph for paragraph in paragraphs if len(paragraph) >= 20][:12]
    text = "\n".join(useful_paragraphs)
    return {
        "title": title,
        "description": description,
        "headings": [item for item in headings if item][:12],
        "text": text[:6000],
        "text_length": len(text),
    }


async def duckduckgo_html_search(query: str, limit: int = 5) -> list[dict[str, str]]:
    url = f"https://duckduckgo.com/html/?q={quote_plus(query)}"
    headers = {
        "User-Agent": "Mozilla/5.0 UIAgentV6 Web Search Skill",
        "Accept": "text/html,application/xhtml+xml",
    }
    async with httpx.AsyncClient(timeout=20, follow_redirects=True, headers=headers) as client:
        response = await client.get(url)
        response.raise_for_status()
    return parse_duckduckgo_results(response.text, limit=limit)


def parse_duckduckgo_results(page: str, limit: int = 5) -> list[dict[str, str]]:
    results: list[dict[str, str]] = []
    blocks = re.findall(r'<div[^>]+class="[^"]*\bresult\b[^"]*"[^>]*>(.*?)</div>\s*</div>', page, flags=re.I | re.S)
    if not blocks:
        blocks = page.split('<div class="result')
    for block in blocks:
        link_match = re.search(r'<a[^>]+class="[^"]*\bresult__a\b[^"]*"[^>]+href="([^"]+)"[^>]*>(.*?)</a>', block, flags=re.I | re.S)
        if not link_match:
            continue
        raw_url = html.unescape(link_match.group(1))
        title = clean_html_text(link_match.group(2))
        snippet_match = re.search(r'<a[^>]+class="[^"]*\bresult__snippet\b[^"]*"[^>]*>(.*?)</a>|<div[^>]+class="[^"]*\bresult__snippet\b[^"]*"[^>]*>(.*?)</div>', block, flags=re.I | re.S)
        snippet = clean_html_text(next((part for part in (snippet_match.groups() if snippet_match else []) if part), ""))
        result_url = normalize_duckduckgo_url(raw_url)
        if title and result_url and not any(item["url"] == result_url for item in results):
            results.append({"title": title, "url": result_url, "snippet": snippet})
        if len(results) >= limit:
            break
    return results


def normalize_duckduckgo_url(raw_url: str) -> str:
    value = html.unescape(raw_url or "").strip()
    if not value:
        return ""
    if value.startswith("//"):
        value = "https:" + value
    parsed = urlparse(value)
    if "duckduckgo.com" in parsed.netloc and parsed.path.startswith("/l/"):
        target = parse_qs(parsed.query).get("uddg", [""])[0]
        return unquote(target) if target else value
    return value


def clean_html_text(value: str) -> str:
    text = re.sub(r"<[^>]+>", " ", value or "")
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def format_web_search_results(query: str, results: list[dict[str, str]], status: dict[str, Any]) -> str:
    if not results:
        error = status.get("error")
        suffix = f"\n\nError: {error}" if error else ""
        return f"Web Search 没有找到可用结果。\n\nQuery: {query}{suffix}"
    provider = status.get("provider") or "web-search"
    lines = [f"Web Search results for: {query}", f"Provider: {provider}", "\nSource cards:"]
    for index, result in enumerate(results, start=1):
        source_id = f"S{index}"
        lines.append(
            f"\n[{source_id}] {result.get('title', '').strip()}\n"
            f"URL: {result.get('url', '').strip()}\n"
            f"摘要: {result.get('snippet', '').strip() or '搜索结果页未提供摘要；这不是网页没有内容。'}"
        )
    return "\n".join(lines).strip()


def format_web_page_results(pages: list[dict[str, Any]], status: dict[str, Any]) -> str:
    if not pages:
        return f"Web Search 无法读取网页。\n\nURL: {', '.join(status.get('urls') or [])}\nError: {status.get('error') or 'unknown'}"
    lines = ["Web Page Fetch results", "\nSource cards:"]
    for index, page in enumerate(pages, start=1):
        if not page.get("ok"):
            lines.append(
                f"\n{index}. 读取失败\n"
                f"URL: {page.get('url', '')}\n"
                f"Error: {page.get('error', '')}"
            )
            continue
        headings = page.get("headings") or []
        text = (page.get("text") or "").strip()
        source_id = f"S{index}"
        lines.append(
            f"\n[{source_id}] {page.get('title') or 'Untitled page'}\n"
            f"URL: {page.get('url', '')}\n"
            f"Description: {page.get('description') or 'No meta description'}\n"
            f"Headings: {', '.join(headings[:8]) if headings else 'No clear headings'}\n\n"
            f"主要内容摘录:\n{text[:3000] if text else '没有从 HTML 中提取到可读正文，可能是 JS 渲染页面或反爬限制。'}"
        )
    return "\n".join(lines).strip()


def demo_readiness_direct_response(config: LlmConfig, request: RunRequest) -> tuple[str, dict[str, Any]] | None:
    if not request.use_demo_readiness_skill:
        return None
    checks = demo_readiness_checks(config)
    status_order = {"fail": 0, "warn": 1, "pass": 2}
    overall = "pass" if all(check["status"] == "pass" for check in checks) else "warn" if all(check["status"] != "fail" for check in checks) else "fail"
    lines = [
        "Demo Readiness Skill report",
        f"Overall: {overall.upper()}",
        "",
        "| Status | Check | Details | Next Action |",
        "| --- | --- | --- | --- |",
    ]
    for check in sorted(checks, key=lambda item: status_order.get(item["status"], 0)):
        lines.append(f"| {check['status'].upper()} | {check['name']} | {check['details']} | {check['next_action']} |")
    status = {
        "ok": True,
        "overall": overall,
        "check_count": len(checks),
        "checks": checks,
    }
    return "\n".join(lines), status


def demo_readiness_checks(config: LlmConfig) -> list[dict[str, str]]:
    local_ready = bool(config.api_url and (not local_auth_required(config) or config.bearer_token))
    google_ready = bool(config.google_api_key)
    web_provider = normalize_web_search_provider(config.web_search_provider)
    google_search_ready = bool(config.web_search_google_api_key and config.web_search_google_cx)
    bing_ready = bool(config.web_search_bing_api_key)
    web_ready = web_provider == "duckduckgo" or (web_provider == "auto") or (web_provider == "google" and google_search_ready) or (web_provider == "bing" and bing_ready)
    history_ready = USER_HISTORY_DIR.exists() and USER_HISTORY_RUNS_DIR.exists()
    checks = [
        readiness_check("Local LLM", "pass" if local_ready else "warn", f"{config.local_interface} · {config.api_url or 'no api url'} · default={config.default_model}", "Configure API URL/token or connect Google LLM."),
        readiness_check("Google LLM", "pass" if google_ready else "warn", f"default={config.google_default_model} · key_configured={google_ready}", "Add Google API key when cloud model demos are needed."),
        readiness_check("Web Research Provider", "pass" if web_ready else "fail", f"provider={web_provider} · google={google_search_ready} · bing={bing_ready}", "Use DuckDuckGo/Auto or add the required Google CX/API key or Bing key."),
        readiness_check("Knowledge Base", "pass" if knowledge_base_ready(config) else "warn", f"path={knowledge_base_path(config)} · files={count_files(knowledge_base_path(config))}", "Create the folder or upload knowledge files in Settings."),
        readiness_check("MySQL Skill", "pass" if mysql_ready(config) else "warn", f"{config.mysql_host or 'missing-host'}:{config.mysql_port}/{config.mysql_database or 'missing-db'} · missing={','.join(mysql_missing_fields(config)) or 'none'}", "Complete MySQL Settings and use Test MySQL."),
        readiness_check("History Skill", "pass" if history_ready else "fail", f"path={USER_HISTORY_DIR}", "Ensure docs/history and docs/history/runs exist."),
        readiness_check("Slack Output", "pass" if slack_ready(config) else "warn", f"webhook={bool(config.slack_webhook_url)} · bot_channel={bool(config.slack_bot_token and config.slack_channel)}", "Add webhook or bot token/channel before Slack demos."),
        readiness_check("User Data Boundary", "pass" if USER_DOCS_DIR.exists() and USER_KNOWLEDGE_DIR.exists() and USER_UPLOADS_DIR.exists() else "fail", f"docs={USER_DOCS_DIR} · config={CONFIG_DIR}", "Keep user files under docs/ and config metadata under config/."),
        readiness_check("Static UI Assets", "pass" if (ROOT / "static" / "app.js").exists() and (ROOT / "static" / "styles.css").exists() else "fail", "static/app.js and static/styles.css", "Restore missing static assets."),
        readiness_check("Document Write Skill", "pass", f"allowed_root={USER_DOCS_DIR} · supported=.txt,.md,.xlsx", "Run a small write smoke before demo if document editing is shown."),
        readiness_check("File Export Skill", "pass", f"allowed_root={USER_OUTPUTS_DIR} · supported=.xlsx,.csv,.docx,.txt,.pdf", "Connect File Export and Save File Output before deliverable export demos."),
        readiness_check("Chart Skill", "pass" if charting_available() else "warn", f"matplotlib={charting_available()} · outputs={USER_OUTPUTS_DIR / 'charts'}", "Install matplotlib with `python -m pip install matplotlib` before chart demos."),
        readiness_check("Playwright Browser Skill", "pass" if playwright_available() else "warn", f"python_playwright={playwright_available()} · screenshots={USER_OUTPUTS_DIR / 'playwright'}", "Install with `python -m pip install playwright` and `python -m playwright install chromium` if browser execution fails."),
    ]
    return checks


def readiness_check(name: str, status: str, details: str, next_action: str) -> dict[str, str]:
    return {
        "name": name,
        "status": status,
        "details": str(details).replace("|", "/"),
        "next_action": str(next_action).replace("|", "/"),
    }


def document_write_direct_response(request: RunRequest, skill_plan: dict[str, Any]) -> tuple[str, dict[str, Any]] | None:
    if not request.use_document_write_skill:
        return None
    should_call = request.force_skill_call or not request.use_auto_skill or skill_plan.get("selected_skill") == "document_write"
    if not should_call:
        return None
    try:
        operation = resolve_document_write_operation(request)
        status = execute_document_write(operation)
        return format_document_write_result(status), status
    except Exception as exc:
        status = {"ok": False, "action": request.document_action or "write", "path": request.document_path or "", "error": str(exc)}
        return format_document_write_result(status), status


def file_export_direct_response(request: RunRequest, skill_plan: dict[str, Any]) -> tuple[str, dict[str, Any], list[dict[str, Any]]] | None:
    if not request.use_file_export_skill:
        return None
    requested_provider = (request.provider or "").strip().lower().replace("_", "-")
    if requested_provider != "file-export":
        return None
    should_call = request.force_skill_call or not request.use_auto_skill or skill_plan.get("selected_skill") in {None, "file_export"}
    if not should_call:
        return None
    text = clean_runtime_input_labels(request.text.strip())
    status = execute_file_export(request, text)
    return format_file_export_result(status), status, status.get("files", [])


def append_file_export_trace(request: RunRequest, trace: list[dict[str, Any]], output_text: str) -> list[dict[str, Any]]:
    if not request.use_file_export_skill:
        return []
    status = execute_file_export(request, output_text)
    files = status.get("files", []) if status.get("ok") else []
    trace.append(runtime_step("File Export Execute", "completed" if status.get("ok") else "blocked", {"format": status.get("format"), "path": status.get("path")}, status))
    trace.append(runtime_step("Save File Output", "ready" if files else "blocked", {"connected": any("file-output" in str(module) for module in request.connected_modules)}, {"files": files, "file_count": len(files)}))
    return files


def chart_direct_response(request: RunRequest, skill_plan: dict[str, Any]) -> tuple[str, dict[str, Any], list[dict[str, Any]]] | None:
    if not request.use_chart_skill:
        return None
    if request.use_mysql_skill and mysql_text_mentions_database(request.text):
        return None
    should_call = request.force_skill_call or not request.use_auto_skill or skill_plan.get("selected_skill") in {None, "chart"}
    if not should_call:
        return None
    try:
        status = execute_chart_skill(request)
        return format_chart_result(status), status, status.get("files", []) if status.get("ok") else []
    except Exception as exc:
        status = {"ok": False, "chart_type": normalize_chart_type(request.chart_type), "path": request.chart_file_path, "error": str(exc)}
        return format_chart_result(status), status, []


def request_wants_chart_output(request: RunRequest) -> bool:
    if request.use_chart_skill:
        return True
    has_image_output = any("image-output" in str(module) or "image-out" in str(module) for module in request.connected_modules)
    return has_image_output and text_wants_chart(request.text)


def text_wants_chart(text: str) -> bool:
    value = text.lower()
    terms = (
        "chart",
        "plot",
        "graph",
        "histogram",
        "histigram",
        "bar chart",
        "line chart",
        "scatter",
        "pie chart",
        "visualize",
        "visualization",
        "画图",
        "绘图",
        "图表",
        "柱状图",
        "条形图",
        "折线图",
        "散点图",
        "直方图",
        "饼图",
        "可视化",
    )
    return any(term in value for term in terms)


def chart_request_from_runtime_output(request: RunRequest, output_text: str, source_status: dict[str, Any]) -> RunRequest:
    chart_path = request.chart_file_path.strip()
    if not chart_path:
        source = safe_filename(str(source_status.get("table") or source_status.get("action") or "runtime"), "runtime")
        chart_path = f"{source}-chart.png"
    title = request.chart_title.strip()
    if not title:
        table = source_status.get("table")
        title = f"{table} chart" if table else "Runtime chart"
    return request.model_copy(update={
        "text": output_text,
        "chart_file_path": chart_path,
        "chart_title": title,
        "use_chart_skill": True,
    })


def chart_image_urls(files: list[dict[str, Any]]) -> list[str]:
    return [str(file.get("url")) for file in files if file.get("url")]


def execute_chart_skill(request: RunRequest) -> dict[str, Any]:
    if not charting_available():
        return {"ok": False, "chart_type": normalize_chart_type(request.chart_type), "path": request.chart_file_path, "error": "matplotlib is not installed. Run `python -m pip install matplotlib`."}
    source_text = chart_source_text(request)
    if not source_text.strip():
        return {"ok": False, "chart_type": normalize_chart_type(request.chart_type), "path": request.chart_file_path, "error": "Chart Skill needs numeric or CSV-like text from an input module or uploaded file."}
    dataset = parse_chart_dataset(source_text)
    chart_type = choose_chart_type(request.chart_type, dataset)
    target = safe_chart_file_path(request.chart_file_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    render_chart_png(target, dataset, chart_type, request.chart_title.strip() or inferred_chart_title(source_text, chart_type))
    file_info = output_file_info(target, "png", "image/png")
    return {
        "ok": True,
        "chart_type": chart_type,
        "path": str(target),
        "files": [file_info],
        "bytes": file_info["bytes"],
        "data_points": len(dataset.get("values") or dataset.get("y") or []),
        "series": dataset.get("series_name") or "value",
        "source": dataset.get("source") or "text",
    }


def chart_source_text(request: RunRequest) -> str:
    parts = [clean_runtime_input_labels(request.text.strip())]
    if request.file and request.file.text.strip():
        parts.append(request.file.text.strip())
    return "\n\n".join(part for part in parts if part).strip()


def normalize_chart_type(value: str | None) -> str:
    raw = (value or "auto").strip().lower().replace("_", "-")
    aliases = {
        "hist": "histogram",
        "histigram": "histogram",
        "column": "bar",
        "columns": "bar",
        "bar-chart": "bar",
        "line-chart": "line",
        "scatterplot": "scatter",
        "scatter-plot": "scatter",
        "pie-chart": "pie",
    }
    normalized = aliases.get(raw, raw)
    return normalized if normalized in {"auto", "bar", "line", "scatter", "histogram", "pie"} else "auto"


def choose_chart_type(requested: str, dataset: dict[str, Any]) -> str:
    normalized = normalize_chart_type(requested)
    if normalized != "auto":
        return normalized
    labels = dataset.get("labels") or []
    x_values = dataset.get("x_numeric") or []
    y_values = dataset.get("y") or []
    if not labels and len(dataset.get("values") or []) >= 8:
        return "histogram"
    if x_values and y_values and len(x_values) == len(y_values):
        return "line" if x_values == sorted(x_values) else "scatter"
    if labels and len(labels) <= 12:
        return "bar"
    if labels and len(labels) <= 24:
        return "line"
    return "histogram"


def parse_chart_dataset(text: str) -> dict[str, Any]:
    rows = parse_chart_rows(text)
    if rows:
        return chart_dataset_from_rows(rows)
    values = [float(match) for match in re.findall(r"[-+]?(?:\d+\.\d+|\d+)", text)]
    if not values:
        raise ValueError("No numeric values were found for charting.")
    return {"source": "numbers", "values": values, "y": values, "labels": [str(index) for index in range(1, len(values) + 1)], "series_name": "Value"}


def parse_chart_rows(text: str) -> list[list[str]]:
    cleaned_lines = [line.strip() for line in text.splitlines() if line.strip()]
    if not cleaned_lines:
        return []
    code_block = re.search(r"```(?:csv|tsv|text)?\s*(.*?)```", text, flags=re.DOTALL | re.IGNORECASE)
    if code_block:
        cleaned_lines = [line.strip() for line in code_block.group(1).splitlines() if line.strip()]
    candidates_by_delimiter: list[tuple[str, list[str]]] = []
    for delimiter in [",", "\t", "|", ";"]:
        lines = [line for line in cleaned_lines if line.count(delimiter) >= 1]
        if len(lines) >= 2:
            candidates_by_delimiter.append((delimiter, lines))
    if not candidates_by_delimiter:
        return []
    delimiter, lines = max(candidates_by_delimiter, key=lambda item: len(item[1]))
    rows: list[list[str]] = []
    for line in lines[:200]:
        if delimiter == "|" and re.fullmatch(r"[\s|:-]+", line):
            continue
        if delimiter == "|":
            cells = [cell.strip() for cell in line.strip("|").split("|")]
        else:
            cells = next(csv.reader([line], delimiter=delimiter))
            cells = [cell.strip() for cell in cells]
        cells = [cell for cell in cells if cell != ""]
        if len(cells) >= 2:
            rows.append(cells)
    return rows


def chart_dataset_from_rows(rows: list[list[str]]) -> dict[str, Any]:
    header = rows[0]
    data_rows = rows[1:] if chart_row_has_header(rows) else rows
    if not data_rows:
        raise ValueError("Chart table contains no data rows.")
    column_count = max(len(row) for row in data_rows)
    columns: list[list[str]] = []
    for index in range(column_count):
        columns.append([row[index].strip() if index < len(row) else "" for row in data_rows])
    numeric_columns: list[tuple[int, list[float]]] = []
    for index, column in enumerate(columns):
        numeric = [parse_float_or_none(value) for value in column]
        valid = [value for value in numeric if value is not None]
        if len(valid) >= max(1, int(len(column) * 0.6)):
            numeric_columns.append((index, [value if value is not None else 0.0 for value in numeric]))
    if not numeric_columns:
        raise ValueError("Chart table needs at least one mostly numeric column.")
    has_header = chart_row_has_header(rows)
    y_index, y_values = preferred_chart_y_column(header if has_header else [], numeric_columns)
    first_numeric_index, first_numeric_values = numeric_columns[0]
    label_index = next((index for index in range(column_count) if index not in {y_index}), 0)
    labels = [value or str(i + 1) for i, value in enumerate(columns[label_index])]
    first_numeric_header = header[first_numeric_index].strip().lower() if has_header and first_numeric_index < len(header) else ""
    x_numeric = first_numeric_values if first_numeric_index != y_index and not chart_header_is_identifier(first_numeric_header) else []
    series_name = header[y_index] if has_header and y_index < len(header) else "Value"
    return {
        "source": "table",
        "headers": header if has_header else [],
        "labels": labels,
        "values": y_values,
        "y": y_values,
        "x_numeric": x_numeric,
        "series_name": series_name,
    }


def chart_header_is_identifier(header: str) -> bool:
    tokens = [token for token in re.split(r"[^a-z0-9]+|_", header.lower()) if token]
    return header == "id" or header.endswith("_id") or tokens[-1:] == ["id"]


def preferred_chart_y_column(headers: list[str], numeric_columns: list[tuple[int, list[float]]]) -> tuple[int, list[float]]:
    if len(numeric_columns) == 1:
        return numeric_columns[0]
    preferred_terms = (
        "amount",
        "value",
        "total",
        "balance",
        "price",
        "cost",
        "revenue",
        "sales",
        "profit",
        "count",
        "score",
        "metric",
        "金额",
        "数值",
        "总额",
        "余额",
        "价格",
        "收入",
        "销量",
        "数量",
    )
    for index, values in numeric_columns:
        header = headers[index].strip().lower() if index < len(headers) else ""
        tokens = [token for token in re.split(r"[^a-z0-9]+|_", header) if token]
        if any((term.isascii() and (term == header or term in tokens)) or (not term.isascii() and term in header) for term in preferred_terms):
            return index, values
    return numeric_columns[-1]


def chart_row_has_header(rows: list[list[str]]) -> bool:
    if len(rows) < 2:
        return False
    first_numeric = sum(1 for value in rows[0] if parse_float_or_none(value) is not None)
    second_numeric = sum(1 for value in rows[1] if parse_float_or_none(value) is not None)
    return first_numeric < second_numeric


def parse_float_or_none(value: str) -> float | None:
    raw = value.strip().replace(",", "")
    raw = re.sub(r"[%$￥元]+$", "", raw)
    raw = raw.strip()
    if not raw:
        return None
    try:
        return float(raw)
    except ValueError:
        return None


def safe_chart_file_path(raw_path: str) -> Path:
    value = (raw_path or "").strip().strip("'\"").replace("\\", "/")
    for prefix in ("docs/outputs/charts/", "outputs/charts/", "charts/", "docs/outputs/", "outputs/"):
        if value.startswith(prefix):
            value = value[len(prefix):]
            break
    if not value:
        value = f"chart-{datetime.now().strftime('%Y%m%d-%H%M%S')}.png"
    filename = safe_filename(Path(value).name, "chart.png")
    path = Path(filename)
    if path.suffix.lower() != ".png":
        path = path.with_suffix(".png")
    target = (USER_OUTPUTS_DIR / "charts" / path.name).resolve()
    charts_root = (USER_OUTPUTS_DIR / "charts").resolve()
    if target != charts_root and charts_root not in target.parents:
        raise ValueError("Chart Skill can only write PNG files under docs/outputs/charts/.")
    return unique_path(target)


def inferred_chart_title(source_text: str, chart_type: str) -> str:
    for line in source_text.splitlines():
        value = line.strip().strip("# ").strip()
        if value and len(value) <= 80 and not re.search(r"[,|\t;]", value) and len(re.findall(r"\d", value)) < 4:
            return value
    return {
        "bar": "Bar Chart",
        "line": "Line Chart",
        "scatter": "Scatter Plot",
        "histogram": "Histogram",
        "pie": "Pie Chart",
    }.get(chart_type, "Chart")


def render_chart_png(path: Path, dataset: dict[str, Any], chart_type: str, title: str) -> None:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import numpy as np

    plt.rcParams.update({
        "font.sans-serif": ["Microsoft YaHei", "SimHei", "Noto Sans CJK SC", "Arial Unicode MS", "DejaVu Sans"],
        "axes.unicode_minus": False,
        "figure.facecolor": "#f8fafc",
        "axes.facecolor": "#ffffff",
        "axes.edgecolor": "#cbd5e1",
        "axes.labelcolor": "#334155",
        "xtick.color": "#475569",
        "ytick.color": "#475569",
        "grid.color": "#e2e8f0",
        "savefig.facecolor": "#f8fafc",
        "savefig.bbox": "tight",
    })
    colors = ["#2563eb", "#14b8a6", "#f97316", "#7c3aed", "#db2777", "#65a30d", "#0891b2"]
    labels = [str(label) for label in (dataset.get("labels") or [])]
    y_values = [float(value) for value in (dataset.get("y") or dataset.get("values") or [])]
    x_numeric = [float(value) for value in (dataset.get("x_numeric") or [])]
    if chart_type == "pie":
        fig, ax = plt.subplots(figsize=(8.4, 6), dpi=180)
    else:
        fig, ax = plt.subplots(figsize=(9.2, 5.4), dpi=180)
    fig.patch.set_facecolor("#f8fafc")
    ax.set_title(title, loc="left", fontsize=17, fontweight="bold", color="#0f172a", pad=16)
    ax.text(0, 1.02, f"{dataset.get('series_name') or 'Value'} · {len(y_values)} data points", transform=ax.transAxes, color="#64748b", fontsize=9)

    if chart_type == "histogram":
        values = [float(value) for value in (dataset.get("values") or y_values)]
        bins = min(24, max(6, int(np.sqrt(max(1, len(values))) * 1.6)))
        ax.hist(values, bins=bins, color=colors[0], alpha=0.84, edgecolor="#ffffff", linewidth=1.2)
        ax.set_xlabel(dataset.get("series_name") or "Value")
        ax.set_ylabel("Count")
    elif chart_type == "scatter":
        x_values = x_numeric if len(x_numeric) == len(y_values) else list(range(1, len(y_values) + 1))
        ax.scatter(x_values, y_values, s=64, color=colors[1], alpha=0.86, edgecolor="#ffffff", linewidth=0.9)
        if len(x_values) >= 3:
            trend = np.polyfit(x_values, y_values, 1)
            trendline = np.poly1d(trend)
            ax.plot(x_values, trendline(x_values), color=colors[3], linewidth=2.4, alpha=0.72)
        ax.set_xlabel("X")
        ax.set_ylabel(dataset.get("series_name") or "Value")
    elif chart_type == "line":
        x_values = x_numeric if len(x_numeric) == len(y_values) else list(range(1, len(y_values) + 1))
        ax.plot(x_values, y_values, color=colors[0], linewidth=3, marker="o", markersize=5, markerfacecolor="#ffffff", markeredgewidth=2)
        ax.fill_between(x_values, y_values, min(y_values) if y_values else 0, color=colors[0], alpha=0.10)
        if labels and not x_numeric and len(labels) <= 18:
            ax.set_xticks(x_values)
            ax.set_xticklabels(labels, rotation=30, ha="right")
        ax.set_ylabel(dataset.get("series_name") or "Value")
    elif chart_type == "pie":
        values = [max(0.0, value) for value in y_values]
        if not any(values):
            values = [abs(value) for value in y_values]
        labels = labels[:len(values)] or [str(index) for index in range(1, len(values) + 1)]
        ax.pie(values, labels=labels, autopct="%1.1f%%", startangle=90, colors=colors, wedgeprops={"linewidth": 1, "edgecolor": "#ffffff"}, textprops={"color": "#334155", "fontsize": 9})
        ax.axis("equal")
    else:
        if not labels:
            labels = [str(index) for index in range(1, len(y_values) + 1)]
        display_count = min(len(y_values), 28)
        labels = labels[:display_count]
        values = y_values[:display_count]
        bars = ax.bar(labels, values, color=[colors[index % len(colors)] for index in range(display_count)], alpha=0.88, edgecolor="#ffffff", linewidth=1.0)
        ax.set_ylabel(dataset.get("series_name") or "Value")
        if display_count > 8:
            ax.tick_params(axis="x", labelrotation=32)
            for label in ax.get_xticklabels():
                label.set_ha("right")
        for bar in bars[:16]:
            height = bar.get_height()
            ax.annotate(f"{height:g}", xy=(bar.get_x() + bar.get_width() / 2, height), xytext=(0, 4), textcoords="offset points", ha="center", va="bottom", fontsize=8, color="#334155")

    if chart_type != "pie":
        ax.grid(True, axis="y", linestyle="-", linewidth=0.8, alpha=0.9)
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)
    fig.text(0.015, 0.015, "Generated by UIAgentV6 Chart Skill", fontsize=8, color="#94a3b8")
    fig.tight_layout(pad=2)
    fig.savefig(path, dpi=180)
    plt.close(fig)


def format_chart_result(status: dict[str, Any]) -> str:
    if not status.get("ok"):
        return "\n".join([
            "Chart Skill blocked.",
            f"Type: {status.get('chart_type')}",
            f"Path: {status.get('path')}",
            f"Error: {status.get('error')}",
        ])
    file_info = (status.get("files") or [{}])[0]
    return "\n".join([
        "Chart Skill completed.",
        f"Type: {status.get('chart_type')}",
        f"Data points: {status.get('data_points')}",
        f"Path: {file_info.get('path')}",
        f"Download: {file_info.get('url')}",
        f"Bytes: {file_info.get('bytes')}",
    ])


def execute_file_export(request: RunRequest, output_text: str) -> dict[str, Any]:
    text = output_text.strip()
    if not text:
        return {"ok": False, "format": normalize_export_format(request.export_file_format), "path": request.export_file_path, "error": "No Runtime text output is available to export."}
    export_format = normalize_export_format(request.export_file_format or infer_export_format(request.export_file_path))
    target = safe_output_file_path(request.export_file_path, export_format)
    target.parent.mkdir(parents=True, exist_ok=True)
    if export_format == "txt":
        target.write_text(text, encoding="utf-8")
        mime_type = "text/plain"
    elif export_format == "csv":
        write_csv_export(target, text)
        mime_type = "text/csv"
    elif export_format == "xlsx":
        write_simple_xlsx(target, rows_for_tabular_export(text), "Output")
        mime_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    elif export_format == "docx":
        write_simple_docx(target, text)
        mime_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    elif export_format == "pdf":
        write_simple_pdf(target, text)
        mime_type = "application/pdf"
    else:
        raise ValueError(f"Unsupported export format: {export_format}")
    file_info = output_file_info(target, export_format, mime_type)
    return {"ok": True, "format": export_format, "path": str(target), "files": [file_info], "bytes": file_info["bytes"]}


def format_file_export_result(status: dict[str, Any]) -> str:
    if not status.get("ok"):
        return f"File Export Skill blocked.\n\nFormat: {status.get('format')}\nPath: {status.get('path')}\nError: {status.get('error')}"
    file_info = (status.get("files") or [{}])[0]
    return "\n".join([
        "File Export Skill completed.",
        f"Format: {status.get('format')}",
        f"Path: {file_info.get('path')}",
        f"Download: {file_info.get('url')}",
        f"Bytes: {file_info.get('bytes')}",
    ])


def normalize_export_format(value: str | None) -> str:
    raw = (value or "").strip().lower().lstrip(".")
    aliases = {
        "excel": "xlsx",
        "xls": "xlsx",
        "word": "docx",
        "doc": "docx",
        "text": "txt",
    }
    normalized = aliases.get(raw, raw)
    return normalized if normalized in {"xlsx", "csv", "docx", "txt", "pdf"} else "txt"


def infer_export_format(path: str) -> str:
    suffix = Path(path or "").suffix.lower().lstrip(".")
    return normalize_export_format(suffix or "txt")


def safe_output_file_path(raw_path: str, export_format: str) -> Path:
    extension = "." + normalize_export_format(export_format)
    value = (raw_path or "").strip().strip("'\"").replace("\\", "/")
    if value.startswith("docs/outputs/"):
        value = value[len("docs/outputs/"):]
    elif value.startswith("outputs/"):
        value = value[len("outputs/"):]
    if not value:
        value = f"runtime-output-{datetime.now().strftime('%Y%m%d-%H%M%S')}{extension}"
    path = Path(value)
    if path.suffix.lower() != extension:
        path = path.with_suffix(extension)
    path = Path(safe_filename(str(path), f"runtime-output{extension}"))
    target = (USER_OUTPUTS_DIR / path).resolve()
    outputs_root = USER_OUTPUTS_DIR.resolve()
    if target != outputs_root and outputs_root not in target.parents:
        raise ValueError("File Export Skill can only write under docs/outputs/.")
    return unique_path(target)


def output_file_info(path: Path, export_format: str, mime_type: str) -> dict[str, Any]:
    relative = path.resolve().relative_to(USER_OUTPUTS_DIR.resolve()).as_posix()
    return {
        "name": path.name,
        "format": export_format,
        "mime_type": mime_type,
        "path": str(path),
        "url": f"/outputs/{relative}",
        "bytes": path.stat().st_size,
    }


def rows_for_tabular_export(text: str) -> list[list[Any]]:
    parsed = parse_excel_rows(text)
    if parsed and len(parsed) > 1:
        return parsed
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if not lines:
        return [["Output"], [text]]
    return [["Line", "Text"], *[[index, line] for index, line in enumerate(lines, start=1)]]


def write_csv_export(path: Path, text: str) -> None:
    rows = rows_for_tabular_export(text)
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerows(rows)


def resolve_document_write_operation(request: RunRequest) -> dict[str, Any]:
    text = clean_runtime_input_labels(request.text.strip())
    path = (request.document_path or extract_document_path(text) or "").strip()
    if not path:
        raise ValueError("Document Write Skill requires a target path under docs/, for example docs/outputs/demo.md.")
    target = safe_user_document_path(path)
    suffix = target.suffix.lower()
    if suffix not in {".txt", ".md", ".xlsx"}:
        raise ValueError("Only .txt, .md, and .xlsx files are supported.")
    action = normalize_document_action(request.document_action or infer_document_action(text, suffix, bool(request.document_excel_cell)))
    content = request.document_content if request.document_content.strip() else extract_document_content(text)
    return {
        "action": action,
        "target": target,
        "suffix": suffix,
        "content": content,
        "sheet": request.document_sheet.strip() or "Sheet1",
        "excel_rows": request.document_excel_rows.strip() or extract_excel_rows_text(text),
        "excel_cell": (request.document_excel_cell.strip() or extract_excel_cell(text)).upper(),
        "excel_value": request.document_excel_value if request.document_excel_value.strip() else extract_excel_value(text),
    }


def execute_document_write(operation: dict[str, Any]) -> dict[str, Any]:
    target: Path = operation["target"]
    action = operation["action"]
    suffix = operation["suffix"]
    target.parent.mkdir(parents=True, exist_ok=True)
    if suffix in {".txt", ".md"}:
        content = operation["content"]
        if not content and action in {"write", "overwrite", "append"}:
            raise ValueError("Text/Markdown write requires content.")
        if action == "append":
            if target.exists() and target.stat().st_size > 0:
                with target.open("a", encoding="utf-8") as handle:
                    handle.write("\n")
                    handle.write(content)
            else:
                target.write_text(content, encoding="utf-8")
        else:
            target.write_text(content, encoding="utf-8")
        return {"ok": True, "action": action, "path": str(target), "bytes": target.stat().st_size, "extension": suffix}
    rows = parse_excel_rows(operation["excel_rows"] or operation["content"])
    if action in {"write", "overwrite"}:
        if not rows:
            raise ValueError("Excel write requires rows. Use CSV lines or JSON array rows.")
        write_simple_xlsx(target, rows, operation["sheet"])
    elif action == "append":
        existing = read_simple_xlsx(target) if target.exists() else []
        if not rows:
            raise ValueError("Excel append requires at least one row.")
        write_simple_xlsx(target, [*existing, *rows], operation["sheet"])
    elif action == "update_cell":
        cell = operation["excel_cell"]
        if not re.fullmatch(r"[A-Z]{1,3}[1-9][0-9]{0,6}", cell):
            raise ValueError("Excel update_cell requires a cell such as B2.")
        existing = read_simple_xlsx(target) if target.exists() else []
        set_grid_cell(existing, cell, operation["excel_value"])
        write_simple_xlsx(target, existing, operation["sheet"])
    else:
        raise ValueError(f"Unsupported document action: {action}")
    return {"ok": True, "action": action, "path": str(target), "rows": len(read_simple_xlsx(target)), "extension": suffix}


def format_document_write_result(status: dict[str, Any]) -> str:
    if not status.get("ok"):
        return f"Document Write Skill blocked.\n\nAction: {status.get('action')}\nPath: {status.get('path')}\nError: {status.get('error')}"
    lines = [
        "Document Write Skill completed.",
        f"Action: {status.get('action')}",
        f"Path: {status.get('path')}",
        f"Extension: {status.get('extension')}",
    ]
    if "rows" in status:
        lines.append(f"Rows: {status.get('rows')}")
    if "bytes" in status:
        lines.append(f"Bytes: {status.get('bytes')}")
    return "\n".join(lines)


def safe_user_document_path(raw_path: str) -> Path:
    value = raw_path.strip().strip("'\"")
    value = value.replace("\\", "/")
    if value.startswith("docs/"):
        value = value[5:]
    path = (USER_DOCS_DIR / value).resolve()
    docs_root = USER_DOCS_DIR.resolve()
    if path != docs_root and docs_root not in path.parents:
        raise ValueError("Document Write Skill can only write under docs/.")
    return path


def extract_document_path(text: str) -> str:
    patterns = [
        r"(docs/[^\s'\"，。；:：]+?\.(?:txt|md|xlsx))",
        r"([A-Za-z0-9._/-]+?\.(?:txt|md|xlsx))",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, flags=re.I)
        if match:
            return match.group(1)
    return ""


def normalize_document_action(value: str) -> str:
    action = (value or "").strip().lower().replace("-", "_")
    if action in {"create", "save", "write"}:
        return "write"
    if action in {"replace", "overwrite", "update"}:
        return "overwrite"
    if action in {"append", "add"}:
        return "append"
    if action in {"cell", "set_cell", "update_cell"}:
        return "update_cell"
    return "write"


def infer_document_action(text: str, suffix: str, has_cell: bool) -> str:
    lowered = text.lower()
    if suffix == ".xlsx" and (has_cell or re.search(r"\b[A-Z]{1,3}[1-9][0-9]{0,6}\b", text)):
        return "update_cell"
    if any(term in lowered for term in ("append", "追加", "添加到")):
        return "append"
    if any(term in lowered for term in ("overwrite", "replace", "覆盖", "替换", "修改", "更改")):
        return "overwrite"
    return "write"


def extract_document_content(text: str) -> str:
    match = re.search(r"(?:内容|content)\s*[:：]\s*(.+)", text, flags=re.I | re.S)
    if match:
        return match.group(1).strip()
    lines = [line for line in text.splitlines() if not re.search(r"\.(txt|md|xlsx)\b", line, flags=re.I)]
    return "\n".join(lines).strip()


def extract_excel_rows_text(text: str) -> str:
    match = re.search(r"(?:rows|表格|数据)\s*[:：]\s*(.+)", text, flags=re.I | re.S)
    return match.group(1).strip() if match else ""


def extract_excel_cell(text: str) -> str:
    match = re.search(r"\b([A-Z]{1,3}[1-9][0-9]{0,6})\b", text, flags=re.I)
    return match.group(1) if match else ""


def extract_excel_value(text: str) -> str:
    patterns = [
        r"(?:改成|设置为|set\s+to|value\s*[:：])\s*([^\n，。；]+)",
        r"\b[A-Z]{1,3}[1-9][0-9]{0,6}\b\s*(?:=|为|to)\s*([^\n，。；]+)",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, flags=re.I)
        if match:
            return match.group(1).strip().strip("'\"")
    return ""


def parse_excel_rows(raw: str) -> list[list[Any]]:
    text = (raw or "").strip()
    if not text:
        return []
    try:
        parsed = json.loads(text)
        if isinstance(parsed, list):
            if parsed and all(isinstance(row, dict) for row in parsed):
                headers = list(dict.fromkeys(key for row in parsed for key in row.keys()))
                return [headers, *[[row.get(header, "") for header in headers] for row in parsed]]
            if all(isinstance(row, list) for row in parsed):
                return parsed
    except Exception:
        pass
    rows: list[list[Any]] = []
    for line in text.splitlines():
        value = line.strip()
        if not value:
            continue
        delimiter = "\t" if "\t" in value else ","
        rows.append([cell.strip() for cell in value.split(delimiter)])
    return rows


def write_simple_xlsx(path: Path, rows: list[list[Any]], sheet_name: str = "Sheet1") -> None:
    normalized_rows = [[str(cell) for cell in row] for row in rows]
    sheet_xml = build_xlsx_sheet_xml(normalized_rows)
    files = {
        "[Content_Types].xml": """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>""",
        "_rels/.rels": """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>""",
        "xl/workbook.xml": f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="{xml_escape(sheet_name[:31] or 'Sheet1')}" sheetId="1" r:id="rId1"/></sheets></workbook>""",
        "xl/_rels/workbook.xml.rels": """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>""",
        "xl/worksheets/sheet1.xml": sheet_xml,
        "docProps/core.xml": f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>UIAgent V6</dc:creator><cp:lastModifiedBy>UIAgent V6</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">{datetime.now(timezone.utc).isoformat()}</dcterms:created></cp:coreProperties>""",
        "docProps/app.xml": """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>UIAgent V6</Application></Properties>""",
    }
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, content in files.items():
            archive.writestr(name, content)


def build_xlsx_sheet_xml(rows: list[list[str]]) -> str:
    row_xml: list[str] = []
    for row_index, row in enumerate(rows, start=1):
        cells = []
        for column_index, value in enumerate(row, start=1):
            ref = f"{column_letters(column_index)}{row_index}"
            cells.append(f'<c r="{ref}" t="inlineStr"><is><t>{xml_escape(value)}</t></is></c>')
        row_xml.append(f'<row r="{row_index}">{"".join(cells)}</row>')
    return f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>{"".join(row_xml)}</sheetData></worksheet>'


def read_simple_xlsx(path: Path) -> list[list[str]]:
    if not path.exists():
        return []
    with zipfile.ZipFile(path) as archive:
        shared_strings = xlsx_shared_strings(archive)
        sheet_names = [name for name in archive.namelist() if name.startswith("xl/worksheets/sheet") and name.endswith(".xml")]
        if not sheet_names:
            return []
        root = ET.fromstring(archive.read(sheet_names[0]))
    rows: list[list[str]] = []
    for row in root.iter():
        if not row.tag.endswith("}row"):
            continue
        values: list[str] = []
        for cell in [child for child in row if child.tag.endswith("}c")]:
            ref = cell.attrib.get("r", "")
            column = column_index_from_cell(ref) if ref else len(values) + 1
            while len(values) < column - 1:
                values.append("")
            values.append(xlsx_cell_value(cell, shared_strings))
        rows.append(values)
    return rows


def write_simple_docx(path: Path, text: str) -> None:
    paragraphs = [paragraph.strip() for paragraph in re.split(r"\n{2,}", text.strip()) if paragraph.strip()]
    if not paragraphs:
        paragraphs = [text.strip()]
    body = "".join(
        "<w:p><w:r><w:t xml:space=\"preserve\">" + xml_escape(paragraph).replace("\n", "</w:t></w:r></w:p><w:p><w:r><w:t xml:space=\"preserve\">") + "</w:t></w:r></w:p>"
        for paragraph in paragraphs
    )
    files = {
        "[Content_Types].xml": """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>""",
        "_rels/.rels": """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>""",
        "word/document.xml": f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>{body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>""",
        "docProps/core.xml": f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>UIAgent V6</dc:creator><cp:lastModifiedBy>UIAgent V6</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">{datetime.now(timezone.utc).isoformat()}</dcterms:created></cp:coreProperties>""",
        "docProps/app.xml": """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>UIAgent V6</Application></Properties>""",
    }
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, content in files.items():
            archive.writestr(name, content)


def write_simple_pdf(path: Path, text: str) -> None:
    lines = wrap_pdf_lines(text)
    pages = [lines[index:index + 44] for index in range(0, len(lines), 44)] or [[""]]
    objects: list[bytes] = []

    def add_object(content: str | bytes) -> int:
        data = content if isinstance(content, bytes) else content.encode("latin-1")
        objects.append(data)
        return len(objects)

    catalog_id = add_object("PLACEHOLDER")
    pages_id = add_object("PLACEHOLDER")
    font_descriptor_id = add_object("<< /Type /FontDescriptor /FontName /STSong-Light /Flags 6 /FontBBox [0 -200 1000 900] /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 880 /StemV 80 >>")
    cid_font_id = add_object(f"<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 2 >> /FontDescriptor {font_descriptor_id} 0 R >>")
    font_id = add_object(f"<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [{cid_font_id} 0 R] >>")
    page_ids: list[int] = []
    for page_lines in pages:
        stream = build_pdf_text_stream(page_lines)
        content_id = add_object(f"<< /Length {len(stream)} >>\nstream\n".encode("latin-1") + stream + b"\nendstream")
        page_id = add_object(f"<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 {font_id} 0 R >> >> /Contents {content_id} 0 R >>")
        page_ids.append(page_id)
    objects[catalog_id - 1] = f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("latin-1")
    kids = " ".join(f"{page_id} 0 R" for page_id in page_ids)
    objects[pages_id - 1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("latin-1")

    output = io.BytesIO()
    output.write(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0]
    for index, content in enumerate(objects, start=1):
        offsets.append(output.tell())
        output.write(f"{index} 0 obj\n".encode("latin-1"))
        output.write(content)
        output.write(b"\nendobj\n")
    xref_offset = output.tell()
    output.write(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    output.write(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        output.write(f"{offset:010d} 00000 n \n".encode("latin-1"))
    output.write(f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("latin-1"))
    path.write_bytes(output.getvalue())


def build_pdf_text_stream(lines: list[str]) -> bytes:
    chunks = ["BT", "/F1 11 Tf", "15 TL", "50 750 Td"]
    for index, line in enumerate(lines):
        if index:
            chunks.append("T*")
        chunks.append(f"<{line.encode('utf-16-be', errors='replace').hex()}> Tj")
    chunks.append("ET")
    return "\n".join(chunks).encode("latin-1")


def wrap_pdf_lines(text: str, width: int = 72) -> list[str]:
    lines: list[str] = []
    for raw_line in text.splitlines() or [""]:
        line = raw_line.strip()
        if not line:
            lines.append("")
            continue
        while len(line) > width:
            lines.append(line[:width])
            line = line[width:]
        lines.append(line)
    return lines[:220]


def set_grid_cell(rows: list[list[Any]], cell: str, value: Any) -> None:
    row_index = int(re.search(r"\d+", cell).group(0)) - 1
    column_index = column_index_from_cell(cell) - 1
    while len(rows) <= row_index:
        rows.append([])
    while len(rows[row_index]) <= column_index:
        rows[row_index].append("")
    rows[row_index][column_index] = value


def column_letters(index: int) -> str:
    letters = ""
    while index:
        index, remainder = divmod(index - 1, 26)
        letters = chr(65 + remainder) + letters
    return letters


def column_index_from_cell(cell: str) -> int:
    letters = re.match(r"[A-Z]+", cell.upper())
    if not letters:
        return 1
    index = 0
    for char in letters.group(0):
        index = index * 26 + (ord(char) - 64)
    return index


def xml_escape(value: Any) -> str:
    return html.escape(str(value), quote=True)


def normalize_workflow_id(workflow_id: Any) -> str:
    value = str(workflow_id or "").strip()
    value = re.sub(r"[^A-Za-z0-9._:-]+", "-", value).strip("-")
    return value[:120] or "default-workflow"


def safe_history_record_id(record_id: str) -> str:
    value = str(record_id or "").strip()
    if not value or len(value) > 160 or "/" in value or "\\" in value or ".." in value:
        raise HTTPException(status_code=400, detail="Invalid history record id.")
    return value


def delete_history_records(record_ids: list[str], workflow_id: str | None = None) -> list[str]:
    history_file = USER_HISTORY_DIR / "runtime_records.jsonl"
    if not history_file.exists():
        return []
    target_ids = {safe_history_record_id(record_id) for record_id in record_ids}
    target_workflow = normalize_workflow_id(workflow_id) if workflow_id else None
    kept_lines: list[str] = []
    deleted: list[str] = []
    detail_paths: list[Path] = []
    for line in history_file.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            kept_lines.append(line)
            continue
        record_id = str(record.get("id") or "")
        record_workflow = normalize_workflow_id(record.get("workflow_id"))
        should_delete = record_id in target_ids and (target_workflow is None or record_workflow == target_workflow)
        if should_delete:
            deleted.append(record_id)
            detail_paths.append(history_detail_path(record))
        else:
            kept_lines.append(json.dumps(record, ensure_ascii=False))
    history_file.write_text(("\n".join(kept_lines) + ("\n" if kept_lines else "")), encoding="utf-8")
    for path in detail_paths:
        try:
            if path.exists() and path.is_file() and path.resolve().parent == USER_HISTORY_RUNS_DIR.resolve():
                path.unlink()
        except OSError:
            pass
    return deleted


def history_detail_path(record: dict[str, Any]) -> Path:
    record_id = safe_history_record_id(str(record.get("id") or ""))
    artifact_path = str((record.get("artifacts") or {}).get("detail_path") or "")
    if artifact_path:
        candidate = Path(artifact_path)
        try:
            resolved = candidate.resolve()
            if resolved.parent == USER_HISTORY_RUNS_DIR.resolve():
                return resolved
        except OSError:
            pass
    return USER_HISTORY_RUNS_DIR / f"{record_id}.json"


def load_recent_history_records(limit: int = 50, workflow_id: str | None = None) -> list[dict[str, Any]]:
    history_file = USER_HISTORY_DIR / "runtime_records.jsonl"
    if not history_file.exists():
        return []
    workflow_id = normalize_workflow_id(workflow_id)
    lines = history_file.read_text(encoding="utf-8").splitlines()
    records: list[dict[str, Any]] = []
    for line in reversed(lines):
        if len(records) >= limit:
            break
        if not line.strip():
            continue
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            continue
        if workflow_id and normalize_workflow_id(record.get("workflow_id")) != workflow_id:
            continue
        records.append(record)
    return records


def find_history_record(record_id: str, workflow_id: str | None = None) -> dict[str, Any] | None:
    history_file = USER_HISTORY_DIR / "runtime_records.jsonl"
    if not history_file.exists():
        return None
    safe_id = safe_history_record_id(record_id)
    target_workflow = normalize_workflow_id(workflow_id) if workflow_id else None
    for line in reversed(history_file.read_text(encoding="utf-8").splitlines()):
        if not line.strip():
            continue
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            continue
        if str(record.get("id") or "") != safe_id:
            continue
        if target_workflow and normalize_workflow_id(record.get("workflow_id")) != target_workflow:
            continue
        return record
    return None


def record_runtime_history(request: RunRequest, runtime: dict[str, Any], output_text: str, status: str, history_status: dict[str, Any]) -> dict[str, Any]:
    ensure_user_data_dirs()
    record_id = f"run-{datetime.now().strftime('%Y%m%d-%H%M%S')}-{uuid4().hex[:8]}"
    workflow_id = normalize_workflow_id(request.workflow_id)
    record = {
        "id": record_id,
        "created_at": utc_now_iso(),
        "status": status,
        "workflow_id": workflow_id,
        "workflow_name": request.workflow_name or "Untitled workflow",
        "runtime_id": request.runtime_id,
        "provider": runtime.get("provider"),
        "model": runtime.get("model"),
        "connected_modules": request.connected_modules,
        "input_preview": summarize_text(history_query_text(request), 500),
        "output_preview": summarize_text(output_text, 1000),
        "history_matches": history_status.get("matched_records", 0),
        "artifacts": {"detail_path": str(USER_HISTORY_RUNS_DIR / f"{record_id}.json")},
    }
    detail = {
        **record,
        "request": sanitize_run_request(request),
        "runtime": runtime,
        "output": output_text,
    }
    (USER_HISTORY_RUNS_DIR / f"{record_id}.json").write_text(json.dumps(detail, ensure_ascii=False, indent=2), encoding="utf-8")
    with (USER_HISTORY_DIR / "runtime_records.jsonl").open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, ensure_ascii=False) + "\n")
    return record


def summarize_text(text: str, limit: int) -> str:
    compact = re.sub(r"\s+", " ", text or "").strip()
    return compact[:limit] + ("..." if len(compact) > limit else "")


def sanitize_run_request(request: RunRequest) -> dict[str, Any]:
    return {
        "text": summarize_text(request.text, 2000),
        "runtime_id": request.runtime_id,
        "workflow_id": normalize_workflow_id(request.workflow_id),
        "workflow_name": request.workflow_name,
        "connected_modules": request.connected_modules,
        "provider": request.provider,
        "model": request.model,
        "use_knowledge_base": request.use_knowledge_base,
        "use_auto_skill": request.use_auto_skill,
        "use_mysql_skill": request.use_mysql_skill,
        "use_history_skill": request.use_history_skill,
        "use_web_search_skill": request.use_web_search_skill,
        "use_web_scraper_skill": request.use_web_scraper_skill,
        "use_github_skill": request.use_github_skill,
        "use_rss_skill": request.use_rss_skill,
        "use_video_skill": request.use_video_skill,
        "history_use_context": request.history_use_context,
        "history_record_run": request.history_record_run,
        "mysql_sql": summarize_text(request.mysql_sql, 4000),
        "mysql_allow_write": request.mysql_allow_write,
        "file": file_input_summary(request.file, {"ok": True}) if request.file else None,
        "audio": audio_input_summary(request.audio),
        "image": image_input_summary(request),
    }


def persist_runtime_upload(file_input: FileInput | None) -> str | None:
    if not file_input:
        return None
    ensure_user_data_dirs()
    filename = safe_filename(file_input.name or "runtime-upload.txt")
    target = unique_path(USER_UPLOADS_DIR / filename)
    if file_input.data_url:
        _, encoded = split_data_url(file_input.data_url)
        if encoded:
            target.write_bytes(base64.b64decode(encoded))
            return str(target)
    if file_input.text:
        target.write_text(file_input.text, encoding="utf-8")
        return str(target)
    return None


def mysql_direct_response(config: LlmConfig, request: RunRequest) -> tuple[str, dict[str, Any]] | None:
    if not request.use_mysql_skill:
        return None
    sql_batch = request.mysql_sql.strip()
    text = request.text.strip()
    wants_table_list = mysql_user_wants_table_list(text)
    wants_columns = mysql_user_wants_columns(text)
    wants_table_data = mysql_user_wants_table_data(text)
    wants_databases = mysql_user_wants_databases(text)
    wants_relationships = mysql_user_wants_relationships(text)
    wants_schema_overview = mysql_user_wants_schema_overview(text)
    should_handle_mysql = request.force_skill_call or request.use_auto_skill or mysql_text_mentions_database(text)
    if not sql_batch and not should_handle_mysql:
        return None

    missing = mysql_missing_fields(config)
    if missing:
        return (
            "MySQL configuration is incomplete, so the skill cannot run a database query yet.\n\n"
            f"Configured port: {config.mysql_port}\n"
            f"Missing fields: {', '.join(missing)}\n\n"
            "Please complete Host, Database, User, and Password in API Settings -> MySQL Skill, then run again.",
            {"ok": False, "action": "show_tables", "missing_fields": missing, "port": config.mysql_port},
        )

    if sql_batch:
        try:
            results = mysql_execute_batch(config, sql_batch, allow_write=request.mysql_allow_write)
        except Exception as exc:
            return (
                "MySQL SQL batch failed.\n\n"
                f"Host: {clean_mysql_config_value(config.mysql_host)}\n"
                f"Port: {config.mysql_port}\n"
                f"Database: {clean_mysql_config_value(config.mysql_database)}\n"
                f"User: {clean_mysql_config_value(config.mysql_user)}\n"
                f"Error: {exc}",
                {"ok": False, "action": "execute_sql_batch", "error": str(exc), "port": config.mysql_port, "allow_write": request.mysql_allow_write},
            )
        return (
            format_mysql_batch_results(config, results),
            {"ok": True, "action": "execute_sql_batch", "statement_count": len(results), "port": config.mysql_port, "allow_write": request.mysql_allow_write},
        )

    if wants_databases:
        try:
            databases = mysql_show_databases(config)
        except Exception as exc:
            return (
                "MySQL database list query failed.\n\n"
                f"Host: {clean_mysql_config_value(config.mysql_host)}\n"
                f"Port: {config.mysql_port}\n"
                f"User: {clean_mysql_config_value(config.mysql_user)}\n"
                f"Error: {exc}",
                {"ok": False, "action": "show_databases", "error": str(exc), "port": config.mysql_port},
            )
        return (
            format_mysql_databases(config, databases),
            {"ok": True, "action": "show_databases", "database_count": len(databases), "port": config.mysql_port},
        )

    try:
        tables = mysql_show_tables(config)
    except Exception as exc:
        return (
            "MySQL connection or query failed.\n\n"
            f"Host: {clean_mysql_config_value(config.mysql_host)}\n"
            f"Port: {config.mysql_port}\n"
            f"Database: {clean_mysql_config_value(config.mysql_database)}\n"
            f"User: {clean_mysql_config_value(config.mysql_user)}\n"
            f"Error: {exc}",
            {"ok": False, "action": "show_tables", "error": str(exc), "port": config.mysql_port},
        )

    if wants_relationships:
        try:
            relationships = mysql_show_relationships(config)
        except Exception as exc:
            return (
                "MySQL relationship discovery failed.\n\n"
                f"Host: {clean_mysql_config_value(config.mysql_host)}\n"
                f"Port: {config.mysql_port}\n"
                f"Database: {clean_mysql_config_value(config.mysql_database)}\n"
                f"Error: {exc}",
                {"ok": False, "action": "show_relationships", "error": str(exc), "port": config.mysql_port},
            )
        return (
            format_mysql_relationships(config, relationships),
            {"ok": True, "action": "show_relationships", "relationship_count": len(relationships), "port": config.mysql_port},
        )

    if wants_schema_overview:
        try:
            overview = mysql_schema_overview(config, tables)
        except Exception as exc:
            return (
                "MySQL schema overview failed.\n\n"
                f"Host: {clean_mysql_config_value(config.mysql_host)}\n"
                f"Port: {config.mysql_port}\n"
                f"Database: {clean_mysql_config_value(config.mysql_database)}\n"
                f"Error: {exc}",
                {"ok": False, "action": "schema_overview", "error": str(exc), "port": config.mysql_port},
            )
        return (
            format_mysql_schema_overview(config, overview),
            {"ok": True, "action": "schema_overview", "table_count": len(overview), "port": config.mysql_port},
        )

    if wants_table_list:
        return (
            format_mysql_table_list(config, tables),
            {"ok": True, "action": "show_tables", "table_count": len(tables), "port": config.mysql_port},
        )

    resolved_table = mysql_resolve_table_name(text, tables)
    if resolved_table and wants_columns:
        try:
            columns = mysql_show_columns(config, resolved_table)
        except Exception as exc:
            return (
                "MySQL table schema query failed.\n\n"
                f"Host: {clean_mysql_config_value(config.mysql_host)}\n"
                f"Port: {config.mysql_port}\n"
                f"Database: {clean_mysql_config_value(config.mysql_database)}\n"
                f"Table: {resolved_table}\n"
                f"Error: {exc}",
                {"ok": False, "action": "show_columns", "table": resolved_table, "error": str(exc), "port": config.mysql_port},
            )
        return (
            format_mysql_columns(config, resolved_table, columns),
            {"ok": True, "action": "show_columns", "table": resolved_table, "column_count": len(columns), "port": config.mysql_port},
        )

    if resolved_table and (wants_table_data or not wants_table_list):
        try:
            rows = mysql_select_table_preview(config, resolved_table)
        except Exception as exc:
            return (
                "MySQL table data query failed.\n\n"
                f"Host: {clean_mysql_config_value(config.mysql_host)}\n"
                f"Port: {config.mysql_port}\n"
                f"Database: {clean_mysql_config_value(config.mysql_database)}\n"
                f"Table: {resolved_table}\n"
                f"Error: {exc}",
                {"ok": False, "action": "select_table_preview", "table": resolved_table, "error": str(exc), "port": config.mysql_port},
            )
        return (
            format_mysql_table_preview(config, resolved_table, rows),
            {"ok": True, "action": "select_table_preview", "table": resolved_table, "row_count": len(rows), "port": config.mysql_port},
        )

    if not wants_table_list and should_handle_mysql and not resolved_table and text:
        table_lines = "\n".join(f"- {table}" for table in tables) or "- No tables in the current database."
        return (
            "MySQL Skill could not resolve a table name from the request.\n\n"
            f"Host: {clean_mysql_config_value(config.mysql_host)}\n"
            f"Port: {config.mysql_port}\n"
            f"Database: {clean_mysql_config_value(config.mysql_database)}\n\n"
            "Available tables:\n"
            f"{table_lines}\n\n"
            "Use an exact table name from the list above, or ask for all tables.",
            {"ok": False, "action": "resolve_table", "available_tables": tables, "port": config.mysql_port},
        )

    return (
        format_mysql_table_list(config, tables),
        {"ok": True, "action": "show_tables", "table_count": len(tables), "port": config.mysql_port},
    )


def mysql_extract_columns_table(text: str) -> str | None:
    if mysql_user_wants_table_list(text):
        return None
    value = text.strip()
    lower = value.lower()
    wants_columns = any(term in lower for term in ("columns", "column", "cols", "fields", "schema", "describe", "desc")) or any(term in value for term in ("\u5217", "\u5b57\u6bb5", "\u8868\u7ed3\u6784", "\u6709\u4ec0\u4e48"))
    if not wants_columns:
        return None
    patterns = [
        r"(?:show\s+columns\s+from|describe|desc)\s+`?([A-Za-z_][\w]*)`?",
        r"(?:from|table)\s+`?([A-Za-z_][\w]*)`?",
        r"`([A-Za-z_][\w]*)`",
        r"([A-Za-z_][\w]*)\s*(?:\u91cc|\u8868)",
        r"([A-Za-z_][\w]*)\s*(?:columns|cols|fields|schema)",
    ]
    for pattern in patterns:
        match = re.search(pattern, value, flags=re.I)
        if match:
            return match.group(1)
    return None


def mysql_text_mentions_database(text: str) -> bool:
    value = text.lower()
    terms = (
        "mysql",
        "sql",
        "database",
        "db",
        "table",
        "tables",
        "columns",
        "column",
        "cols",
        "fields",
        "schema",
        "describe",
        "\u6570\u636e\u5e93",
        "\u6570\u636e",
        "\u8868",
        "\u8868\u683c",
        "\u56fe\u8868",
        "\u5b57\u6bb5",
        "\u5217",
    )
    return any(term in value for term in terms)


def mysql_user_wants_columns(text: str) -> bool:
    value = text.lower()
    column_terms = (
        "columns",
        "column",
        "cols",
        "fields",
        "field",
        "schema",
        "describe",
        "desc",
        "structure",
        "\u5217",
        "\u5b57\u6bb5",
        "\u8868\u7ed3\u6784",
        "\u7ed3\u6784",
    )
    return any(term in value for term in column_terms)


def mysql_user_wants_table_data(text: str) -> bool:
    value = text.lower()
    data_terms = (
        "data",
        "rows",
        "records",
        "contents",
        "content",
        "values",
        "sample",
        "preview",
        "select",
        "\u6570\u636e",
        "\u8bb0\u5f55",
        "\u5185\u5bb9",
        "\u884c",
        "\u90fd\u6709\u4ec0\u4e48",
    )
    return any(term in value for term in data_terms)


def mysql_user_wants_databases(text: str) -> bool:
    value = text.lower()
    terms = (
        "show databases",
        "list databases",
        "all databases",
        "databases",
        "schemas",
        "\u6240\u6709\u6570\u636e\u5e93",
        "\u6570\u636e\u5e93\u5217\u8868",
        "\u6709\u54ea\u4e9b\u6570\u636e\u5e93",
    )
    return any(term in value for term in terms)


def mysql_user_wants_relationships(text: str) -> bool:
    value = text.lower()
    terms = (
        "relationship",
        "relationships",
        "foreign key",
        "foreign keys",
        "references",
        "relations",
        "erd",
        "\u5173\u7cfb",
        "\u5916\u952e",
        "\u8868\u5173\u7cfb",
        "\u5173\u8054",
    )
    return any(term in value for term in terms)


def mysql_user_wants_schema_overview(text: str) -> bool:
    value = text.lower()
    terms = (
        "schema overview",
        "schema explorer",
        "database schema",
        "db schema",
        "full schema",
        "whole schema",
        "all columns",
        "all table columns",
        "\u6574\u4e2a\u5e93\u7ed3\u6784",
        "\u6570\u636e\u5e93\u7ed3\u6784",
        "\u6240\u6709\u8868\u7ed3\u6784",
        "\u6240\u6709\u5b57\u6bb5",
        "\u6574\u5e93\u7ed3\u6784",
        "\u67b6\u6784",
    )
    return any(term in value for term in terms)


def mysql_resolve_table_name(text: str, tables: list[str]) -> str | None:
    if not text or not tables:
        return None
    value = text.lower()
    by_lower = {table.lower(): table for table in tables}
    for table in sorted(tables, key=len, reverse=True):
        table_lower = table.lower()
        if re.search(rf"(?<![A-Za-z0-9_]){re.escape(table_lower)}(?![A-Za-z0-9_])", value):
            return table
    patterns = [
        r"`([A-Za-z_][\w]*)`",
        r"'([A-Za-z_][\w]*)'",
        r'"([A-Za-z_][\w]*)"',
        r"(?:from|table|into|update|describe|desc)\s+`?([A-Za-z_][\w]*)`?",
        r"([A-Za-z_][\w]*)\s*(?:table|\u8868|\u91cc|\u4e2d|\u4e2d\u7684)",
    ]
    for pattern in patterns:
        for match in re.finditer(pattern, text, flags=re.I):
            candidate = match.group(1).lower()
            if candidate in by_lower:
                return by_lower[candidate]
    return None


def mysql_user_wants_table_list(text: str) -> bool:
    value = text.lower()
    explicit_table_terms = (
        "show tables",
        "list tables",
        "all tables",
        "table list",
        "\u67e5\u770b\u8868",
        "\u6240\u6709\u8868",
        "\u8868\u5217\u8868",
        "\u6709\u54ea\u4e9b\u8868",
        "\u56fe\u8868",
    )
    mysql_terms = ("mysql", "database", "\u6570\u636e\u5e93", "db", "\u6570\u636e")
    if any(term in value for term in explicit_table_terms):
        return True
    if "tables" in value and any(term in value for term in mysql_terms):
        return True
    return "\u8868" in value and any(term in value for term in mysql_terms)


def mysql_show_tables(config: LlmConfig) -> list[str]:
    import mysql.connector

    connection = mysql.connector.connect(
        host=clean_mysql_config_value(config.mysql_host),
        port=config.mysql_port,
        database=clean_mysql_config_value(config.mysql_database),
        user=clean_mysql_config_value(config.mysql_user),
        password=config.mysql_password,
        connection_timeout=8,
    )
    try:
        cursor = connection.cursor()
        try:
            cursor.execute("SHOW TABLES")
            return [str(row[0]) for row in cursor.fetchall()]
        finally:
            cursor.close()
    finally:
        connection.close()


def mysql_show_databases(config: LlmConfig) -> list[str]:
    import mysql.connector

    connection = mysql.connector.connect(
        host=clean_mysql_config_value(config.mysql_host),
        port=config.mysql_port,
        user=clean_mysql_config_value(config.mysql_user),
        password=config.mysql_password,
        connection_timeout=8,
    )
    try:
        cursor = connection.cursor()
        try:
            cursor.execute("SHOW DATABASES")
            return [str(row[0]) for row in cursor.fetchall()]
        finally:
            cursor.close()
    finally:
        connection.close()


def mysql_show_columns(config: LlmConfig, table_name: str) -> list[dict[str, str]]:
    import mysql.connector

    connection = mysql.connector.connect(
        host=clean_mysql_config_value(config.mysql_host),
        port=config.mysql_port,
        database=clean_mysql_config_value(config.mysql_database),
        user=clean_mysql_config_value(config.mysql_user),
        password=config.mysql_password,
        connection_timeout=8,
    )
    try:
        cursor = connection.cursor(dictionary=True)
        try:
            cursor.execute(f"SHOW COLUMNS FROM {quote_mysql_identifier(table_name)}")
            return [{str(key): format_mysql_cell(value) for key, value in row.items()} for row in cursor.fetchall()]
        finally:
            cursor.close()
    finally:
        connection.close()


def mysql_schema_overview(config: LlmConfig, tables: list[str]) -> list[dict[str, Any]]:
    overview: list[dict[str, Any]] = []
    for table in tables:
        columns = mysql_show_columns(config, table)
        overview.append({"table": table, "columns": columns})
    return overview


def mysql_show_relationships(config: LlmConfig) -> list[dict[str, str]]:
    import mysql.connector

    database = clean_mysql_config_value(config.mysql_database)
    connection = mysql.connector.connect(
        host=clean_mysql_config_value(config.mysql_host),
        port=config.mysql_port,
        database=database,
        user=clean_mysql_config_value(config.mysql_user),
        password=config.mysql_password,
        connection_timeout=8,
    )
    try:
        cursor = connection.cursor(dictionary=True)
        try:
            cursor.execute(
                """
                SELECT
                  TABLE_NAME,
                  COLUMN_NAME,
                  REFERENCED_TABLE_NAME,
                  REFERENCED_COLUMN_NAME,
                  CONSTRAINT_NAME
                FROM information_schema.KEY_COLUMN_USAGE
                WHERE TABLE_SCHEMA = %s
                  AND REFERENCED_TABLE_NAME IS NOT NULL
                ORDER BY TABLE_NAME, COLUMN_NAME
                """,
                (database,),
            )
            return [{str(key): format_mysql_cell(value) for key, value in row.items()} for row in cursor.fetchall()]
        finally:
            cursor.close()
    finally:
        connection.close()


def mysql_select_table_preview(config: LlmConfig, table_name: str, limit: int = 50) -> list[dict[str, str]]:
    import mysql.connector

    safe_limit = max(1, min(limit, 200))
    connection = mysql.connector.connect(
        host=clean_mysql_config_value(config.mysql_host),
        port=config.mysql_port,
        database=clean_mysql_config_value(config.mysql_database),
        user=clean_mysql_config_value(config.mysql_user),
        password=config.mysql_password,
        connection_timeout=8,
    )
    try:
        cursor = connection.cursor(dictionary=True)
        try:
            cursor.execute(f"SELECT * FROM {quote_mysql_identifier(table_name)} LIMIT {safe_limit}")
            return [{str(key): format_mysql_cell(value) for key, value in row.items()} for row in cursor.fetchall()]
        finally:
            cursor.close()
    finally:
        connection.close()


def quote_mysql_identifier(identifier: str) -> str:
    clean = identifier.strip().strip("`")
    if not re.fullmatch(r"[A-Za-z_][\w]*", clean):
        raise ValueError(f"Invalid MySQL identifier: {identifier}")
    return f"`{clean}`"


def mysql_execute_batch(config: LlmConfig, sql_batch: str, allow_write: bool = False) -> list[dict[str, Any]]:
    statements = split_mysql_statements(sql_batch)
    if not statements:
        raise ValueError("SQL batch is empty.")
    if len(statements) > 20:
        raise ValueError("SQL batch can include at most 20 statements per run.")
    statement_modes = [mysql_statement_mode(statement, allow_write) for statement in statements]

    import mysql.connector

    connection = mysql.connector.connect(
        host=clean_mysql_config_value(config.mysql_host),
        port=config.mysql_port,
        database=clean_mysql_config_value(config.mysql_database),
        user=clean_mysql_config_value(config.mysql_user),
        password=config.mysql_password,
        connection_timeout=8,
    )
    try:
        results: list[dict[str, Any]] = []
        cursor = connection.cursor()
        try:
            for statement, mode in zip(statements, statement_modes):
                cursor.execute(statement)
                columns = [column[0] for column in cursor.description or []]
                rows = cursor.fetchmany(200) if columns else []
                results.append({
                    "statement": statement,
                    "mode": mode,
                    "columns": columns,
                    "rows": [[format_mysql_cell(cell) for cell in row] for row in rows],
                    "row_count": len(rows),
                    "affected_rows": cursor.rowcount if not columns else None,
                    "truncated": bool(columns and len(rows) == 200),
                })
            if any(mode == "write" for mode in statement_modes):
                connection.commit()
        finally:
            cursor.close()
        return results
    except Exception:
        try:
            connection.rollback()
        except Exception:
            pass
        raise
    finally:
        connection.close()


def split_mysql_statements(sql_batch: str) -> list[str]:
    statements: list[str] = []
    current: list[str] = []
    quote: str | None = None
    escaped = False
    for char in sql_batch:
        current.append(char)
        if escaped:
            escaped = False
            continue
        if char == "\\":
            escaped = True
            continue
        if quote:
            if char == quote:
                quote = None
            continue
        if char in {"'", '"', "`"}:
            quote = char
            continue
        if char == ";":
            statement = "".join(current).strip().rstrip(";").strip()
            if statement:
                statements.append(statement)
            current = []
    tail = "".join(current).strip()
    if tail:
        statements.append(tail)
    return statements


def is_readonly_mysql_statement(statement: str) -> bool:
    first = mysql_first_keyword(statement)
    return first in {"select", "show", "describe", "desc", "explain", "with"}


def is_write_mysql_statement(statement: str) -> bool:
    first = mysql_first_keyword(statement)
    return first in {"insert", "update", "delete", "replace"}


def mysql_statement_mode(statement: str, allow_write: bool) -> str:
    if is_readonly_mysql_statement(statement):
        return "read"
    if is_write_mysql_statement(statement):
        if allow_write:
            return "write"
        raise ValueError("Write SQL is disabled. Check Allow write SQL on the MySQL Skill module before running INSERT/UPDATE/DELETE/REPLACE.")
    first = mysql_first_keyword(statement) or "unknown"
    raise ValueError(f"MySQL Skill blocked '{first}'. Allowed statements: SELECT/SHOW/DESCRIBE/EXPLAIN/WITH, plus INSERT/UPDATE/DELETE/REPLACE only when Allow write SQL is enabled.")


def mysql_first_keyword(statement: str) -> str:
    normalized = re.sub(r"/\*.*?\*/", " ", statement, flags=re.S).strip().lower()
    normalized = re.sub(r"^--.*?$", " ", normalized, flags=re.M).strip()
    if not normalized:
        return ""
    return normalized.split(None, 1)[0]


def format_mysql_cell(value: Any) -> str:
    if value is None:
        return "NULL"
    return str(value)


def format_mysql_batch_results(config: LlmConfig, results: list[dict[str, Any]]) -> str:
    sections = [
        "MySQL SQL batch completed.",
        f"Host: {clean_mysql_config_value(config.mysql_host)}",
        f"Port: {config.mysql_port}",
        f"Database: {clean_mysql_config_value(config.mysql_database)}",
    ]
    for index, result in enumerate(results, start=1):
        sections.append(f"\n[{index}] {result['statement']}")
        columns = result["columns"]
        rows = result["rows"]
        if not columns:
            affected_rows = result.get("affected_rows")
            if affected_rows is None or affected_rows < 0:
                sections.append("No result set.")
            else:
                sections.append(f"Affected rows: {affected_rows}")
            continue
        sections.append(format_mysql_table(columns, rows))
        if result.get("truncated"):
            sections.append("Result truncated to first 200 rows.")
    return "\n".join(sections)


def format_mysql_columns(config: LlmConfig, table_name: str, columns: list[dict[str, str]]) -> str:
    rows = [[
        column.get("Field", ""),
        column.get("Type", ""),
        column.get("Null", ""),
        column.get("Key", ""),
        column.get("Default", ""),
        column.get("Extra", ""),
    ] for column in columns]
    return "\n".join([
        f"MySQL table columns: {table_name}",
        f"Host: {clean_mysql_config_value(config.mysql_host)}",
        f"Port: {config.mysql_port}",
        f"Database: {clean_mysql_config_value(config.mysql_database)}",
        "",
        format_mysql_table(["Field", "Type", "Null", "Key", "Default", "Extra"], rows),
    ])


def format_mysql_databases(config: LlmConfig, databases: list[str]) -> str:
    rows = [[database] for database in databases]
    return "\n".join([
        "MySQL databases:",
        f"Host: {clean_mysql_config_value(config.mysql_host)}",
        f"Port: {config.mysql_port}",
        f"User: {clean_mysql_config_value(config.mysql_user)}",
        "",
        format_mysql_table(["Database"], rows),
    ])


def format_mysql_table_list(config: LlmConfig, tables: list[str]) -> str:
    table_lines = "\n".join(f"- {table}" for table in tables) or "- No tables in the current database."
    return "\n".join([
        f"MySQL tables in {clean_mysql_config_value(config.mysql_database)}:",
        f"Host: {clean_mysql_config_value(config.mysql_host)}",
        f"Port: {config.mysql_port}",
        f"Database: {clean_mysql_config_value(config.mysql_database)}",
        "",
        table_lines,
    ])


def format_mysql_schema_overview(config: LlmConfig, overview: list[dict[str, Any]]) -> str:
    sections = [
        "MySQL schema overview:",
        f"Host: {clean_mysql_config_value(config.mysql_host)}",
        f"Port: {config.mysql_port}",
        f"Database: {clean_mysql_config_value(config.mysql_database)}",
    ]
    for table in overview:
        columns = table.get("columns", [])
        rows = [[
            column.get("Field", ""),
            column.get("Type", ""),
            column.get("Null", ""),
            column.get("Key", ""),
            column.get("Default", ""),
            column.get("Extra", ""),
        ] for column in columns]
        sections.extend([
            "",
            f"Table: {table.get('table', '')}",
            format_mysql_table(["Field", "Type", "Null", "Key", "Default", "Extra"], rows),
        ])
    return "\n".join(sections)


def format_mysql_relationships(config: LlmConfig, relationships: list[dict[str, str]]) -> str:
    if relationships:
        rows = [[
            item.get("TABLE_NAME", ""),
            item.get("COLUMN_NAME", ""),
            item.get("REFERENCED_TABLE_NAME", ""),
            item.get("REFERENCED_COLUMN_NAME", ""),
            item.get("CONSTRAINT_NAME", ""),
        ] for item in relationships]
        rendered = format_mysql_table(["Table", "Column", "References table", "References column", "Constraint"], rows)
    else:
        rendered = "- No explicit foreign key relationships found in information_schema."
    return "\n".join([
        "MySQL relationship discovery:",
        f"Host: {clean_mysql_config_value(config.mysql_host)}",
        f"Port: {config.mysql_port}",
        f"Database: {clean_mysql_config_value(config.mysql_database)}",
        "",
        rendered,
    ])


def format_mysql_table_preview(config: LlmConfig, table_name: str, rows: list[dict[str, str]]) -> str:
    if rows:
        columns = list(rows[0].keys())
        rendered = format_mysql_table(columns, [[row.get(column, "") for column in columns] for row in rows])
    else:
        rendered = "- No rows returned."
    return "\n".join([
        f"MySQL table data preview: {table_name}",
        "",
        f"Host: {clean_mysql_config_value(config.mysql_host)}",
        f"Port: {config.mysql_port}",
        f"Database: {clean_mysql_config_value(config.mysql_database)}",
        f"Rows: {len(rows)}",
        "",
        rendered,
    ])


def format_mysql_table(columns: list[str], rows: list[list[str]]) -> str:
    header = "| " + " | ".join(columns) + " |"
    separator = "| " + " | ".join("---" for _ in columns) + " |"
    body = ["| " + " | ".join(cell.replace("|", "\\|") for cell in row) + " |" for row in rows]
    return "\n".join([header, separator, *body]) if body else "\n".join([header, separator])


def retrieve_knowledge_context(config: LlmConfig, query: str) -> tuple[str, dict[str, Any]]:
    root = knowledge_base_path(config)
    if not root.exists() or not root.is_dir():
        return "", {"enabled": True, "configured": False, "path": str(root), "message": "Knowledge folder does not exist."}

    candidates: list[tuple[int, dict[str, Any]]] = []
    scanned = 0
    for path in root.rglob("*"):
        if scanned >= 300:
            break
        if not path.is_file() or path.suffix.lower() not in KNOWLEDGE_EXTENSIONS:
            continue
        scanned += 1
        text, extract_status = read_knowledge_file(path)
        if not text:
            continue
        relative_path = str(path.relative_to(root))
        for chunk in chunk_document_text(text):
            score = score_knowledge_text(query, path, chunk["text"])
            if score > 0 or len(candidates) < config.knowledge_max_files:
                candidates.append((score, {
                    "source": relative_path,
                    "chunk_index": chunk["index"],
                    "start": chunk["start"],
                    "end": chunk["end"],
                    "text": chunk["text"],
                    "extractor": extract_status.get("extractor", "text"),
                }))

    candidates.sort(key=lambda item: item[0], reverse=True)
    selected = [chunk for _, chunk in candidates[: config.knowledge_max_files]]
    for index, chunk in enumerate(selected, start=1):
        chunk["citation"] = f"K{index}"
    blocks = [
        f"[{chunk['citation']}] source={chunk['source']} chunk={chunk['chunk_index']} chars={chunk['start']}-{chunk['end']}\n{chunk['text']}"
        for chunk in selected
        if chunk.get("text", "").strip()
    ]
    return "\n\n".join(blocks)[:10000], {
        "enabled": True,
        "configured": True,
        "path": str(root),
        "scanned_files": scanned,
        "matched_files": len(selected),
        "files": sorted({chunk["source"] for chunk in selected}),
        "citations": [
            {
                "id": chunk["citation"],
                "source": chunk["source"],
                "chunk": chunk["chunk_index"],
                "chars": [chunk["start"], chunk["end"]],
                "extractor": chunk.get("extractor", "text"),
                "preview": summarize_text(chunk["text"], 280),
            }
            for chunk in selected
        ],
    }


def read_knowledge_file(path: Path) -> tuple[str, dict[str, Any]]:
    try:
        if path.suffix.lower() == ".pdf":
            try:
                from pypdf import PdfReader
            except Exception:
                return "", {"extractor": "pypdf", "extracted": False, "error": "pypdf not installed"}
            reader = PdfReader(str(path))
            text = "\n\n".join((page.extract_text() or "") for page in reader.pages[:20]).strip()[:40000]
            return text, {"extractor": "pypdf", "extracted": bool(text), "characters": len(text)}
        if path.suffix.lower() in {".docx", ".pptx", ".xlsx"}:
            text, status = extract_office_document_text(path.read_bytes(), path.suffix.lower())
            return text[:40000], status
        if path.stat().st_size > 2_000_000:
            return "", {"extractor": "text", "extracted": False, "error": "file too large"}
        text = path.read_text(encoding="utf-8", errors="replace").strip()[:40000]
        return text, {"extractor": "text", "extracted": bool(text), "characters": len(text)}
    except Exception as exc:
        return "", {"extractor": "unknown", "extracted": False, "error": str(exc)}


def chunk_document_text(text: str, chunk_size: int = 1800, overlap: int = 220) -> list[dict[str, Any]]:
    normalized = re.sub(r"\n{3,}", "\n\n", text.strip())
    if not normalized:
        return []
    chunks: list[dict[str, Any]] = []
    start = 0
    index = 1
    while start < len(normalized) and index <= 80:
        end = min(len(normalized), start + chunk_size)
        if end < len(normalized):
            boundary = max(normalized.rfind("\n\n", start, end), normalized.rfind(". ", start, end), normalized.rfind("。", start, end))
            if boundary > start + chunk_size // 2:
                end = boundary + 1
        chunk_text = normalized[start:end].strip()
        if chunk_text:
            chunks.append({"index": index, "start": start, "end": end, "text": chunk_text})
            index += 1
        if end >= len(normalized):
            break
        start = max(end - overlap, start + 1)
    return chunks


def extract_office_document_text(data: bytes, suffix: str) -> tuple[str, dict[str, Any]]:
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            if suffix == ".docx":
                text = extract_docx_text(archive)
                extractor = "docx-xml"
            elif suffix == ".pptx":
                text = extract_pptx_text(archive)
                extractor = "pptx-xml"
            elif suffix == ".xlsx":
                text = extract_xlsx_text(archive)
                extractor = "xlsx-xml"
            else:
                text = ""
                extractor = "office-xml"
    except Exception as exc:
        return "", {"extractor": "office-xml", "extracted": False, "error": str(exc)}
    text = text.strip()
    return text, {"extractor": extractor, "extracted": bool(text), "characters": len(text)}


def extract_docx_text(archive: zipfile.ZipFile) -> str:
    parts: list[str] = []
    for name in ["word/document.xml", *sorted(item for item in archive.namelist() if item.startswith("word/header") or item.startswith("word/footer"))]:
        if name not in archive.namelist():
            continue
        root = ET.fromstring(archive.read(name))
        paragraphs: list[str] = []
        for paragraph in root.iter():
            if not paragraph.tag.endswith("}p"):
                continue
            text = "".join(node.text or "" for node in paragraph.iter() if node.tag.endswith("}t")).strip()
            if text:
                paragraphs.append(text)
        parts.extend(paragraphs)
    return "\n".join(parts)


def extract_pptx_text(archive: zipfile.ZipFile) -> str:
    parts: list[str] = []
    slide_names = sorted(name for name in archive.namelist() if re.fullmatch(r"ppt/slides/slide\d+\.xml", name))
    for index, name in enumerate(slide_names, start=1):
        root = ET.fromstring(archive.read(name))
        texts = [node.text or "" for node in root.iter() if node.tag.endswith("}t") and (node.text or "").strip()]
        if texts:
            parts.append(f"Slide {index}: " + " ".join(text.strip() for text in texts))
    return "\n".join(parts)


def extract_xlsx_text(archive: zipfile.ZipFile) -> str:
    shared_strings = xlsx_shared_strings(archive)
    sheet_names = sorted(name for name in archive.namelist() if re.fullmatch(r"xl/worksheets/sheet\d+\.xml", name))
    sections: list[str] = []
    for index, name in enumerate(sheet_names, start=1):
        root = ET.fromstring(archive.read(name))
        rows: list[str] = []
        for row in root.iter():
            if not row.tag.endswith("}row"):
                continue
            values = [xlsx_cell_value(cell, shared_strings) for cell in row if cell.tag.endswith("}c")]
            values = [value for value in values if value != ""]
            if values:
                rows.append(" | ".join(values))
            if len(rows) >= 200:
                rows.append("[sheet truncated to first 200 non-empty rows]")
                break
        if rows:
            sections.append(f"Sheet {index} ({Path(name).stem}):\n" + "\n".join(rows))
    return "\n\n".join(sections)


def xlsx_shared_strings(archive: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in archive.namelist():
        return []
    root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    strings: list[str] = []
    for item in root:
        if item.tag.endswith("}si"):
            strings.append("".join(node.text or "" for node in item.iter() if node.tag.endswith("}t")))
    return strings


def xlsx_cell_value(cell: ET.Element, shared_strings: list[str]) -> str:
    cell_type = cell.attrib.get("t", "")
    if cell_type == "inlineStr":
        return "".join(node.text or "" for node in cell.iter() if node.tag.endswith("}t")).strip()
    value_node = next((node for node in cell if node.tag.endswith("}v")), None)
    raw = (value_node.text or "").strip() if value_node is not None else ""
    if cell_type == "s" and raw.isdigit():
        index = int(raw)
        return shared_strings[index] if 0 <= index < len(shared_strings) else raw
    return raw


def score_knowledge_text(query: str, path: Path, text: str) -> int:
    haystack = f"{path.name}\n{text}".lower()
    terms = [term.lower() for term in re.findall(r"[\w\u4e00-\u9fff]{2,}", query)[:30]]
    if not terms:
        return 1
    return sum(haystack.count(term) for term in terms)


async def send_slack_message(config: LlmConfig, text: str, channel: str | None = None) -> dict[str, Any]:
    message = slack_message_text(text)
    target_channel = (channel or config.slack_channel).strip()
    try:
        async with httpx.AsyncClient(timeout=min(config.timeout_seconds, 30)) as client:
            if config.slack_bot_token and target_channel:
                response = await client.post(
                    "https://slack.com/api/chat.postMessage",
                    headers={"Authorization": f"Bearer {config.slack_bot_token}", "Content-Type": "application/json"},
                    json={"channel": target_channel, "text": message},
                )
                response.raise_for_status()
                data = response.json()
                return {
                    "ok": bool(data.get("ok")),
                    "method": "bot_token",
                    "channel": data.get("channel") or target_channel,
                    "ts": data.get("ts"),
                    "message_characters": len(message),
                    "error": data.get("error"),
                }
            if config.slack_webhook_url:
                payload: dict[str, Any] = {"text": message}
                response = await client.post(config.slack_webhook_url, json=payload)
                response.raise_for_status()
                body = response.text.strip()
                ok = response.status_code < 300 and body.lower() == "ok"
                return {
                    "ok": ok,
                    "method": "incoming_webhook",
                    "channel": "webhook-configured-channel",
                    "message_characters": len(message),
                    "warning": "Incoming webhooks post to the channel configured in Slack. Use bot token + channel for per-run channel routing." if target_channel else "",
                    "error": "" if ok else body or f"HTTP {response.status_code}",
                }
    except Exception as exc:
        return {
            "ok": False,
            "method": slack_delivery_method(config, channel),
            "channel": target_channel,
            "error": redact_secret_text(str(exc), config.slack_webhook_url, config.slack_bot_token),
        }
    return {"ok": False, "method": "not_configured", "channel": target_channel, "missing_fields": slack_missing_fields(config), "error": "Slack webhook or bot token/channel is not configured."}


def redact_secret_text(text: str, *secrets: str) -> str:
    redacted = text
    for secret in secrets:
        value = (secret or "").strip()
        if value:
            redacted = redacted.replace(value, "[redacted]")
    redacted = re.sub(r"https://hooks\.slack(?:-gov)?\.com/services/[^\s\"'<>]+", "https://hooks.slack.com/services/[redacted]", redacted)
    redacted = re.sub(r"xox[abprs]-[A-Za-z0-9-]+", "xox-[redacted]", redacted)
    redacted = re.sub(r"(Authorization:\s*Bearer\s+)[^\s,;]+", r"\1[redacted]", redacted, flags=re.I)
    return redacted


def slack_message_text(text: str) -> str:
    message = text.strip() or "UIAgent Runtime completed without text output."
    if len(message) <= 3900:
        return message
    return f"{message[:3900]}\n\n[UIAgent truncated Slack message from {len(message)} characters.]"


def split_data_url(data_url: str) -> tuple[str | None, str | None]:
    if "," not in data_url:
        return None, None
    header, encoded = data_url.split(",", 1)
    mime_type = header.removeprefix("data:").replace(";base64", "") or None
    return mime_type, encoded


def audio_input_summary(audio: AudioInput | None) -> dict[str, Any]:
    if not audio:
        return {"has_audio": False}
    return {"has_audio": True, "name": audio.name, "type": audio.mime_type, "size": audio.size, "transcript_characters": len(audio.transcript)}


def image_input_summary(request: RunRequest) -> dict[str, Any]:
    if not request.image_data_url:
        return {"has_image": False}
    header = request.image_data_url.split(",", 1)[0]
    return {"has_image": True, "name": request.image_name or "uploaded image", "type": header.replace("data:", "").replace(";base64", ""), "bytes_estimate": round(len(request.image_data_url) * 0.75)}


def file_input_summary(file: FileInput | None, status: dict[str, Any]) -> dict[str, Any]:
    if not file:
        return {"has_file": False}
    return {"has_file": True, "name": file.name, "type": file.mime_type, "size": file.size, "characters": status.get("characters", len(file.text)), "extractor": status.get("extractor"), "extracted": status.get("extracted", False)}


def extract_file_text(file: FileInput | None) -> tuple[str, dict[str, Any]]:
    if not file:
        return "", {"extracted": False}
    if file.text.strip():
        text = file.text.strip()[:20000]
        return text, {"extracted": True, "extractor": "browser-text", "characters": len(text)}
    is_pdf = file.mime_type == "application/pdf" or file.name.lower().endswith(".pdf")
    if is_pdf and file.data_url:
        text = extract_pdf_text(file.data_url)
        return text, {"extracted": bool(text), "extractor": "pypdf", "characters": len(text)}
    suffix = Path(file.name).suffix.lower()
    if suffix in {".docx", ".pptx", ".xlsx"} and file.data_url:
        _, encoded = split_data_url(file.data_url)
        if encoded:
            text, status = extract_office_document_text(base64.b64decode(encoded), suffix)
            return text[:20000], status
    return "", {"extracted": False, "extractor": "none", "characters": 0}


def extract_pdf_text(data_url: str) -> str:
    try:
        from pypdf import PdfReader
    except Exception:
        return ""
    try:
        _, encoded = data_url.split(",", 1)
        reader = PdfReader(io.BytesIO(base64.b64decode(encoded)))
        pages = [(page.extract_text() or "") for page in reader.pages[:20]]
        return "\n\n".join(part for part in pages if part).strip()[:20000]
    except Exception:
        return ""


def payload_without_secret(payload: dict[str, Any]) -> dict[str, Any]:
    secret_keys = {"key", "google_api_key", "bearer_token", "slack_webhook_url", "slack_bot_token", "mysql_password"}
    return {key: value for key, value in payload.items() if key not in secret_keys}


def extract_openai_message(data: dict[str, Any]) -> str:
    choices = data.get("choices")
    if isinstance(choices, list) and choices:
        message = choices[0].get("message", {})
        content = message.get("content")
        if isinstance(content, str):
            return content
        if isinstance(content, list):
            text_parts = [item.get("text", "") for item in content if isinstance(item, dict) and item.get("type") in {"text", "output_text"}]
            return "\n".join(part for part in text_parts if part).strip()
    if isinstance(data.get("message"), str):
        return data["message"]
    return json.dumps(data, ensure_ascii=False, indent=2)


def extract_openai_images(data: dict[str, Any], output_text: str) -> list[str]:
    images: list[str] = []
    for key in ("image", "image_url", "url"):
        value = data.get(key)
        if isinstance(value, str) and is_image_reference(value):
            images.append(value)
    choices = data.get("choices")
    if isinstance(choices, list):
        for choice in choices:
            message = choice.get("message", {}) if isinstance(choice, dict) else {}
            content = message.get("content")
            if isinstance(content, list):
                for item in content:
                    if isinstance(item, dict):
                        image_url = item.get("image_url") or item.get("url")
                        if isinstance(image_url, dict):
                            image_url = image_url.get("url")
                        if isinstance(image_url, str) and is_image_reference(image_url):
                            images.append(image_url)
    for token in output_text.split():
        stripped = token.strip("()[]{}<>\"'")
        if is_image_reference(stripped):
            images.append(stripped)
    return list(dict.fromkeys(images))


def extract_google_message(data: dict[str, Any]) -> str:
    parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
    text_parts = [part.get("text", "") for part in parts if isinstance(part, dict) and isinstance(part.get("text"), str)]
    if text_parts:
        return "\n".join(text_parts).strip()
    return json.dumps(data, ensure_ascii=False, indent=2)


def extract_google_images(data: dict[str, Any]) -> list[str]:
    images: list[str] = []
    candidates = data.get("candidates", [])
    for candidate in candidates if isinstance(candidates, list) else []:
        parts = candidate.get("content", {}).get("parts", []) if isinstance(candidate, dict) else []
        for part in parts:
            inline_data = part.get("inlineData") if isinstance(part, dict) else None
            if isinstance(inline_data, dict) and str(inline_data.get("mimeType", "")).startswith("image/") and inline_data.get("data"):
                images.append(f"data:{inline_data['mimeType']};base64,{inline_data['data']}")
    return images


def is_image_reference(value: str) -> bool:
    lower = value.lower()
    return lower.startswith("data:image/") or lower.endswith((".png", ".jpg", ".jpeg", ".webp", ".gif"))
