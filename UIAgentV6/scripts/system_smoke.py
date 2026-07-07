from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin
from urllib.request import Request, urlopen
from uuid import uuid4


DEFAULT_BASE_URL = "http://127.0.0.1:8066"
ROOT_DIR = Path(__file__).resolve().parents[1]


@dataclass
class HttpResult:
    status: int
    body: bytes
    headers: dict[str, str]


class StepSkipped(RuntimeError):
    pass


def http_json(method: str, url: str, payload: dict[str, Any] | None = None, timeout: int = 30) -> HttpResult:
    data = None if payload is None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
    headers = {"Content-Type": "application/json; charset=utf-8"} if payload is not None else {}
    request = Request(url, data=data, headers=headers, method=method)
    try:
        with urlopen(request, timeout=timeout) as response:
            return HttpResult(response.status, response.read(), dict(response.headers))
    except HTTPError as exc:
        return HttpResult(exc.code, exc.read(), dict(exc.headers))
    except URLError as exc:
        raise AssertionError(f"Could not reach {url}: {exc}") from exc


def parse_json(result: HttpResult, label: str) -> dict[str, Any]:
    try:
        data = json.loads(result.body.decode("utf-8"))
    except json.JSONDecodeError as exc:
        raise AssertionError(f"{label}: response is not valid JSON") from exc
    if not isinstance(data, dict):
        raise AssertionError(f"{label}: expected JSON object, got {type(data).__name__}")
    return data


def expect_status(result: HttpResult, expected: int | set[int], label: str) -> None:
    expected_values = {expected} if isinstance(expected, int) else expected
    if result.status not in expected_values:
        body = result.body.decode("utf-8", errors="replace")[:800]
        raise AssertionError(f"{label}: expected HTTP {sorted(expected_values)}, got {result.status}. Body: {body}")


def run_subprocess(label: str, command: list[str], timeout: int) -> dict[str, Any]:
    started = time.perf_counter()
    completed = subprocess.run(
        command,
        cwd=ROOT_DIR,
        text=True,
        capture_output=True,
        timeout=timeout,
    )
    duration = round(time.perf_counter() - started, 2)
    if completed.returncode != 0:
        raise AssertionError(
            f"{label} failed with exit {completed.returncode}\n"
            f"STDOUT:\n{completed.stdout[-3000:]}\n"
            f"STDERR:\n{completed.stderr[-3000:]}"
        )
    return {
        "command": " ".join(command),
        "duration_seconds": duration,
        "stdout_tail": completed.stdout[-1200:].strip(),
    }


def run_step(name: str, callback) -> dict[str, Any]:
    print(f"[RUN] {name}", flush=True)
    started = time.perf_counter()
    try:
        detail = callback()
    except StepSkipped as exc:
        duration = round(time.perf_counter() - started, 2)
        print(f"[SKIP] {name} ({duration}s) - {exc}", flush=True)
        return {"name": name, "status": "skip", "duration_seconds": duration, "detail": str(exc)}
    except Exception as exc:
        duration = round(time.perf_counter() - started, 2)
        print(f"[FAIL] {name} ({duration}s) - {exc}", flush=True)
        raise
    duration = round(time.perf_counter() - started, 2)
    print(f"[PASS] {name} ({duration}s)", flush=True)
    return {"name": name, "status": "pass", "duration_seconds": duration, "detail": detail or {}}


def core_smoke(base_url: str) -> dict[str, Any]:
    return run_subprocess("core smoke", [sys.executable, "scripts/smoke_test.py", base_url], timeout=90)


def api_regressions(base_url: str) -> dict[str, Any]:
    details: dict[str, Any] = {}
    config_result = http_json("GET", urljoin(base_url, "/api/config"))
    expect_status(config_result, 200, "GET /api/config")
    config = parse_json(config_result, "GET /api/config")
    details["config_default_model"] = config.get("default_model")

    details["file_export"] = check_file_export(base_url)
    details["mysql"] = check_mysql_if_configured(base_url, config)
    details["cancel"] = check_cancelled_run(base_url)
    details["slack_redaction"] = check_slack_redaction(base_url)
    return details


def check_file_export(base_url: str) -> dict[str, Any]:
    target_name = "system-smoke-export.csv"
    payload = {
        "provider": "file-export",
        "model": "local-file-exporter",
        "runtime_id": "system-smoke-runtime",
        "connected_modules": ["file-output"],
        "text": "name,amount\nalpha,1\nbeta,2",
        "use_file_export_skill": True,
        "force_skill_call": True,
        "export_file_format": "csv",
        "export_file_path": target_name,
    }
    result = http_json("POST", urljoin(base_url, "/api/run"), payload, timeout=60)
    expect_status(result, 200, "POST /api/run file export")
    data = parse_json(result, "POST /api/run file export")
    output = data.get("output", "")
    files = data.get("output_files") or []
    if not files:
        raise AssertionError("File Export returned no output_files.")
    if "file:///" in output.lower():
        raise AssertionError("File Export visible output leaked a file:/// path.")
    if f"/outputs/{target_name}" not in output:
        raise AssertionError("File Export visible output does not include the download URL.")
    expected_file = ROOT_DIR / "docs" / "outputs" / target_name
    file_exists = expected_file.exists()
    if file_exists:
        expected_file.unlink()
    return {"url": files[0].get("url"), "file_exists": file_exists}


def check_mysql_if_configured(base_url: str, config: dict[str, Any]) -> dict[str, Any]:
    if not config.get("mysql_configured"):
        raise StepSkipped("MySQL is not configured in /api/config.")
    payload = {
        "provider": "local",
        "runtime_id": "system-smoke-runtime",
        "text": "show tables",
        "use_mysql_skill": True,
        "force_skill_call": True,
    }
    result = http_json("POST", urljoin(base_url, "/api/run"), payload, timeout=60)
    expect_status(result, 200, "POST /api/run MySQL show tables")
    data = parse_json(result, "POST /api/run MySQL show tables")
    output = data.get("output", "")
    if "could not resolve" in output.lower():
        raise AssertionError("MySQL table-list response still reports table-name resolution failure.")
    if "MySQL tables in" not in output:
        raise AssertionError("MySQL table-list response does not use the clean table-list heading.")
    return {"first_line": output.splitlines()[0] if output else ""}


def check_cancelled_run(base_url: str) -> dict[str, Any]:
    client_run_id = f"system-smoke-cancel-{uuid4().hex[:8]}"
    cancel = http_json("POST", urljoin(base_url, "/api/run/cancel"), {"client_run_id": client_run_id})
    expect_status(cancel, 200, "POST /api/run/cancel")
    payload = {
        "client_run_id": client_run_id,
        "provider": "file-export",
        "text": "this request should be cancelled before work starts",
        "use_file_export_skill": True,
        "force_skill_call": True,
        "export_file_format": "txt",
        "export_file_path": "system-smoke-cancel.txt",
    }
    cancelled = http_json("POST", urljoin(base_url, "/api/run"), payload, timeout=20)
    expect_status(cancelled, 499, "POST /api/run cancelled request")
    return {"client_run_id": client_run_id, "status": cancelled.status}


def check_slack_redaction(base_url: str) -> dict[str, Any]:
    secret_url = "http://127.0.0.1:9/hooks/system-smoke-secret"
    payload = {
        "text": "UIAgent system smoke Slack redaction check.",
        "slack_webhook_url": secret_url,
    }
    result = http_json("POST", urljoin(base_url, "/api/settings/slack/test"), payload, timeout=35)
    expect_status(result, 200, "POST /api/settings/slack/test")
    data = parse_json(result, "POST /api/settings/slack/test")
    rendered = json.dumps(data, ensure_ascii=False)
    if secret_url in rendered or "system-smoke-secret" in rendered:
        raise AssertionError("Slack failure response leaked the temporary webhook secret.")
    if data.get("ok"):
        raise AssertionError("Slack redaction smoke expected the local dummy webhook to fail.")
    return {"ok": data.get("ok"), "method": data.get("method")}


def create_voice_smoke_workflow(base_url: str, workflow_id: str) -> Path:
    payload = {
        "id": workflow_id,
        "name": "System Smoke Voice Agent",
        "savedAt": "system-smoke",
        "voice": {
            "enabled": True,
            "mode": "push_to_talk",
            "stt_provider": "browser",
            "tts_provider": "browser",
            "barge_in": True,
            "auto_continue": False,
        },
        "interface": {
            "route": f"/agents/{workflow_id}/voice",
            "type": "voice-agent",
        },
        "state": {
            "nodes": {
                "chat-input": {
                    "html": "<section class=\"module\" data-node-id=\"chat-input\" data-node-type=\"chat\"><textarea class=\"text-input\">Answer briefly.</textarea></section>",
                    "left": "0px",
                    "top": "0px",
                },
                "llm-input": {
                    "html": "<section class=\"module\" data-node-id=\"llm-input\" data-node-type=\"llm\" data-provider=\"openai_compatible\"><select class=\"model-select\"><option value=\"qwen3:8b\" selected>qwen3:8b</option></select></section>",
                    "left": "180px",
                    "top": "0px",
                },
                "runtime-1": {
                    "html": "<section class=\"module\" data-node-id=\"runtime-1\" data-node-type=\"runtime\"></section>",
                    "left": "360px",
                    "top": "0px",
                },
            },
            "links": [
                {"runtimeId": "runtime-1", "runtimePort": "runtime-1:chat", "moduleId": "chat-input", "modulePort": "chat-input"},
                {"runtimeId": "runtime-1", "runtimePort": "runtime-1:llm", "moduleId": "llm-input", "modulePort": "llm-input"},
            ],
            "selectedRuntimeId": "runtime-1",
        },
    }
    result = http_json("POST", urljoin(base_url, "/api/workflows"), payload, timeout=30)
    expect_status(result, 200, "POST /api/workflows voice smoke")
    saved = parse_json(result, "POST /api/workflows voice smoke")
    if not saved.get("ok"):
        raise AssertionError("POST /api/workflows voice smoke did not return ok=true.")
    return ROOT_DIR / "docs" / "workflows" / f"{workflow_id}.json"


def create_voice_output_smoke_workflow(base_url: str, workflow_id: str) -> Path:
    payload = {
        "id": workflow_id,
        "name": "System Smoke Voice Output",
        "savedAt": "system-smoke",
        "voice": {
            "type": "voice-output-workflow",
            "enabled": True,
            "mode": "text_to_speech_agent",
            "input_media": "text",
            "output_media": "audio",
            "tts_provider": "cosyvoice",
            "tts_api_url": "http://127.0.0.1:9880",
            "tts_default_voice": "default",
            "tts_mode": "instruct",
            "tts_output_format": "wav",
            "llm_provider": "openai_compatible",
            "llm_model": "qwen3:8b",
            "persona": "Clear smoke-test narrator",
            "style": "storytelling",
            "emotion": "warm",
            "language": "zh-CN",
            "speed": 1,
            "pitch": 1,
            "volume": 1,
            "use_ai_performance": False,
        },
        "interface": {
            "type": "voice-output-workflow",
            "route": f"/voice-output/{workflow_id}/studio",
            "input": {"direction": "input", "type": "chat", "mediaTypes": ["text"], "label": "transcript/text"},
            "output": {"direction": "output", "type": "output", "mediaTypes": ["text", "audio"], "label": "script/audio"},
        },
        "state": {
            "nodes": {
                "voice-transcript-input": {
                    "html": "<section class=\"module module-chat\" data-node-id=\"voice-transcript-input\" data-node-type=\"chat\"><button class=\"port module-port port-right\" data-port=\"voice-transcript-input\" data-input-media=\"text\" type=\"button\"></button><textarea class=\"chat-input\">Voice output smoke text.</textarea></section>",
                    "left": "260px",
                    "top": "520px",
                },
                "voice-llm-input": {
                    "html": "<section class=\"module module-llm\" data-node-id=\"voice-llm-input\" data-node-type=\"llm\" data-provider=\"openai_compatible\"><button class=\"port module-port port-bottom\" data-port=\"voice-llm-input\" type=\"button\"></button><select class=\"model-select\" data-provider=\"openai_compatible\"><option value=\"qwen3:8b\" selected>qwen3:8b</option></select></section>",
                    "left": "600px",
                    "top": "260px",
                },
                "voice-runtime-1": {
                    "html": "<section class=\"module module-runtime voice-runtime selected-runtime\" data-node-id=\"voice-runtime-1\" data-node-type=\"runtime\" data-runtime-kind=\"voice-output\"><button class=\"port runtime-port runtime-chat\" data-port=\"voice-runtime-1:chat\" data-runtime-id=\"voice-runtime-1\" data-accepts=\"chat\" type=\"button\"></button><button class=\"port runtime-port runtime-llm\" data-port=\"voice-runtime-1:llm\" data-runtime-id=\"voice-runtime-1\" data-accepts=\"llm\" type=\"button\"></button><button class=\"port runtime-port runtime-output\" data-port=\"voice-runtime-1:output\" data-runtime-id=\"voice-runtime-1\" data-accepts=\"output\" type=\"button\"></button></section>",
                    "left": "520px",
                    "top": "520px",
                },
                "voice-script-output": {
                    "html": "<section class=\"module module-output\" data-node-id=\"voice-script-output\" data-node-type=\"output\"><button class=\"port module-port port-left\" data-port=\"voice-script-output\" data-output-sink-media=\"text\" type=\"button\"></button><textarea class=\"output-box\" readonly>Voice output smoke.</textarea></section>",
                    "left": "900px",
                    "top": "520px",
                },
            },
            "links": [
                {"runtimeId": "voice-runtime-1", "runtimePort": "voice-runtime-1:chat", "moduleId": "voice-transcript-input", "modulePort": "voice-transcript-input"},
                {"runtimeId": "voice-runtime-1", "runtimePort": "voice-runtime-1:llm", "moduleId": "voice-llm-input", "modulePort": "voice-llm-input"},
                {"runtimeId": "voice-runtime-1", "runtimePort": "voice-runtime-1:output", "moduleId": "voice-script-output", "modulePort": "voice-script-output"},
            ],
            "selectedRuntimeId": "voice-runtime-1",
        },
    }
    result = http_json("POST", urljoin(base_url, "/api/workflows"), payload, timeout=30)
    expect_status(result, 200, "POST /api/workflows voice output smoke")
    saved = parse_json(result, "POST /api/workflows voice output smoke")
    if not saved.get("ok"):
        raise AssertionError("POST /api/workflows voice output smoke did not return ok=true.")
    loaded_result = http_json("GET", urljoin(base_url, f"/api/workflows/{workflow_id}"), timeout=30)
    expect_status(loaded_result, 200, "GET /api/workflows voice output smoke")
    loaded = parse_json(loaded_result, "GET /api/workflows voice output smoke").get("workflow") or {}
    voice = loaded.get("voice") if isinstance(loaded.get("voice"), dict) else {}
    if voice.get("type") != "voice-output-workflow" or voice.get("input_media") != "text":
        raise AssertionError(f"Voice Output workflow settings were not preserved: {voice!r}")
    return ROOT_DIR / "docs" / "workflows" / f"{workflow_id}.json"


def playwright_skill_smoke(base_url: str) -> dict[str, Any]:
    return run_subprocess(
        "playwright skill smoke",
        [sys.executable, "scripts/playwright_skill_smoke.py", base_url],
        timeout=120,
    )


def browser_layout_smoke(base_url: str) -> dict[str, Any]:
    try:
        from playwright.sync_api import sync_playwright
    except Exception as exc:
        raise StepSkipped(f"Playwright Python package is unavailable: {exc}") from exc

    voice_workflow_id = "system-smoke-voice-agent"
    voice_workflow_path = create_voice_smoke_workflow(base_url, voice_workflow_id)
    voice_output_workflow_id = "system-smoke-voice-output"
    voice_output_workflow_path = create_voice_output_smoke_workflow(base_url, voice_output_workflow_id)
    clicked_voice_output_workflow_path: Path | None = None
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        try:
            page.goto(base_url, wait_until="networkidle", timeout=45000)
            for selector in ("#canvas", ".module-library", "#runButton", "#historySidebar", "#skillFilterInput", "#newVoiceOutputWorkflowButton"):
                page.wait_for_selector(selector, state="visible", timeout=15000)
            page.wait_for_selector("#themeSelect", state="visible", timeout=15000)
            for theme in ("light", "dark", "system"):
                page.select_option("#themeSelect", theme)
                actual = page.locator("body").get_attribute("data-theme")
                if actual != theme:
                    raise AssertionError(f"Theme selector failed for {theme}: body data-theme={actual!r}")
            page.select_option("#themeSelect", "dark")
            diagnostics = page.evaluate(
                """
                () => {
                  const issues = [];
                  const parseRgb = (value) => {
                    const match = String(value || "").match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/i);
                    return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
                  };
                  const luminance = ([r, g, b]) => {
                    const convert = (channel) => {
                      const value = channel / 255;
                      return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
                    };
                    return 0.2126 * convert(r) + 0.7152 * convert(g) + 0.0722 * convert(b);
                  };
                  const contrastRatio = (fg, bg) => {
                    const a = luminance(fg);
                    const b = luminance(bg);
                    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
                  };
                  const visible = (element) => {
                    const rect = element.getBoundingClientRect();
                    const style = getComputedStyle(element);
                    return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
                  };
                  for (const selector of ["textarea", "input", "select"]) {
                    for (const element of document.querySelectorAll(selector)) {
                      if (!visible(element)) continue;
                      const style = getComputedStyle(element);
                      const fg = parseRgb(style.color);
                      const bg = parseRgb(style.backgroundColor);
                      if (!fg || !bg) continue;
                      const ratio = contrastRatio(fg, bg);
                      if (ratio < 3.5) {
                        issues.push(`${selector} contrast ${ratio.toFixed(2)} at ${element.id || element.className || element.tagName}`);
                      }
                    }
                  }
                  for (const selector of [".module-library", ".library-group", "#runButton", "#historySidebar"]) {
                    for (const element of document.querySelectorAll(selector)) {
                      if (!visible(element)) issues.push(`${selector} is not visible`);
                    }
                  }
                  const skillButtons = [...document.querySelectorAll(".skill-add[data-add-module]")];
                  if (skillButtons.length < 10) issues.push(`Expected at least 10 skill buttons, found ${skillButtons.length}`);
                  return {
                    title: document.title,
                    theme: document.body.dataset.theme,
                    skillButtons: skillButtons.length,
                    issues,
                  };
                }
                """
            )
            with page.expect_popup(timeout=10000) as popup_info:
                page.click("#newVoiceOutputWorkflowButton", timeout=15000)
            popup = popup_info.value
            popup.wait_for_load_state("load", timeout=15000)
            voice_click_diagnostics = page.evaluate(
                """
                () => {
                  const workflows = JSON.parse(localStorage.getItem("uiagent-v6-workflows-v1") || "[]");
                  const current = workflows[0] || {};
                  return {
                    workflowId: current.id || "",
                    workflowName: current.name || "",
                    workflowType: current.voice?.type || "",
                    nodeTypes: [...document.querySelectorAll("#canvas [data-node-type]")].map((node) => node.dataset.nodeType),
                    nodeIds: [...document.querySelectorAll("#canvas [data-node-id]")].map((node) => node.dataset.nodeId),
                    runtimeKind: document.querySelector("#canvas [data-node-type='runtime']")?.dataset.runtimeKind || "",
                    runtimePorts: [...document.querySelectorAll("#canvas [data-node-type='runtime'] .runtime-port")].map((node) => node.dataset.accepts),
                  };
                }
                """
            )
            popup_url = popup.url
            popup.close()
            if voice_click_diagnostics.get("workflowId"):
                clicked_voice_output_workflow_path = ROOT_DIR / "docs" / "workflows" / f"{voice_click_diagnostics['workflowId']}.json"
            page.goto(urljoin(base_url, f"/agents/{voice_workflow_id}/voice"), wait_until="networkidle", timeout=45000)
            for selector in ("#micButton", "#manualInput", "#sendTextButton", "#stopRunButton", "#conversationLog"):
                page.wait_for_selector(selector, state="visible", timeout=15000)
            voice_diagnostics = page.evaluate(
                """
                () => ({
                  title: document.title,
                  workflowName: document.querySelector("#agentTitle")?.textContent?.trim() || "",
                  hasUnsupportedNotice: Boolean(document.querySelector("#speechUnsupported")),
                  buttonLabels: [...document.querySelectorAll("button")].map((button) => button.textContent.trim()).filter(Boolean).slice(0, 8),
                  status: document.querySelector("#agentStatus")?.textContent?.trim() || "",
                })
                """
            )
            page.goto(urljoin(base_url, f"/voice-output/{voice_output_workflow_id}/studio"), wait_until="networkidle", timeout=45000)
            for selector in ("#workflowNameInput", "#generateButton", "#sourceTextInput", "#performanceTextInput", "#ttsApiUrlInput", "#ttsVoiceInput", "#saveTtsConfigButton"):
                page.wait_for_selector(selector, state="visible", timeout=15000)
            voice_output_diagnostics = page.evaluate(
                """
                () => ({
                  title: document.title,
                  workflowName: document.querySelector("#workflowNameInput")?.value || "",
                  status: document.querySelector("#statusText")?.textContent?.trim() || "",
                  ready: Boolean(window.__UIAGENT_VOICE_OUTPUT_STUDIO_READY__) || document.body.dataset.voiceStudioReady === "true",
                  useAiChecked: Boolean(document.querySelector("#useAiInput")?.checked),
                  ttsApiUrl: document.querySelector("#ttsApiUrlInput")?.value || "",
                  ttsVoice: document.querySelector("#ttsVoiceInput")?.value || "",
                })
                """
            )
        finally:
            browser.close()
            voice_workflow_path.unlink(missing_ok=True)
            voice_output_workflow_path.unlink(missing_ok=True)
            if clicked_voice_output_workflow_path:
                clicked_voice_output_workflow_path.unlink(missing_ok=True)
    if diagnostics.get("issues"):
        raise AssertionError("; ".join(diagnostics["issues"]))
    expected_voice_nodes = ["chat", "llm", "runtime", "output"]
    if voice_click_diagnostics.get("nodeTypes") != expected_voice_nodes:
        raise AssertionError(f"New Voice Output workflow button did not create voice-only nodes: {voice_click_diagnostics!r}")
    if voice_click_diagnostics.get("workflowType") != "voice-output-workflow":
        raise AssertionError(f"New Voice Output workflow was not saved as voice-output-workflow: {voice_click_diagnostics!r}")
    if voice_click_diagnostics.get("runtimeKind") != "voice-output":
        raise AssertionError(f"New Voice Output runtime kind is wrong: {voice_click_diagnostics!r}")
    if voice_click_diagnostics.get("runtimePorts") != ["chat", "llm", "output"]:
        raise AssertionError(f"New Voice Output runtime ports are wrong: {voice_click_diagnostics!r}")
    if "/voice-output/" not in popup_url or not popup_url.endswith("/studio"):
        raise AssertionError(f"New Voice Output workflow did not open Studio popup: {popup_url!r}")
    if voice_diagnostics.get("workflowName") != "System Smoke Voice Agent":
        raise AssertionError(f"Voice Agent workflow did not load: {voice_diagnostics!r}")
    if voice_diagnostics.get("status") == "不可用":
        raise AssertionError(f"Voice Agent status is unavailable: {voice_diagnostics!r}")
    if voice_output_diagnostics.get("workflowName") != "System Smoke Voice Output":
        raise AssertionError(f"Voice Output Studio workflow did not load: {voice_output_diagnostics!r}")
    if not voice_output_diagnostics.get("ready"):
        raise AssertionError(f"Voice Output Studio did not signal ready: {voice_output_diagnostics!r}")
    if not voice_output_diagnostics.get("ttsApiUrl") or not voice_output_diagnostics.get("ttsVoice"):
        raise AssertionError(f"Voice Output Studio did not load TTSProvider configuration controls: {voice_output_diagnostics!r}")
    diagnostics["voice_agent"] = voice_diagnostics
    diagnostics["voice_output_studio"] = voice_output_diagnostics
    diagnostics["voice_output_create_click"] = voice_click_diagnostics
    return diagnostics


def main() -> int:
    parser = argparse.ArgumentParser(description="Run UIAgent V6 system smoke checks sequentially.")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="Running UIAgent V6 base URL.")
    args = parser.parse_args()
    base_url = args.base_url.rstrip("/")
    print(f"Running UIAgent V6 system smoke against {base_url}")

    summary: list[dict[str, Any]] = []
    try:
        summary.append(run_step("Core HTTP smoke", lambda: core_smoke(base_url)))
        summary.append(run_step("API regressions", lambda: api_regressions(base_url)))
        summary.append(run_step("Playwright Browser Skill smoke", lambda: playwright_skill_smoke(base_url)))
        summary.append(run_step("Browser layout and theme smoke", lambda: browser_layout_smoke(base_url)))
    except Exception as exc:
        print(json.dumps({"status": "failed", "error": str(exc), "steps": summary}, ensure_ascii=False, indent=2))
        return 1

    print(json.dumps({"status": "ok", "steps": summary}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
