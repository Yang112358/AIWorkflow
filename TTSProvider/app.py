from __future__ import annotations

import io
import json
import math
import os
import wave
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import uuid4

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field


ROOT = Path(__file__).resolve().parent
OUTPUT_DIR = Path(os.getenv("TTS_OUTPUT_DIR", str(ROOT / "outputs"))).resolve()
CONFIG_DIR = Path(os.getenv("TTS_CONFIG_DIR", str(ROOT / "config"))).resolve()
CONFIG_PATH = CONFIG_DIR / "tts.local.json"
PROVIDER_NAME = "cosyvoice"
SERVICE_VERSION = "0.1.0"


class TtsProviderConfig(BaseModel):
    voice: str = Field(default="default", max_length=160)
    mode: str = Field(default="instruct", max_length=40)
    language: str = Field(default="zh-CN", max_length=40)
    emotion: str = Field(default="warm", max_length=80)
    style: str = Field(default="storytelling", max_length=80)
    speed: float = Field(default=1.0, ge=0.5, le=2.0)
    pitch: float = Field(default=1.0, ge=0.5, le=2.0)
    volume: float = Field(default=1.0, ge=0.0, le=1.0)
    output_format: str = Field(default="wav", max_length=20)
    prompt_text: str = Field(default="", max_length=2000)
    reference_audio_url: str = Field(default="", max_length=1000)
    instruction: str = Field(default="", max_length=2000)
    sample_rate: int = Field(default=22050, ge=8000, le=48000)


class SynthesizeRequest(BaseModel):
    text: str = Field(max_length=50000)
    workflow_id: str = Field(default="", max_length=120)
    voice: str = Field(default="default", max_length=160)
    mode: str = Field(default="instruct", max_length=40)
    language: str = Field(default="zh-CN", max_length=40)
    emotion: str = Field(default="warm", max_length=80)
    style: str = Field(default="storytelling", max_length=80)
    speed: float = Field(default=1.0, ge=0.5, le=2.0)
    pitch: float = Field(default=1.0, ge=0.5, le=2.0)
    volume: float = Field(default=1.0, ge=0.0, le=1.0)
    output_format: str = Field(default="wav", max_length=20)
    prompt_text: str = Field(default="", max_length=2000)
    reference_audio_url: str = Field(default="", max_length=1000)
    instruction: str = Field(default="", max_length=2000)
    sample_rate: int | None = Field(default=None, ge=8000, le=48000)


app = FastAPI(title="AIWorkflow TTSProvider", version=SERVICE_VERSION)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def output_format(value: str | None) -> str:
    normalized = (value or "wav").strip().lower().lstrip(".")
    return normalized if normalized in {"wav", "mp3"} else "wav"


def service_base_url() -> str:
    return os.getenv("TTS_PUBLIC_BASE_URL", "http://127.0.0.1:9880").rstrip("/")


def cosyvoice_upstream_url() -> str:
    return os.getenv("COSYVOICE_UPSTREAM_URL", "").strip().rstrip("/")


def cosyvoice_sample_rate() -> int:
    raw = os.getenv("COSYVOICE_SAMPLE_RATE", "22050").strip()
    try:
        return max(8000, min(48000, int(raw)))
    except ValueError:
        return 22050


def backend_mode() -> str:
    return os.getenv("TTS_BACKEND", "mock").strip().lower() or "mock"


def ensure_dirs() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)


def provider_options() -> dict[str, Any]:
    return {
        "modes": [
            {"id": "instruct", "label": "Instruct / emotion guided"},
            {"id": "sft", "label": "Preset speaker"},
            {"id": "zero_shot", "label": "Zero-shot reference voice"},
            {"id": "cross_lingual", "label": "Cross-lingual reference voice"},
        ],
        "emotions": [
            {"id": "warm", "label": "Warm"},
            {"id": "neutral", "label": "Neutral"},
            {"id": "happy", "label": "Happy"},
            {"id": "serious", "label": "Serious"},
            {"id": "empathetic", "label": "Empathetic"},
            {"id": "excited", "label": "Excited"},
            {"id": "calm", "label": "Calm"},
        ],
        "styles": [
            {"id": "storytelling", "label": "Storytelling"},
            {"id": "customer_service", "label": "Customer service"},
            {"id": "news_anchor", "label": "News anchor"},
            {"id": "podcast", "label": "Podcast"},
            {"id": "teacher", "label": "Teacher"},
            {"id": "commercial", "label": "Commercial"},
        ],
        "languages": [
            {"id": "zh-CN", "label": "Chinese Mandarin"},
            {"id": "zh-TW", "label": "Chinese Traditional"},
            {"id": "en-US", "label": "English US"},
            {"id": "ja-JP", "label": "Japanese"},
            {"id": "ko-KR", "label": "Korean"},
        ],
        "output_formats": ["wav", "mp3"],
    }


def default_config_from_env() -> TtsProviderConfig:
    return TtsProviderConfig(
        voice=os.getenv("TTS_DEFAULT_VOICE", "default").strip() or "default",
        mode=os.getenv("TTS_DEFAULT_MODE", "instruct").strip() or "instruct",
        language=os.getenv("TTS_DEFAULT_LANGUAGE", "zh-CN").strip() or "zh-CN",
        emotion=os.getenv("TTS_DEFAULT_EMOTION", "warm").strip() or "warm",
        style=os.getenv("TTS_DEFAULT_STYLE", "storytelling").strip() or "storytelling",
        output_format=output_format(os.getenv("TTS_DEFAULT_OUTPUT_FORMAT", "wav")),
        sample_rate=cosyvoice_sample_rate(),
    )


def normalize_config(config: TtsProviderConfig) -> TtsProviderConfig:
    return config.model_copy(
        update={
            "voice": config.voice.strip() or "default",
            "mode": config.mode.strip().lower().replace("-", "_") or "instruct",
            "language": config.language.strip() or "zh-CN",
            "emotion": config.emotion.strip() or "warm",
            "style": config.style.strip() or "storytelling",
            "output_format": output_format(config.output_format),
            "prompt_text": config.prompt_text.strip(),
            "reference_audio_url": config.reference_audio_url.strip(),
            "instruction": config.instruction.strip(),
        }
    )


def load_tts_config() -> TtsProviderConfig:
    config = default_config_from_env()
    if CONFIG_PATH.exists():
        try:
            data = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
            config = config.model_copy(update=data)
        except (OSError, json.JSONDecodeError, TypeError, ValueError):
            pass
    return normalize_config(config)


def save_tts_config(config: TtsProviderConfig) -> TtsProviderConfig:
    ensure_dirs()
    normalized = normalize_config(config)
    CONFIG_PATH.write_text(json.dumps(normalized.model_dump(), ensure_ascii=False, indent=2), encoding="utf-8")
    return normalized


def voices_payload() -> list[dict[str, str]]:
    config = load_tts_config()
    voices = [
        {"id": "default", "label": "Default CosyVoice voice", "mode": "sft/instruct"},
        {"id": "zero-shot", "label": "Zero-shot reference voice", "mode": "zero_shot"},
        {"id": "clone", "label": "Reference audio clone", "mode": "cross_lingual"},
    ]
    if config.voice and config.voice not in {item["id"] for item in voices}:
        voices.insert(0, {"id": config.voice, "label": f"Configured voice: {config.voice}", "mode": config.mode})
    return voices


def effective_request(request: SynthesizeRequest, config: TtsProviderConfig) -> SynthesizeRequest:
    fields = request.model_fields_set

    def pick(name: str) -> Any:
        value = getattr(request, name)
        if name in fields:
            return value
        return getattr(config, name)

    return request.model_copy(
        update={
            "voice": pick("voice") or "default",
            "mode": pick("mode") or "instruct",
            "language": pick("language") or "zh-CN",
            "emotion": pick("emotion") or "warm",
            "style": pick("style") or "storytelling",
            "speed": pick("speed"),
            "pitch": pick("pitch"),
            "volume": pick("volume"),
            "output_format": output_format(pick("output_format")),
            "prompt_text": pick("prompt_text") or "",
            "reference_audio_url": pick("reference_audio_url") or "",
            "instruction": pick("instruction") or "",
            "sample_rate": request.sample_rate if "sample_rate" in fields and request.sample_rate else config.sample_rate,
        }
    )


@app.get("/health")
async def health() -> dict[str, Any]:
    ensure_dirs()
    upstream = cosyvoice_upstream_url()
    data: dict[str, Any] = {
        "ok": True,
        "provider": PROVIDER_NAME,
        "version": SERVICE_VERSION,
        "backend": backend_mode(),
        "output_dir": str(OUTPUT_DIR),
        "config_path": str(CONFIG_PATH),
        "config": load_tts_config().model_dump(),
        "upstream_configured": bool(upstream),
    }
    if upstream:
        try:
            async with httpx.AsyncClient(timeout=5) as client:
                response = await client.get(f"{upstream}/health")
            data["upstream_ok"] = response.status_code < 400
            data["upstream_status"] = response.status_code
        except Exception as exc:
            data["upstream_ok"] = False
            data["upstream_error"] = str(exc)
    return data


@app.get("/api/tts/voices")
async def voices() -> dict[str, Any]:
    return {
        "ok": True,
        "provider": PROVIDER_NAME,
        "voices": voices_payload(),
    }


@app.get("/api/tts/config")
async def get_tts_config() -> dict[str, Any]:
    return {
        "ok": True,
        "provider": PROVIDER_NAME,
        "backend": backend_mode(),
        "config": load_tts_config().model_dump(),
        "options": provider_options(),
        "voices": voices_payload(),
    }


@app.put("/api/tts/config")
@app.post("/api/tts/config")
async def update_tts_config(config: TtsProviderConfig) -> dict[str, Any]:
    saved = save_tts_config(config)
    return {
        "ok": True,
        "provider": PROVIDER_NAME,
        "backend": backend_mode(),
        "config": saved.model_dump(),
        "options": provider_options(),
        "voices": voices_payload(),
    }


@app.post("/api/tts/synthesize")
async def synthesize(request: SynthesizeRequest) -> dict[str, Any]:
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is required.")
    ensure_dirs()
    request = effective_request(request, load_tts_config())
    fmt = output_format(request.output_format)
    if backend_mode() == "cosyvoice" and cosyvoice_upstream_url():
        return await synthesize_with_cosyvoice_http(request, fmt)
    return synthesize_mock_wav(request)


async def synthesize_with_cosyvoice_http(request: SynthesizeRequest, fmt: str) -> dict[str, Any]:
    if fmt != "wav":
        raise HTTPException(status_code=400, detail="CosyVoice upstream adapter currently expects wav output.")
    upstream = cosyvoice_upstream_url()
    endpoint = cosyvoice_endpoint(request.mode)
    data = {
        "tts_text": request.text,
        "spk_id": request.voice or "default",
        "prompt_text": request.prompt_text,
        "prompt_wav_url": request.reference_audio_url,
        "instruct_text": request.instruction or voice_instruction(request),
        "stream": "false",
    }
    data = {key: value for key, value in data.items() if value not in {"", None}}
    try:
        async with httpx.AsyncClient(timeout=180) as client:
            response = await client.post(f"{upstream}{endpoint}", data=data)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"CosyVoice upstream request failed: {exc}") from exc
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=response.text[:1000])
    audio_bytes = bytes(response.content)
    content_type = response.headers.get("content-type", "").lower()
    if fmt == "wav" and not audio_bytes.startswith(b"RIFF") and "wav" not in content_type:
        audio_bytes = pcm16_to_wav(audio_bytes, sample_rate=request.sample_rate or cosyvoice_sample_rate())
    filename = write_audio_bytes(audio_bytes, fmt)
    return provider_response(filename, request, fmt, backend="cosyvoice-http", bytes_len=len(audio_bytes))


def cosyvoice_endpoint(mode: str) -> str:
    value = (mode or "instruct").strip().lower().replace("-", "_")
    if value in {"sft", "preset"}:
        return "/inference_sft"
    if value in {"zero_shot", "zero-shot", "clone"}:
        return "/inference_zero_shot"
    if value in {"cross_lingual", "cross-lingual"}:
        return "/inference_cross_lingual"
    return "/inference_instruct"


def voice_instruction(request: SynthesizeRequest) -> str:
    return (
        f"Use language={request.language}, style={request.style}, emotion={request.emotion}, "
        f"speed={request.speed:.2f}, pitch={request.pitch:.2f}, volume={request.volume:.2f}."
    )


def synthesize_mock_wav(request: SynthesizeRequest) -> dict[str, Any]:
    audio = make_mock_wav(request.text, speed=request.speed, volume=request.volume)
    filename = write_audio_bytes(audio, "wav")
    return provider_response(filename, request, "wav", backend="mock", bytes_len=len(audio))


def make_mock_wav(text: str, speed: float = 1.0, volume: float = 1.0) -> bytes:
    sample_rate = 22050
    seconds = max(0.45, min(8.0, len(text) / max(speed, 0.5) / 18.0))
    frame_count = int(sample_rate * seconds)
    amplitude = int(12000 * max(0.05, min(volume, 1.0)))
    base_freq = 330
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        frames = bytearray()
        for index in range(frame_count):
            envelope = min(1.0, index / (sample_rate * 0.08), (frame_count - index) / (sample_rate * 0.08))
            value = int(amplitude * envelope * math.sin(2 * math.pi * base_freq * index / sample_rate))
            frames += int(value).to_bytes(2, byteorder="little", signed=True)
        wav.writeframes(bytes(frames))
    return buffer.getvalue()


def pcm16_to_wav(data: bytes, sample_rate: int = 22050) -> bytes:
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(data)
    return buffer.getvalue()


def write_audio_bytes(data: bytes, fmt: str) -> str:
    safe_fmt = output_format(fmt)
    filename = f"tts-{utc_now_iso().replace(':', '').replace('-', '')}-{uuid4().hex[:8]}.{safe_fmt}"
    (OUTPUT_DIR / filename).write_bytes(data)
    return filename


def provider_response(filename: str, request: SynthesizeRequest, fmt: str, backend: str, bytes_len: int) -> dict[str, Any]:
    return {
        "ok": True,
        "provider": PROVIDER_NAME,
        "backend": backend,
        "audio_url": f"{service_base_url()}/outputs/{filename}",
        "file_path": str(OUTPUT_DIR / filename),
        "format": fmt,
        "bytes": bytes_len,
        "voice": request.voice,
        "mode": request.mode,
        "language": request.language,
        "emotion": request.emotion,
        "style": request.style,
        "sample_rate": request.sample_rate,
        "created_at": utc_now_iso(),
    }


@app.get("/outputs/{filename}")
async def get_output(filename: str) -> FileResponse:
    path = (OUTPUT_DIR / Path(filename).name).resolve()
    if not path.exists() or path.parent != OUTPUT_DIR:
        raise HTTPException(status_code=404, detail="Audio file not found.")
    media_type = "audio/mpeg" if path.suffix.lower() == ".mp3" else "audio/wav"
    return FileResponse(path, media_type=media_type, filename=path.name)


@app.get("/")
async def root() -> dict[str, Any]:
    return {
        "ok": True,
        "service": "AIWorkflow TTSProvider",
        "provider": PROVIDER_NAME,
        "version": SERVICE_VERSION,
        "docs": "/docs",
    }
