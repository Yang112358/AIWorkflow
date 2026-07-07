# UIAgent V6 User Data

This folder is the user-data volume boundary for UIAgent V6.

- `history/`: runtime history records and detailed run snapshots.
- `knowledge/`: user-uploaded knowledge base files.
- `uploads/`: runtime file uploads captured from workflow runs.
- `workflows/`: saved workflow definitions used by the editor and standalone Voice Agent pages.
- `outputs/`: generated deliverables from File Export and Save File Output.
- `outputs/playwright/`: Playwright Browser Skill screenshots from real UI checks.
- `outputs/voice/`: generated or planned generated audio files for neural TTS providers. The current CosyVoice provider service writes its own files under `AIWorkflow/TTSProvider/outputs` until the shared user-data volume is wired.

Docker layout target:

- User data: mount this `docs/` folder.
- Config data: mount `config/`.
- App files: keep the UIAgent V6 application code read-only where possible.
