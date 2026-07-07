# AIWorkflow STTProvider

Placeholder service boundary for speech-to-text providers.

UIAgentV6 should call STTProvider over HTTP when voice input is promoted from browser/demo mode to production provider mode.

Planned responsibilities:

- Accept audio uploads or recorded audio references.
- Transcribe audio into text with provider metadata.
- Save user audio/transcript artifacts under the user-data area, not inside application code.
- Return transcript text that can feed UIAgentV6 Voice Runtime as the transcript/text input.

No executable STT server is implemented yet.

