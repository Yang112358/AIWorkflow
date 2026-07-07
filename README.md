# AIWorkflow

AIWorkflow is the split-provider workspace for the next UIAgent iteration.

## Folders

- `UIAgentV6/`: visual workflow builder and runtime orchestrator. It should not embed heavy LLM/STT/TTS engines directly.
- `LLMProvider/`: future local/cloud LLM provider boundary, planned for vLLM or OpenAI-compatible routing.
- `STTProvider/`: future speech-to-text provider boundary.
- `TTSProvider/`: local text-to-speech provider boundary. The first implementation targets CosyVoice and exposes a stable HTTP API for UIAgentV6.

## Current Voice Architecture

UIAgentV6 now creates voice-output workflows through Voice Runtime:

```text
Transcript/Text -> Voice LLM -> Voice Runtime -> Narration Output -> TTSProvider
```

The editor no longer exposes new standalone Voice Input or Voice Output components. Legacy saved workflows can still load old nodes, but new voice work should use provider APIs so speech engines can be developed and deployed independently.

## Local Ports

- UIAgentV6: `http://127.0.0.1:8066`
- TTSProvider: `http://127.0.0.1:9880`

