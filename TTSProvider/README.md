# AIWorkflow TTSProvider

Independent local TTS provider service for UIAgentV6.

The first provider target is CosyVoice. UIAgentV6 calls this service as a TTS Provider; it should not load CosyVoice inside the UIAgent process.

## Run

```powershell
cd C:\Users\cyrus\Desktop\AIWorkflow\TTSProvider
python -m pip install -r requirements.txt
python -m uvicorn app:app --host 127.0.0.1 --port 9880
```

## API

Full API details are in [API_REFERENCE.md](./API_REFERENCE.md).

- `GET /health`
- `GET /api/tts/voices`
- `GET /api/tts/config`
- `PUT /api/tts/config`
- `POST /api/tts/config`
- `POST /api/tts/synthesize`
- `GET /outputs/{filename}`

`/api/tts/config` stores the provider-side voice output defaults in `config/tts.local.json`.

Configurable fields:

- `voice`: speaker or voice id, such as `default`.
- `mode`: `instruct`, `sft`, `zero_shot`, or `cross_lingual`.
- `language`: output language, such as `zh-CN`.
- `emotion`: warm, neutral, happy, serious, empathetic, excited, calm.
- `style`: storytelling, customer_service, news_anchor, podcast, teacher, commercial.
- `speed`, `pitch`, `volume`.
- `output_format`: `wav` or `mp3`.
- `prompt_text`: reference text for zero-shot style modes.
- `reference_audio_url`: reference audio URL for voice clone / reference modes.
- `instruction`: provider-specific direction sent to CosyVoice instruct mode.
- `sample_rate`: WAV wrapping sample rate for raw PCM upstream responses.

Example:

```powershell
Invoke-RestMethod -Method Put -Uri http://127.0.0.1:9880/api/tts/config `
  -ContentType application/json `
  -Body '{"voice":"default","mode":"instruct","language":"zh-CN","emotion":"warm","style":"storytelling","speed":1,"pitch":1,"volume":1,"output_format":"wav","sample_rate":22050}'

Invoke-RestMethod -Method Post -Uri http://127.0.0.1:9880/api/tts/synthesize `
  -ContentType application/json `
  -Body '{"text":"欢迎来到 AIWorkflow 语音输出测试。"}'
```

## Backend Modes

Default mode is `mock`. It generates a small WAV tone so UIAgent can verify the pipeline before CosyVoice is installed.

CosyVoice upstream mode:

```powershell
$env:TTS_BACKEND="cosyvoice"
$env:COSYVOICE_UPSTREAM_URL="http://127.0.0.1:50000"
python -m uvicorn app:app --host 127.0.0.1 --port 9880
```

The adapter expects a CosyVoice-compatible FastAPI server with endpoints such as:

- `/inference_sft`
- `/inference_zero_shot`
- `/inference_cross_lingual`
- `/inference_instruct`

If the upstream CosyVoice server returns raw PCM16 bytes instead of a WAV container, this provider wraps the response as a mono WAV file. Override the sample rate with `COSYVOICE_SAMPLE_RATE` or save `sample_rate` in `/api/tts/config` if your CosyVoice server uses a different rate.
