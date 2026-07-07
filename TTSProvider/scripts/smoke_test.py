from __future__ import annotations

import json
import sys
import urllib.request
from urllib.parse import urljoin


def request_json(method: str, url: str, payload: dict | None = None) -> tuple[int, dict]:
    data = None
    headers = {}
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=20) as response:
        body = response.read().decode("utf-8")
        return response.status, json.loads(body)


def main() -> int:
    base_url = sys.argv[1].rstrip("/") + "/" if len(sys.argv) > 1 else "http://127.0.0.1:9880/"
    status, health = request_json("GET", urljoin(base_url, "health"))
    assert status == 200 and health.get("ok"), health
    print("PASS /health")

    status, voices = request_json("GET", urljoin(base_url, "api/tts/voices"))
    assert status == 200 and voices.get("voices"), voices
    print("PASS /api/tts/voices")

    status, config = request_json("GET", urljoin(base_url, "api/tts/config"))
    assert status == 200 and config.get("config") and config.get("options"), config
    print("PASS /api/tts/config")

    status, saved_config = request_json("PUT", urljoin(base_url, "api/tts/config"), {
        **config["config"],
        "voice": "default",
        "mode": "instruct",
        "emotion": "warm",
        "style": "storytelling",
        "speed": 1,
        "pitch": 1,
        "volume": 1,
        "output_format": "wav",
        "sample_rate": 22050,
    })
    assert status == 200 and saved_config.get("config", {}).get("emotion") == "warm", saved_config
    print("PASS PUT /api/tts/config")

    status, synth = request_json("POST", urljoin(base_url, "api/tts/synthesize"), {
        "text": "欢迎来到 AIWorkflow TTSProvider smoke test.",
        "voice": "default",
        "mode": "instruct",
        "emotion": "warm",
        "style": "storytelling",
    })
    assert status == 200 and synth.get("ok") and synth.get("audio_url"), synth
    print("PASS /api/tts/synthesize")

    with urllib.request.urlopen(synth["audio_url"], timeout=20) as response:
        audio = response.read(16)
        assert response.status == 200 and audio.startswith(b"RIFF"), synth["audio_url"]
    print("PASS audio output")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
