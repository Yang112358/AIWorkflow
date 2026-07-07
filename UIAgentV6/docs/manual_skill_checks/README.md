# UIAgent V6 Skills Manual Check Directory

Updated: 2026-06-07

Use this directory before each demo or GitHub update. The goal is to verify that every visible module and skill can actually run through the UI, not just that the backend code exists.

## How To Run A Manual Check

1. Start the app:

```powershell
cd C:\Users\cyrus\Desktop\UIAgent\UIAgentV6
python -m uvicorn app:app --host 127.0.0.1 --port 8066 --reload
```

2. Open:

```text
http://127.0.0.1:8066
```

3. Run the smoke script first:

```powershell
python scripts\smoke_test.py http://127.0.0.1:8066
```

The smoke script now also checks the standalone Voice Agent route, Voice Output Studio route, their static assets, and the plain-text Voice Output perform API path.

4. Follow [ALL_SKILLS_CHECKLIST.md](ALL_SKILLS_CHECKLIST.md). For every row, record pass/fail, browser symptoms, and the Runtime trace step that succeeded or failed.

## What Counts As Pass

- The UI module can be added from the top component bar.
- The module can connect only to valid Agent Runtime ports.
- Running the workflow produces visible output or a clear blocked error.
- Direct-execution skills show their own trace step, for example `MySQL Skill Execute` or `Web Search Execute`.
- User files are written under `docs/`, config under `config/`, and no secret appears in History or output cards.
