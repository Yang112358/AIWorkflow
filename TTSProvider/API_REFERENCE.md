# TTSProvider API Reference

Base URL:

```text
http://127.0.0.1:9880
```

The current provider name is `cosyvoice`. In default `mock` mode, the service generates a valid WAV tone so UIAgent can verify the full pipeline before a real CosyVoice model server is running.

## Runtime Modes

```powershell
# Mock mode, default
python -m uvicorn app:app --host 127.0.0.1 --port 9880

# Proxy to a real CosyVoice FastAPI server
$env:TTS_BACKEND="cosyvoice"
$env:COSYVOICE_UPSTREAM_URL="http://127.0.0.1:50000"
python -m uvicorn app:app --host 127.0.0.1 --port 9880
```

Useful environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `TTS_OUTPUT_DIR` | `./outputs` | Generated audio output folder. |
| `TTS_CONFIG_DIR` | `./config` | Local provider config folder. |
| `TTS_PUBLIC_BASE_URL` | `http://127.0.0.1:9880` | Base URL used in returned `audio_url`. |
| `TTS_BACKEND` | `mock` | `mock` or `cosyvoice`. |
| `COSYVOICE_UPSTREAM_URL` | empty | Real CosyVoice FastAPI server URL. |
| `COSYVOICE_SAMPLE_RATE` | `22050` | Sample rate used when wrapping raw PCM as WAV. |
| `TTS_DEFAULT_VOICE` | `default` | Default voice id. |
| `TTS_DEFAULT_MODE` | `instruct` | Default mode. |
| `TTS_DEFAULT_LANGUAGE` | `zh-CN` | Default language. |
| `TTS_DEFAULT_EMOTION` | `warm` | Default emotion. |
| `TTS_DEFAULT_STYLE` | `storytelling` | Default style. |
| `TTS_DEFAULT_OUTPUT_FORMAT` | `wav` | Default output format. |

## Data Models

### `TtsProviderConfig`

Used by `GET/PUT/POST /api/tts/config`. Saved to `config/tts.local.json`.

```json
{
  "voice": "default",
  "mode": "instruct",
  "language": "zh-CN",
  "emotion": "warm",
  "style": "storytelling",
  "speed": 1.0,
  "pitch": 1.0,
  "volume": 1.0,
  "output_format": "wav",
  "prompt_text": "",
  "reference_audio_url": "",
  "instruction": "",
  "sample_rate": 22050
}
```

| Field | Type / Range | Meaning |
| --- | --- | --- |
| `voice` | string, max 160 | Speaker or voice id. |
| `mode` | string | `instruct`, `sft`, `zero_shot`, or `cross_lingual`. |
| `language` | string | Output language, such as `zh-CN`, `en-US`, `ja-JP`. |
| `emotion` | string | Suggested values: `warm`, `neutral`, `happy`, `serious`, `empathetic`, `excited`, `calm`. |
| `style` | string | Suggested values: `storytelling`, `customer_service`, `news_anchor`, `podcast`, `teacher`, `commercial`. |
| `speed` | 0.5-2.0 | Speaking speed. Real effect depends on backend support. |
| `pitch` | 0.5-2.0 | Voice pitch. Real effect depends on backend support. |
| `volume` | 0.0-1.0 | Output volume. Mock mode uses this directly. |
| `output_format` | `wav` or `mp3` | Current real CosyVoice proxy expects WAV. |
| `prompt_text` | string, max 2000 | Reference transcript for zero-shot/reference modes. |
| `reference_audio_url` | string, max 1000 | Reference audio URL for voice clone/reference modes. |
| `instruction` | string, max 2000 | Provider-specific guidance for instruct mode. |
| `sample_rate` | 8000-48000 | WAV sample rate when raw PCM is wrapped into WAV. |

### `SynthesizeRequest`

Used by `POST /api/tts/synthesize`. Only `text` is required. Omitted voice fields fall back to saved provider config.

```json
{
  "text": "欢迎来到 AIWorkflow 语音输出测试。",
  "workflow_id": "optional-workflow-id",
  "voice": "default",
  "mode": "instruct",
  "language": "zh-CN",
  "emotion": "warm",
  "style": "storytelling",
  "speed": 1.0,
  "pitch": 1.0,
  "volume": 1.0,
  "output_format": "wav",
  "prompt_text": "",
  "reference_audio_url": "",
  "instruction": "用温暖、自然、清晰的语气朗读。",
  "sample_rate": 22050
}
```

## Endpoints

### `GET /health`

Checks provider health and returns runtime/config summary.

```powershell
Invoke-RestMethod http://127.0.0.1:9880/health
```

### `GET /api/tts/voices`

Returns known/configured voice ids.

```powershell
Invoke-RestMethod http://127.0.0.1:9880/api/tts/voices
```

Typical response:

```json
{
  "ok": true,
  "provider": "cosyvoice",
  "voices": [
    {"id": "default", "label": "Default CosyVoice voice", "mode": "sft/instruct"},
    {"id": "zero-shot", "label": "Zero-shot reference voice", "mode": "zero_shot"},
    {"id": "clone", "label": "Reference audio clone", "mode": "cross_lingual"}
  ]
}
```

### `GET /api/tts/config`

Returns saved provider config, UI option lists, and voice list.

```powershell
Invoke-RestMethod http://127.0.0.1:9880/api/tts/config
```

### `PUT /api/tts/config`

Replaces saved provider config. `POST /api/tts/config` is accepted as an alias.

```powershell
$body = @{
  voice = "default"
  mode = "instruct"
  language = "zh-CN"
  emotion = "warm"
  style = "storytelling"
  speed = 1
  pitch = 1
  volume = 1
  output_format = "wav"
  prompt_text = ""
  reference_audio_url = ""
  instruction = "用温暖、自然、清晰的语气朗读。"
  sample_rate = 22050
} | ConvertTo-Json

Invoke-RestMethod -Method Put `
  -Uri http://127.0.0.1:9880/api/tts/config `
  -ContentType application/json `
  -Body $body
```

### `POST /api/tts/synthesize`

Generates audio from text. Returns an `audio_url` and local file path.

Minimal request:

```powershell
Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:9880/api/tts/synthesize `
  -ContentType application/json `
  -Body '{"text":"欢迎来到 AIWorkflow 语音输出测试。"}'
```

Full request:

```powershell
$body = @{
  text = "欢迎来到 AIWorkflow 语音输出测试。"
  workflow_id = "voice-demo"
  voice = "default"
  mode = "instruct"
  language = "zh-CN"
  emotion = "warm"
  style = "storytelling"
  speed = 1
  pitch = 1
  volume = 1
  output_format = "wav"
  prompt_text = ""
  reference_audio_url = ""
  instruction = "用温暖、自然、清晰的语气朗读。"
  sample_rate = 22050
} | ConvertTo-Json

Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:9880/api/tts/synthesize `
  -ContentType application/json `
  -Body $body
```

Typical response:

```json
{
  "ok": true,
  "provider": "cosyvoice",
  "backend": "mock",
  "audio_url": "http://127.0.0.1:9880/outputs/tts-20260707T030000Z-abcd1234.wav",
  "file_path": "C:\\Users\\cyrus\\Desktop\\AIWorkflow\\TTSProvider\\outputs\\tts-20260707T030000Z-abcd1234.wav",
  "format": "wav",
  "bytes": 88244,
  "voice": "default",
  "mode": "instruct",
  "language": "zh-CN",
  "emotion": "warm",
  "style": "storytelling",
  "sample_rate": 22050,
  "created_at": "2026-07-07T03:00:00Z"
}
```

### `GET /outputs/{filename}`

Downloads generated audio.

```powershell
Invoke-WebRequest `
  -Uri http://127.0.0.1:9880/outputs/tts-example.wav `
  -OutFile .\tts-example.wav
```

## CosyVoice Upstream Mapping

When `TTS_BACKEND=cosyvoice`, `/api/tts/synthesize` proxies to the configured upstream endpoint.

| `mode` | Upstream endpoint |
| --- | --- |
| `sft`, `preset` | `/inference_sft` |
| `zero_shot`, `zero-shot`, `clone` | `/inference_zero_shot` |
| `cross_lingual`, `cross-lingual` | `/inference_cross_lingual` |
| anything else | `/inference_instruct` |

Payload sent to upstream:

```json
{
  "tts_text": "text to speak",
  "spk_id": "voice id",
  "prompt_text": "optional reference transcript",
  "prompt_wav_url": "optional reference audio url",
  "instruct_text": "instruction text",
  "stream": "false"
}
```

If the upstream returns raw PCM16 bytes instead of a WAV container, TTSProvider wraps the bytes into a mono WAV using `sample_rate`.

## UIAgent Bridge Endpoints

UIAgentV6 proxies to TTSProvider through these endpoints:

```text
GET  /api/voice/tts/health
GET  /api/voice/tts/config
PUT  /api/voice/tts/config
POST /api/voice/tts/config
POST /api/voice/tts/synthesize
POST /api/voice-output/synthesize
```

Use the direct TTSProvider API above when developing or testing the provider alone. Use the UIAgent bridge when calling from the Voice Runtime Studio.
