from __future__ import annotations

import json
import re
import sys
from dataclasses import dataclass
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin
from urllib.request import Request, urlopen


DEFAULT_BASE_URL = "http://127.0.0.1:8066"


@dataclass
class HttpResult:
    status: int
    body: bytes
    headers: dict[str, str]


class StaticAssetParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.assets: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = {key: value for key, value in attrs}
        if tag == "link" and (attr_map.get("rel") or "").lower() == "stylesheet" and attr_map.get("href"):
            self.assets.append(attr_map["href"] or "")
        if tag == "script" and attr_map.get("src"):
            self.assets.append(attr_map["src"] or "")


def request_json(method: str, url: str, payload: dict | None = None) -> HttpResult:
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    headers = {"Content-Type": "application/json"} if payload is not None else {}
    return request(method, url, data=data, headers=headers)


def request(method: str, url: str, data: bytes | None = None, headers: dict[str, str] | None = None) -> HttpResult:
    req = Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urlopen(req, timeout=10) as response:
            return HttpResult(response.status, response.read(), dict(response.headers))
    except HTTPError as exc:
        return HttpResult(exc.code, exc.read(), dict(exc.headers))
    except URLError as exc:
        raise RuntimeError(f"Could not reach {url}: {exc}") from exc


def assert_status(name: str, result: HttpResult, expected: int | set[int]) -> None:
    expected_set = {expected} if isinstance(expected, int) else expected
    if result.status not in expected_set:
        body = result.body.decode("utf-8", errors="replace")[:500]
        raise AssertionError(f"{name}: expected HTTP {sorted(expected_set)}, got {result.status}. Body: {body}")


def assert_json_object(name: str, result: HttpResult) -> dict:
    try:
        data = json.loads(result.body.decode("utf-8"))
    except json.JSONDecodeError as exc:
        raise AssertionError(f"{name}: response is not valid JSON") from exc
    if not isinstance(data, dict):
        raise AssertionError(f"{name}: expected JSON object, got {type(data).__name__}")
    return data


def check_health(base_url: str) -> None:
    result = request_json("GET", urljoin(base_url, "/health"))
    assert_status("/health", result, 200)
    data = assert_json_object("/health", result)
    if data.get("ok") != "true":
        raise AssertionError(f"/health: expected ok=true, got {data!r}")
    print("PASS /health")


def check_config(base_url: str) -> None:
    result = request_json("GET", urljoin(base_url, "/api/config"))
    assert_status("/api/config", result, 200)
    data = assert_json_object("/api/config", result)
    required_keys = {"provider", "default_model", "model_options", "knowledge_base_path", "mysql_configured"}
    missing = sorted(required_keys - set(data))
    if missing:
        raise AssertionError(f"/api/config: missing keys {missing}")
    forbidden_keys = {"bearer_token", "google_api_key", "mysql_password", "slack_webhook_url", "slack_bot_token"}
    leaked = sorted(forbidden_keys & set(data))
    if leaked:
        raise AssertionError(f"/api/config: secret-like keys leaked {leaked}")
    print("PASS /api/config")


def check_static_assets(base_url: str) -> None:
    result = request_json("GET", urljoin(base_url, "/"))
    assert_status("/", result, 200)
    html = result.body.decode("utf-8", errors="replace")
    parser = StaticAssetParser()
    parser.feed(html)
    assets = [asset for asset in parser.assets if asset.startswith("/static/")]
    if not assets:
        raise AssertionError("/: no /static assets found in index page")
    for asset in assets:
        asset_url = urljoin(base_url, asset)
        asset_result = request_json("GET", asset_url)
        assert_status(asset, asset_result, 200)
        if not asset_result.body:
            raise AssertionError(f"{asset}: response body is empty")
        content_type = asset_result.headers.get("Content-Type", "")
        has_expected_extension = asset.split("?", 1)[0].endswith((".css", ".js"))
        if content_type and not re.search(r"(javascript|css|text/plain)", content_type, re.I):
            raise AssertionError(f"{asset}: unexpected Content-Type {content_type!r}")
        if not content_type and not has_expected_extension:
            raise AssertionError(f"{asset}: missing Content-Type for unknown asset type")
    print(f"PASS static assets ({len(assets)})")


def check_voice_agent_page(base_url: str) -> None:
    result = request_json("GET", urljoin(base_url, "/agents/smoke-voice-agent/voice"))
    assert_status("/agents/{workflow_id}/voice", result, 200)
    html = result.body.decode("utf-8", errors="replace")
    required_markers = ["voice-agent.css", "voice-agent.js", "micButton", "manualInput"]
    missing = [marker for marker in required_markers if marker not in html]
    if missing:
        raise AssertionError(f"/agents/{{workflow_id}}/voice: missing markers {missing}")
    for asset in ("/static/voice-agent.css", "/static/voice-agent.js"):
        asset_result = request_json("GET", urljoin(base_url, asset))
        assert_status(asset, asset_result, 200)
        if not asset_result.body:
            raise AssertionError(f"{asset}: response body is empty")
    print("PASS Voice Agent page")


def check_voice_output_studio(base_url: str) -> None:
    result = request_json("GET", urljoin(base_url, "/voice-output/smoke-voice-output/studio"))
    assert_status("/voice-output/{workflow_id}/studio", result, 200)
    html = result.body.decode("utf-8", errors="replace")
    required_markers = ["voice-output-studio.css", "voice-output-studio.js", "generateButton", "synthesizeButton", "performanceTextInput"]
    missing = [marker for marker in required_markers if marker not in html]
    if missing:
        raise AssertionError(f"/voice-output/{{workflow_id}}/studio: missing markers {missing}")
    for asset in ("/static/voice-output-studio.css", "/static/voice-output-studio.js"):
        asset_result = request_json("GET", urljoin(base_url, asset))
        assert_status(asset, asset_result, 200)
        if not asset_result.body:
            raise AssertionError(f"{asset}: response body is empty")
    perform = request_json("POST", urljoin(base_url, "/api/voice-output/perform"), {
        "text": "Voice output smoke test.",
        "workflow_id": "smoke-voice-output",
        "workflow_name": "Smoke Voice Output",
        "use_ai": False,
    })
    assert_status("/api/voice-output/perform plain text", perform, 200)
    data = assert_json_object("/api/voice-output/perform plain text", perform)
    if data.get("performance_text") != "Voice output smoke test." or data.get("ai_used") is not False:
        raise AssertionError("/api/voice-output/perform plain text: unexpected response")
    print("PASS Voice Output Studio")


def check_tts_provider_bridge(base_url: str) -> None:
    config_result = request_json("GET", urljoin(base_url, "/api/config"))
    config = assert_json_object("/api/config for TTS bridge", config_result)
    provider = config.get("tts_provider") or "cosyvoice"
    api_url = config.get("tts_api_url") or "http://127.0.0.1:9880"
    result = request_json("GET", urljoin(base_url, f"/api/voice/tts/health?provider={provider}&api_url={api_url}"))
    assert_status("/api/voice/tts/health", result, 200)
    data = assert_json_object("/api/voice/tts/health", result)
    if data.get("provider") not in {provider, "cosyvoice"} or "api_url" not in data:
        raise AssertionError("/api/voice/tts/health: unexpected response")
    print("PASS TTS provider bridge")


def check_empty_run_validation(base_url: str) -> None:
    result = request_json("POST", urljoin(base_url, "/api/run"), {})
    assert_status("/api/run empty request", result, {400, 422})
    data = assert_json_object("/api/run empty request", result)
    if "detail" not in data:
        raise AssertionError("/api/run empty request: expected validation detail")
    print(f"PASS /api/run empty request validation ({result.status})")


def main() -> int:
    base_url = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else DEFAULT_BASE_URL
    checks = [
        check_health,
        check_config,
        check_static_assets,
        check_voice_agent_page,
        check_voice_output_studio,
        check_tts_provider_bridge,
        check_empty_run_validation,
    ]
    print(f"Running UIAgent V6 smoke tests against {base_url}")
    try:
        for check in checks:
            check(base_url)
    except Exception as exc:
        print(f"FAIL {exc}", file=sys.stderr)
        return 1
    print("All smoke tests passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
